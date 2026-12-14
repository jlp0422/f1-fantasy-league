"""Generate circuit outline SVG paths from bacinger/f1-circuits GeoJSON.

Fallback for generate_circuit_outlines.py (FastF1) when F1 live timing is not
reachable. Writes the same JSON shape to client/constants/circuits/<season>.json:
    { "<key>": { "path": "M x y L ... Z", "start": [x, y], "viewBox": "0 0 W H" } }
where <key> is the DB `race.location`, normalised like client/helpers/cars.ts
`normalizeRaceLocation`.

Circuit geometry: https://github.com/bacinger/f1-circuits
    MIT License, Copyright (c) 2019-2025 Tomislav Bacinger
    (the full licence text is in that repository's LICENSE.md)

Each LineString (lon/lat) is projected with an equirectangular projection
(x = lon * cos(mean lat), y = -lat, so north is up), simplified/subdivided to
roughly 150-300 points, then normalised into a 0..1000 box (aspect ratio kept,
centred, PAD of padding on every side). `start` is the first coordinate.

Existing entries in the output file are kept by default (e.g. the FastF1 ones
for Melbourne and Shanghai); pass --overwrite to replace them.

Usage (standard library only, from supabase-data-generator/):
    python3 generate_circuit_outlines_geojson.py --season 2026 \\
        --source /path/to/f1-circuits.geojson   # or a directory of *.geojson

Env (read from the environment, or client/.env.local as a fallback):
    NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
"""

import argparse
import glob
import json
import math
import os
import re
import sys
import unicodedata
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
CLIENT_DIR = os.path.join(HERE, "..", "client")
MIN_POINTS = 150
MAX_POINTS = 300
BOX = 1000  # longest side of the normalised outline
PAD = 40  # padding around the outline inside the viewBox

# Rounds that were cancelled and have no race to draw (season -> round numbers).
SKIP_ROUNDS = {2026: {5}}

# DB race.location (lowercased) -> GeoJSON circuit id, for names that do not
# match the GeoJSON `Location` field directly.
LOCATION_OVERRIDES = {
    "monte carlo": "mc-1929",  # GeoJSON: Monaco
    "spa": "be-1925",  # GeoJSON: Spa Francorchamps
    "abu dhabi": "ae-2009",  # GeoJSON: Yas Marina
    "yas marina": "ae-2009",
    "marina bay": "sg-2008",  # GeoJSON: Singapore
    "madrid": "es-2026",  # Circuito de Madring
    "interlagos": "br-1940",  # GeoJSON: Sao Paulo
    "jeddah": "sa-2021",
    "lusail": "qa-2004",
    "sakhir": "bh-2002",
}

# DB race name -> GeoJSON circuit id, tried when the location does not match.
NAME_OVERRIDES = {
    "monaco grand prix": "mc-1929",
    "abu dhabi grand prix": "ae-2009",
    "spanish grand prix": "es-2026",
}


def normalize_race_location(location):
    """Mirror of normalizeRaceLocation in client/helpers/cars.ts."""
    spaced = "-".join(location.lower().split(" "))
    return re.sub(r"[^\w-]", "", spaced, flags=re.ASCII)


def fold(text):
    """Lowercase and strip accents, for comparing names across sources."""
    decomposed = unicodedata.normalize("NFKD", text)
    return "".join(c for c in decomposed if not unicodedata.combining(c)).lower().strip()


def load_env():
    env_file = os.path.join(CLIENT_DIR, ".env.local")
    if not os.path.exists(env_file):
        return
    with open(env_file) as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip().strip("\"'"))


def supabase_get(path):
    url = os.environ["NEXT_PUBLIC_SUPABASE_URL"]
    key = os.environ["NEXT_PUBLIC_SUPABASE_ANON_KEY"]
    req = urllib.request.Request(
        f"{url}/rest/v1/{path}", headers={"apikey": key, "Authorization": f"Bearer {key}"}
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.load(resp)


def fetch_db_races(season):
    """Return {round_number: {name, location}} for the season from Supabase."""
    season_id = supabase_get(f"season?select=id&year=eq.{season}")[0]["id"]
    races = supabase_get(
        f"race?select=round_number,name,location&season_id=eq.{season_id}"
        "&order=round_number"
    )
    return {r["round_number"]: r for r in races}


def load_circuits(source):
    """Return {circuit id: {"location", "name", "coords"}} from a file or dir."""
    paths = (
        sorted(glob.glob(os.path.join(source, "*.geojson")))
        if os.path.isdir(source)
        else [source]
    )
    circuits = {}
    for path in paths:
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
        features = data["features"] if data.get("type") == "FeatureCollection" else [data]
        for feat in features:
            geom = feat.get("geometry") or {}
            props = feat.get("properties") or {}
            if geom.get("type") != "LineString":
                continue
            cid = props.get("id") or os.path.splitext(os.path.basename(path))[0]
            circuits[cid] = {
                "location": props.get("Location", ""),
                "name": props.get("Name", ""),
                "coords": [(c[0], c[1]) for c in geom["coordinates"]],
            }
    return circuits


def match_circuit(race, circuits):
    """Return (circuit id, how) for a DB race, or (None, None)."""
    loc = fold(race["location"])
    if loc in LOCATION_OVERRIDES and LOCATION_OVERRIDES[loc] in circuits:
        return LOCATION_OVERRIDES[loc], "override"
    name = fold(race["name"])
    if name in NAME_OVERRIDES and NAME_OVERRIDES[name] in circuits:
        return NAME_OVERRIDES[name], "override"
    for cid, c in circuits.items():
        if fold(c["location"]) == loc:
            return cid, "location"
    for cid, c in circuits.items():
        if loc and (loc in fold(c["name"]) or loc in fold(c["location"])):
            return cid, "name"
    return None, None


def project(coords):
    """Equirectangular projection with north up (SVG y grows downwards)."""
    mean_lat = sum(lat for _, lat in coords) / len(coords)
    k = math.cos(math.radians(mean_lat))
    return [(lon * k, -lat) for lon, lat in coords]


def _perp_dist(p, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    if dx == 0 and dy == 0:
        return math.hypot(p[0] - a[0], p[1] - a[1])
    t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)
    t = max(0.0, min(1.0, t))
    return math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy))


def rdp(points, eps):
    """Ramer-Douglas-Peucker simplification (iterative)."""
    keep = [False] * len(points)
    keep[0] = keep[-1] = True
    stack = [(0, len(points) - 1)]
    while stack:
        lo, hi = stack.pop()
        best, idx = 0.0, None
        for i in range(lo + 1, hi):
            d = _perp_dist(points[i], points[lo], points[hi])
            if d > best:
                best, idx = d, i
        if idx is not None and best > eps:
            keep[idx] = True
            stack.append((lo, idx))
            stack.append((idx, hi))
    return [p for p, k in zip(points, keep) if k]


def fit_point_count(points):
    """Bring a closed ring (first point repeated last) to MIN..MAX points."""
    if len(points) > MAX_POINTS:
        lo, hi = 0.0, 1.0
        best = points
        for _ in range(30):
            eps = (lo + hi) / 2
            simp = rdp(points, eps)
            if len(simp) > MAX_POINTS:
                lo = eps
            else:
                hi, best = eps, simp
        points = best
    # Too few points: split the longest segments, which keeps every corner.
    while len(points) - 1 < MIN_POINTS:
        segs = [math.dist(points[i], points[i + 1]) for i in range(len(points) - 1)]
        i = segs.index(max(segs))
        mid = ((points[i][0] + points[i + 1][0]) / 2, (points[i][1] + points[i + 1][1]) / 2)
        points = points[: i + 1] + [mid] + points[i + 1 :]
    return points


def build_outline(coords):
    """Project, fit the point count, normalise into a path/start/viewBox."""
    pts = project(coords)
    if math.dist(pts[0], pts[-1]) > 1e-12:
        pts.append(pts[0])  # close the ring
    pts = fit_point_count(pts)[:-1]  # the closing Z replaces the repeated point
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    min_x, min_y = min(xs), min(ys)
    w, h = max(xs) - min_x, max(ys) - min_y
    scale = BOX / max(w, h, 1e-12)
    norm = [((x - min_x) * scale + PAD, (y - min_y) * scale + PAD) for x, y in pts]
    path = "M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in norm) + " Z"
    start = [round(norm[0][0], 1), round(norm[0][1], 1)]
    view_box = f"0 0 {w * scale + 2 * PAD:.0f} {h * scale + 2 * PAD:.0f}"
    return path, start, view_box, len(norm)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--season", type=int, default=2026)
    parser.add_argument(
        "--source", required=True, help="f1-circuits.geojson or a directory of *.geojson"
    )
    parser.add_argument(
        "--overwrite", action="store_true", help="replace entries already in the JSON"
    )
    args = parser.parse_args()

    load_env()
    circuits = load_circuits(args.source)
    db_races = fetch_db_races(args.season)

    dest = os.path.join(CLIENT_DIR, "constants", "circuits", f"{args.season}.json")
    out = {}
    if os.path.exists(dest):
        with open(dest) as f:
            out = json.load(f)

    rows, unmatched = [], []
    for round_number, race in sorted(db_races.items()):
        location = race["location"]
        key = normalize_race_location(location)
        if round_number in SKIP_ROUNDS.get(args.season, set()):
            rows.append((round_number, location, key, "skipped (cancelled)"))
            continue
        if key in out and not args.overwrite:
            rows.append((round_number, location, key, "kept existing"))
            continue
        cid, how = match_circuit(race, circuits)
        if cid is None:
            unmatched.append((round_number, race["name"], location))
            rows.append((round_number, location, key, "UNMATCHED"))
            continue
        path, start, view_box, n = build_outline(circuits[cid]["coords"])
        out[key] = {"path": path, "start": start, "viewBox": view_box}
        rows.append((round_number, location, key, f"geojson {cid} ({how}, {n} pts)"))

    os.makedirs(os.path.dirname(dest), exist_ok=True)
    with open(dest, "w") as f:
        json.dump(out, f, separators=(",", ":"), ensure_ascii=True)
        f.write("\n")

    print("round | DB location | key | source")
    for r in rows:
        print(" | ".join(str(c) for c in r))
    if unmatched:
        print("\nUnmatched races:")
        for r in unmatched:
            print(f"  round {r[0]}: {r[1]} ({r[2]})")
    print(f"\nWrote {len(out)} circuits to {dest} ({os.path.getsize(dest)} bytes)")
    if unmatched:
        sys.exit(1)


if __name__ == "__main__":
    main()
