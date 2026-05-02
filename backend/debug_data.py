"""Test the bidirectional pathfinding."""
from graph_builder import TransitGraph

g = TransitGraph()

print("=== Test 1: Khanna Pul -> Nust Metro Station ===")
direct = g.find_direct_routes("Khanna Pul", "Nust Metro Station")
print(f"Direct: {direct}")

transfer = g.find_transfer_routes("Khanna Pul", "Nust Metro Station")
print(f"Transfer: {transfer}")

print("\n=== Test 2: Nust Metro Station -> Khanna Pul (reverse) ===")
direct2 = g.find_direct_routes("Nust Metro Station", "Khanna Pul")
print(f"Direct: {direct2}")

transfer2 = g.find_transfer_routes("Nust Metro Station", "Khanna Pul")
print(f"Transfer: {transfer2}")

print("\n=== Test 3: PIMS Hospital -> Faisal Masjid ===")
direct3 = g.find_direct_routes("PIMS Hospital", "Faisal Masjid")
print(f"Direct: {direct3}")
