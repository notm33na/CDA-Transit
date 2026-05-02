"""Audit the dataset against project instructions."""
import pandas as pd

df = pd.read_csv("../public/data/routes.csv")
df.columns = df.columns.str.strip()
for c in df.columns:
    if df[c].dtype == object:
        df[c] = df[c].str.strip()

print("=== COLUMNS ===")
print(list(df.columns))

print("\n=== UNIQUE ROUTES ===")
routes = sorted(df["short_name"].unique())
print(f"Count: {len(routes)}")
print(routes)

print("\n=== DIRECTIONS IN CSV ===")
print(df["direction"].unique())
print(df.groupby("direction").size())

print("\n=== ROUTES BY DIRECTION ===")
for d in sorted(df["direction"].unique()):
    sub = sorted(df[df["direction"] == d]["short_name"].unique())
    print(f"  {d}: {len(sub)} routes -> {sub}")

print(f"\n=== TOTAL ROWS: {len(df)} ===")

trip_count = df["trip_id"].nunique()
print(f"=== UNIQUE TRIPS: {trip_count} ===")

print("\n=== TRIPS PER ROUTE ===")
for route in routes:
    sub = df[df["short_name"] == route]
    trips = sub["trip_id"].nunique()
    dirs = sorted(sub["direction"].unique())
    stops = sub["stop_name"].nunique()
    print(f"  {route}: {trips} trips, {stops} stops, directions={dirs}")

print("\n=== DATASET ALLOCATION CHECK ===")
print(f"You have {len(routes)} routes in your dataset.")
print("Per project rules:")
print("  4 members = 8 routes")
print("  3 members = 6 routes")
print("  2 members = 4 routes")
print("  1 member  = 2 routes")
if len(routes) == 8:
    print("=> This matches a 4-member team.")
elif len(routes) == 6:
    print("=> This matches a 3-member team.")
elif len(routes) == 4:
    print("=> This matches a 2-member team.")
elif len(routes) == 2:
    print("=> This matches a 1-member team.")
else:
    print(f"=> WARNING: {len(routes)} routes doesn't match any team size exactly!")

print("\n=== FORWARD PASS CHECK ===")
dirs = df["direction"].unique()
if len(dirs) == 1 and dirs[0] == "Forward":
    print("PASS: Dataset contains ONLY Forward direction. ✅")
else:
    print(f"DATA DIRECTIONS: {list(dirs)}")
    if "Backward" in dirs:
        bwd = len(df[df["direction"] == "Backward"])
        print(f"WARNING: Dataset has {bwd} Backward rows in the CSV!")
    print("NOTE: The project says 'Consider forward pass only in dataset.'")
    print("      The CSV should ideally only contain Forward data.")
    print("      Backward routes can be synthesized in code (which we do).")
