"""
LangChain tools for the CDA Transit AI agent.
Each tool queries the TransitGraph for grounded, factual answers.
"""

from langchain_core.tools import tool
from graph_builder import TransitGraph

_graph = None


def get_graph():
    global _graph
    if _graph is None:
        _graph = TransitGraph()
    return _graph


def _route_names():
    """Get sorted list of unique route short_names for display."""
    g = get_graph()
    return sorted(set(k[0] for k in g.route_info.keys()))


@tool
def find_route(from_stop: str, to_stop: str) -> str:
    """Find available bus routes between two stops including direct and transfer options with estimated travel times. Use this when user wants to travel between two locations."""
    g = get_graph()

    fr_matches = g.fuzzy_match(from_stop)
    to_matches = g.fuzzy_match(to_stop)

    if not fr_matches:
        return f"No stop found matching '{from_stop}'. Some stops: {', '.join(g.all_stops[:15])}"
    if not to_matches:
        return f"No stop found matching '{to_stop}'. Some stops: {', '.join(g.all_stops[:15])}"

    fr, to = fr_matches[0], to_matches[0]
    result = {"from": fr, "to": to}

    direct = g.find_direct_routes(fr, to)
    result["direct_routes"] = direct

    if not direct:
        result["transfer_routes"] = g.find_transfer_routes(fr, to)

    if not direct and not result.get("transfer_routes"):
        result["message"] = "No route found between these two stops in this direction."

    return str(result)


@tool
def get_schedule(route_id: str, stop_name: str) -> str:
    """Get departure times for a specific stop on a specific route. Use this when user asks about schedules or departure times."""
    g = get_graph()

    # Check if route exists (match by short_name across all directions)
    matching_keys = [k for k in g.route_info if k[0] == route_id]
    if not matching_keys:
        return f"Route '{route_id}' not found. Available: {', '.join(_route_names())}"

    matches = g.fuzzy_match(stop_name)
    if not matches:
        return f"Stop '{stop_name}' not found."

    stop = matches[0]

    # Collect departures from all directions
    all_deps = []
    for key in matching_keys:
        deps = g.schedule.get((key[0], key[1], stop), [])
        all_deps.extend(deps)

    all_deps = sorted(set(all_deps))

    if not all_deps:
        # List stops on this route (any direction)
        all_stops = set()
        for key in matching_keys:
            all_stops.update(g.route_stops.get(key, []))
        return f"'{stop}' is not on route {route_id}. Stops on {route_id}: {', '.join(sorted(all_stops))}"

    return str({
        "route": route_id,
        "stop": stop,
        "departures": all_deps,
        "total_departures": len(all_deps),
        "first_departure": all_deps[0],
        "last_departure": all_deps[-1],
    })


@tool
def get_route_info(route_id: str) -> str:
    """Get detailed information about a bus route including all stops. Use this when user asks about a specific route."""
    g = get_graph()

    matching_keys = [k for k in g.route_info if k[0] == route_id]
    if not matching_keys:
        return f"Route '{route_id}' not found. Available: {', '.join(_route_names())}"

    # Use the first matching direction for metadata
    info = g.route_info[matching_keys[0]]

    # Collect stops from all directions
    all_stops_by_dir = {}
    for key in matching_keys:
        stops = g.route_stops.get(key, [])
        cum = g.route_cumtime.get(key, {})
        total = cum.get(stops[-1], 0) if stops else 0
        all_stops_by_dir[key[1]] = {
            "stops": stops,
            "total_stops": len(stops),
            "estimated_total_duration": g.fmt_duration(total),
        }

    return str({
        "route_id": info["route_id"],
        "short_name": info["short_name"],
        "long_name": info["long_name"],
        "total_trips": info["total_trips"],
        "average_headway_min": info["average_headway_min"],
        "directions": all_stops_by_dir,
    })


@tool
def search_stops(query: str) -> str:
    """Search for bus stops by name. Use this first when a stop name is ambiguous or to verify correct spelling."""
    g = get_graph()
    matches = g.fuzzy_match(query)

    if not matches:
        return f"No stops matching '{query}'. Some stops: {', '.join(g.all_stops[:15])}"

    results = []
    for s in matches[:10]:
        route_keys = g.stop_routes.get(s, set())
        # Include both short_name and long_name to prevent hallucinated descriptions
        route_details = []
        seen = set()
        for k in sorted(route_keys):
            if k[0] not in seen:
                seen.add(k[0])
                info = g.route_info.get(k, {})
                route_details.append({
                    "id": k[0],
                    "name": info.get("long_name", k[0]),
                })
        results.append({"stop_name": s, "routes": route_details})

    return str({"matches": results})
