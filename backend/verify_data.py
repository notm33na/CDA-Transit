"""Verify all route data against agent output."""
from graph_builder import TransitGraph

g = TransitGraph()

print("=== ALL STOPS ===")
print(g.all_stops)
print()

print("=== ALL ROUTES ===")
for k in sorted(g.route_info.keys()):
    info = g.route_info[k]
    print(f"  {k} -> {info['long_name']}")
print()

print("=== FRB-01 Forward Stops ===")
print(g.route_stops.get(("FRB-01", "Forward"), []))
print()

print("=== FRB-01 Backward Stops ===")
print(g.route_stops.get(("FRB-01", "Backward"), []))
print()

print("=== FR-07 Forward Stops ===")
print(g.route_stops.get(("FR-07", "Forward"), []))
print()

print("=== FR-07 Backward Stops ===")
print(g.route_stops.get(("FR-07", "Backward"), []))
print()

print("=== Khanna Pul routes ===")
print(g.stop_routes.get("Khanna Pul", "NOT FOUND"))
print()

print("=== Children Hospital routes ===")
print(g.stop_routes.get("Children Hospital", "NOT FOUND"))
print()

print("=== Nust Metro Station routes ===")
print(g.stop_routes.get("Nust Metro Station", "NOT FOUND"))
print()

print("=== VERIFY: FRB-01 Backward Khanna Pul -> Children Hospital ===")
dur = g.segment_duration(("FRB-01", "Backward"), "Khanna Pul", "Children Hospital")
print(f"Duration: {g.fmt_duration(dur)} ({dur}s)")
print()

print("=== VERIFY: FR-07 Forward Children Hospital -> Nust Metro Station ===")
dur2 = g.segment_duration(("FR-07", "Forward"), "Children Hospital", "Nust Metro Station")
print(f"Duration: {g.fmt_duration(dur2)} ({dur2}s)")
print()

print("=== VERIFY Schedule: FRB-01 Backward at Khanna Pul ===")
sched = g.schedule.get(("FRB-01", "Backward", "Khanna Pul"), [])
print(f"First: {sched[0] if sched else 'NONE'}, Last: {sched[-1] if sched else 'NONE'}, Total: {len(sched)}")
print()

print("=== VERIFY Schedule: FR-07 Forward at Children Hospital ===")
sched2 = g.schedule.get(("FR-07", "Forward", "Children Hospital"), [])
print(f"First: {sched2[0] if sched2 else 'NONE'}, Last: {sched2[-1] if sched2 else 'NONE'}, Total: {len(sched2)}")
print()

# Test all 5 example queries from the spec
print("=" * 60)
print("TESTING ALL 5 SPEC QUERIES")
print("=" * 60)

# Q1: Khanna Pul to NUST Metro Station
print("\nQ1: Khanna Pul -> NUST Metro Station")
d = g.find_direct_routes("Khanna Pul", "Nust Metro Station")
t = g.find_transfer_routes("Khanna Pul", "Nust Metro Station")
print(f"  Direct: {len(d)} routes")
for r in d:
    print(f"    {r['route']} ({r['direction']}): {r['estimated_duration']}")
print(f"  Transfer: {len(t)} options")
for r in t:
    print(f"    via {r['transfer_at']}: {' -> '.join(l['route'] for l in r['legs'])}, {r['total_duration']}")

# Q2: Which route goes through Faizabad?
print("\nQ2: Which route goes through Faizabad?")
faiz = g.fuzzy_match("Faizabad")
print(f"  Fuzzy match: {faiz}")
if faiz:
    for stop in faiz:
        rkeys = g.stop_routes.get(stop, set())
        rnames = sorted(set(k[0] for k in rkeys))
        print(f"    {stop}: {rnames}")

# Q3: What time does the last bus leave from H-9?
print("\nQ3: Last bus from H-9?")
h9 = g.fuzzy_match("H-9")
print(f"  Fuzzy match: {h9}")
if h9:
    for stop in h9:
        rkeys = g.stop_routes.get(stop, set())
        for rk in sorted(rkeys):
            deps = g.schedule.get((rk[0], rk[1], stop), [])
            if deps:
                print(f"    {rk[0]} ({rk[1]}) at {stop}: last = {deps[-1]}")

# Q4: How long from Khanna Pul to Faizabad?
print("\nQ4: Khanna Pul -> Faizabad duration?")
faiz_name = faiz[0] if faiz else "Faizabad"
d4 = g.find_direct_routes("Khanna Pul", faiz_name)
t4 = g.find_transfer_routes("Khanna Pul", faiz_name)
print(f"  Direct: {len(d4)}, Transfer: {len(t4)}")
for r in d4:
    print(f"    {r['route']} ({r['direction']}): {r['estimated_duration']}")
for r in t4:
    print(f"    via {r['transfer_at']}: {r['total_duration']}")

# Q5: Do any routes connect G-9 Markaz to F-10 Markaz?
print("\nQ5: G-9 Markaz -> F-10 Markaz?")
g9 = g.fuzzy_match("G-9 Markaz")
f10 = g.fuzzy_match("F-10 Markaz")
print(f"  G-9 match: {g9}")
print(f"  F-10 match: {f10}")
if g9 and f10:
    d5 = g.find_direct_routes(g9[0], f10[0])
    t5 = g.find_transfer_routes(g9[0], f10[0])
    print(f"  Direct: {len(d5)}, Transfer: {len(t5)}")
    for r in d5:
        print(f"    {r['route']} ({r['direction']}): {r['estimated_duration']}")
    for r in t5:
        print(f"    via {r['transfer_at']}: {r['total_duration']}")

# Check for shared stops count
print("\n=== SHARED STOPS (transfer points) ===")
for stop, keys in sorted(g.shared_stops.items()):
    rnames = sorted(set(k[0] for k in keys))
    if len(rnames) > 1:
        print(f"  {stop}: {rnames}")
