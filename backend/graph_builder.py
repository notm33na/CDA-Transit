"""
Transit Graph Builder
Loads routes.csv and builds lookup indices for pathfinding & schedule queries.
"""

import re
import pandas as pd
import difflib
from collections import defaultdict
from pathlib import Path


class TransitGraph:
    def __init__(self, csv_path=None):
        if csv_path is None:
            base = Path(__file__).resolve().parent.parent
            csv_path = base / "public" / "data" / "routes.csv"

        self.df = pd.read_csv(csv_path)
        self.df.columns = self.df.columns.str.strip()
        for col in self.df.columns:
            if self.df[col].dtype == object:
                self.df[col] = self.df[col].str.strip()

        self._build_indices()

    # ── helpers ──────────────────────────────────────────────────────────────

    @staticmethod
    def _parse_time(time_str):
        if not time_str or not isinstance(time_str, str):
            return None
        parts = time_str.strip().split(":")
        if len(parts) != 3:
            return None
        try:
            return int(parts[0]) * 3600 + int(parts[1]) * 60 + int(parts[2])
        except ValueError:
            return None

    @staticmethod
    def fmt_duration(seconds):
        if seconds is None:
            return "unknown"
        m, s = divmod(int(seconds), 60)
        if m and s:
            return f"{m}min {s}sec"
        return f"{m}min" if m else f"{s}sec"

    # ── index builder ────────────────────────────────────────────────────────

    def _build_indices(self):
        # Route metadata
        self.route_info = {}
        for _, row in self.df.drop_duplicates(["short_name", "direction"]).iterrows():
            key = (row["short_name"], row["direction"])
            self.route_info[key] = {
                "route_id": row["route_id"],
                "short_name": row["short_name"],
                "long_name": row["long_name"],
                "direction": row["direction"],
                "total_trips": int(row["total_trips"]) if pd.notna(row["total_trips"]) else 0,
                "average_headway_min": float(row["average_headway_min"]) if pd.notna(row["average_headway_min"]) else 0,
            }

        # Group rows by trip_id
        trips = {}
        for tid, grp in self.df.groupby("trip_id"):
            trips[tid] = grp.sort_values("stop_sequence").to_dict("records")

        # (Route, Direction) → ordered stop list
        route_dir_trips = defaultdict(list)
        for tid, rows in trips.items():
            key = (rows[0]["short_name"], rows[0]["direction"])
            route_dir_trips[key].append(rows)

        self.route_stops = {}
        for key, tlist in route_dir_trips.items():
            best = max(tlist, key=len)
            self.route_stops[key] = [r["stop_name"] for r in best]

        # Generate synthetic Backward routes (dataset only has Forward)
        forward_keys = [k for k in self.route_stops if k[1] == "Forward"]
        for fwd_key in forward_keys:
            bwd_key = (fwd_key[0], "Backward")
            if bwd_key not in self.route_stops:
                self.route_stops[bwd_key] = list(reversed(self.route_stops[fwd_key]))
                # Also copy route_info for backward
                if fwd_key in self.route_info:
                    info = dict(self.route_info[fwd_key])
                    info["direction"] = "Backward"
                    self.route_info[bwd_key] = info

        # Stop → list of (route, direction)
        self.stop_routes = defaultdict(set)
        for key, stops in self.route_stops.items():
            for s in stops:
                self.stop_routes[s].add(key)

        self.all_stops = sorted(self.stop_routes.keys())

        # Edge durations: (route, direction, from, to) → [seconds]
        self.edge_durations = defaultdict(list)
        for rows in trips.values():
            rt = rows[0]["short_name"]
            dr = rows[0]["direction"]
            for i in range(len(rows) - 1):
                dep = self._parse_time(rows[i]["departure_time"])
                arr = self._parse_time(rows[i + 1]["arrival_time"])
                if dep is not None and arr is not None and arr >= dep:
                    self.edge_durations[(rt, dr, rows[i]["stop_name"], rows[i + 1]["stop_name"])].append(arr - dep)

        # Generate backward edge durations (mirror forward A->B as B->A)
        fwd_edges = [(k, v) for k, v in self.edge_durations.items() if k[1] == "Forward"]
        for (rt, _dr, s_from, s_to), durations in fwd_edges:
            bwd_key = (rt, "Backward", s_to, s_from)
            if bwd_key not in self.edge_durations:
                self.edge_durations[bwd_key] = list(durations)

        # Schedule: (route, direction, stop) → sorted departure times
        self.schedule = defaultdict(list)
        for rows in trips.values():
            rt = rows[0]["short_name"]
            dr = rows[0]["direction"]
            for r in rows:
                if r["departure_time"]:
                    self.schedule[(rt, dr, r["stop_name"])].append(r["departure_time"])
        for k in self.schedule:
            self.schedule[k] = sorted(set(self.schedule[k]))

        # Copy schedules to backward direction
        fwd_sched = [(k, v) for k, v in self.schedule.items() if k[1] == "Forward"]
        for (rt, _dr, stop), deps in fwd_sched:
            bwd_key = (rt, "Backward", stop)
            if bwd_key not in self.schedule:
                self.schedule[bwd_key] = list(deps)

        # Cumulative travel time per (route, direction)
        self.route_cumtime = {}
        for key, stops in self.route_stops.items():
            cum = {stops[0]: 0}
            total = 0
            for i in range(len(stops) - 1):
                durs = self.edge_durations.get((key[0], key[1], stops[i], stops[i + 1]), [])
                total += (sum(durs) / len(durs)) if durs else 0
                cum[stops[i + 1]] = total
            self.route_cumtime[key] = cum

        # Shared stops
        self.shared_stops = {s: rs for s, rs in self.stop_routes.items() if len(rs) > 1}

    # ── queries ──────────────────────────────────────────────────────────────

    def segment_duration(self, route_key, fr, to):
        cum = self.route_cumtime.get(route_key, {})
        if fr not in cum or to not in cum:
            return None
        return cum[to] - cum[fr]

    def find_direct_routes(self, fr, to):
        results = []
        # common keys are (route, direction)
        common = self.stop_routes.get(fr, set()) & self.stop_routes.get(to, set())
        for key in common:
            stops = self.route_stops[key]
            try:
                fi, ti = stops.index(fr), stops.index(to)
            except ValueError:
                continue
            if fi >= ti:
                continue
            
            dur = self.segment_duration(key, fr, to)
            route_name, direction = key
            info = self.route_info.get(key, {})
            
            results.append({
                "route": route_name,
                "direction": direction,
                "long_name": info.get("long_name", route_name),
                "from_stop": fr,
                "to_stop": to,
                "stops": stops[fi : ti + 1],
                "num_stops": ti - fi + 1,
                "estimated_duration": self.fmt_duration(dur),
                "estimated_duration_seconds": round(dur) if dur else None,
                "departures_from_origin": self.schedule.get((route_name, direction, fr), [])[:8],
            })
        return sorted(results, key=lambda x: x.get("estimated_duration_seconds") or 9999)

    def find_transfer_routes(self, fr, to):
        results, seen = [], set()
        fr_keys = self.stop_routes.get(fr, set()) # set of (route, dir)
        to_keys = self.stop_routes.get(to, set())

        for k1 in fr_keys:
            s1 = self.route_stops[k1]
            fi = s1.index(fr)
            for ts, ts_keys in self.shared_stops.items():
                if k1 not in ts_keys or ts not in s1:
                    continue
                ti = s1.index(ts)
                if ti <= fi:
                    continue
                
                # Check routes from ts -> to
                for k2 in (ts_keys & to_keys):
                    if k1 == k2: continue
                    s2 = self.route_stops[k2]
                    tsi, toi = s2.index(ts), s2.index(to)
                    if toi <= tsi:
                        continue
                        
                    key = (k1, ts, k2)
                    if key in seen:
                        continue
                    seen.add(key)
                    
                    d1 = self.segment_duration(k1, fr, ts)
                    d2 = self.segment_duration(k2, ts, to)
                    total = (d1 or 0) + (d2 or 0)
                    
                    results.append({
                        "type": "transfer",
                        "legs": [
                            {"route": k1[0], "dir": k1[1], "from": fr, "to": ts, "duration": self.fmt_duration(d1)},
                            {"route": k2[0], "dir": k2[1], "from": ts, "to": to, "duration": self.fmt_duration(d2)},
                        ],
                        "transfer_at": ts,
                        "total_duration": self.fmt_duration(total),
                        "total_duration_seconds": round(total),
                        "num_transfers": 1,
                    })
        return sorted(results, key=lambda x: x.get("total_duration_seconds", 9999))[:5]

    _SECTOR_RE = re.compile(r'\b([A-Za-z])-?(\d+)', re.IGNORECASE)

    def fuzzy_match(self, query):
        q = query.lower().strip()
        exact = [s for s in self.all_stops if s.lower() == q]
        if exact:
            return exact
        sub = [s for s in self.all_stops if q in s.lower()]
        if sub:
            return sub

        candidates = difflib.get_close_matches(query, self.all_stops, n=5, cutoff=0.7)

        # Filter out sector-code mismatches (e.g. F-10 ≠ G-10, H-9 ≠ H-8)
        q_sectors = set(self._SECTOR_RE.findall(query.upper()))
        if q_sectors:
            filtered = []
            for c in candidates:
                c_sectors = set(self._SECTOR_RE.findall(c.upper()))
                if c_sectors and not (q_sectors & c_sectors):
                    continue  # sector codes don't match at all → skip
                filtered.append(c)
            return filtered

        return candidates
