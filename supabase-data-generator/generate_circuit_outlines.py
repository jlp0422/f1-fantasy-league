"""Generate circuit outline SVG paths from FastF1 position data.

For each round of a season, takes the fastest lap's X/Y position data from the
race (or qualifying when the race has no usable data), rotates it to the
circuit's usual orientation, resamples it to ~240 points, normalises it into a
0..1000 box and writes an SVG path to client/constants/circuits/<season>.json.

Circuits are keyed by the race `location` stored in Supabase `race.location`,
normalised like client/helpers/cars.ts `normalizeRaceLocation`.

Usage (from supabase-data-generator/):
    venv/bin/python generate_circuit_outlines.py --season 2026

Env (read from the environment, or client/.env.local as a fallback):
    NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY
"""

import argparse
import json
import os
import re
import socket
import sys

import fastf1
import numpy as np
import requests

HERE = os.path.dirname(os.path.abspath(__file__))
CLIENT_DIR = os.path.join(HERE, "..", "client")
POINTS = 240  # target point count after resampling
BOX = 1000  # longest side of the normalised outline
PAD = 40  # padding around the outline inside the viewBox


def normalize_race_location(location):
    """Mirror of normalizeRaceLocation in client/helpers/cars.ts."""
    spaced = "-".join(location.lower().split(" "))
    return re.sub(r"[^\w-]", "", spaced, flags=re.ASCII)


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


def fetch_db_races(season):
    """Return {round_number: location} for the season from Supabase."""
    url = os.environ["NEXT_PUBLIC_SUPABASE_URL"]
    key = os.environ["NEXT_PUBLIC_SUPABASE_ANON_KEY"]
    headers = {"apikey": key, "Authorization": f"Bearer {key}"}
    seasons = requests.get(
        f"{url}/rest/v1/season?select=id&year=eq.{season}", headers=headers
    ).json()
    season_id = seasons[0]["id"]
    races = requests.get(
        f"{url}/rest/v1/race?select=round_number,name,location"
        f"&season_id=eq.{season_id}&order=round_number",
        headers=headers,
    ).json()
    return {r["round_number"]: r for r in races}


def uncached_and_unreachable(session):
    """Why a session cannot be loaded quickly, or None if it can.

    A session is fine if its position data is already in the FastF1 cache, or
    if F1 live timing answers for it. Otherwise loading would only stall.
    """
    cached = os.path.join(
        HERE, "cache", session.api_path.strip("/").replace("static/", "", 1),
        "position_data.ff1pkl",
    )
    if os.path.exists(cached):
        return None
    url = f"https://livetiming.formula1.com{session.api_path}SessionStatus.json"
    try:
        status = requests.get(url, timeout=10).status_code
    except requests.RequestException as e:
        return f"not cached and live timing is unreachable ({e.__class__.__name__})"
    if status >= 400:
        return f"not cached and live timing returned HTTP {status}"
    return None


def load_session(season, round_number, kind):
    """Load a session, retrying once on failure. Returns None if unavailable."""
    last = None
    for _ in range(2):
        try:
            session = fastf1.get_session(season, round_number, kind)
            reason = uncached_and_unreachable(session)
            if reason:
                print(f"  warning: {kind} skipped: {reason}")
                return None
            session.load(telemetry=True, laps=True, weather=False, messages=False)
            return session
        except Exception as e:  # noqa: BLE001 - FastF1 raises many types
            last = e
    print(f"  warning: {kind} session failed to load: {last}")
    return None


def fastest_lap_xy(session):
    """Return an (n, 2) array of X/Y for the fastest lap, or None."""
    laps = session.laps
    if laps is None or laps.empty:
        return None
    lap = laps.pick_fastest()
    if lap is None or (hasattr(lap, "empty") and lap.empty):
        return None
    pos = lap.get_pos_data()
    if pos is None or pos.empty:
        return None
    pos = pos.dropna(subset=["X", "Y"])
    if len(pos) < 50:
        return None
    return pos[["X", "Y"]].to_numpy(dtype=float)


def rotate(xy, degrees):
    """Rotate as in the FastF1 circuit-rotation example."""
    angle = np.deg2rad(degrees)
    rot = np.array([[np.cos(angle), np.sin(angle)], [-np.sin(angle), np.cos(angle)]])
    return xy @ rot


def resample(xy, n):
    """Resample a polyline to n points evenly spaced by arc length."""
    seg = np.hypot(*np.diff(xy, axis=0).T)
    dist = np.concatenate([[0], np.cumsum(seg)])
    keep = np.concatenate([[True], seg > 1e-9])  # drop repeated points
    xy, dist = xy[keep], dist[keep]
    targets = np.linspace(0, dist[-1], n, endpoint=False)
    return np.column_stack(
        [np.interp(targets, dist, xy[:, 0]), np.interp(targets, dist, xy[:, 1])]
    )


def build_outline(xy, rotation):
    """Rotate, resample and normalise into a path, start point and viewBox."""
    if rotation:
        xy = rotate(xy, rotation)
    xy = resample(xy, POINTS)
    xy[:, 1] = -xy[:, 1]  # track coordinates are y-up, SVG is y-down
    mins, maxs = xy.min(axis=0), xy.max(axis=0)
    size = maxs - mins
    scale = BOX / max(size.max(), 1e-9)
    xy = (xy - mins) * scale
    w, h = size * scale + 2 * PAD
    xy = xy + PAD  # centred: padding is equal on both sides of each axis
    coords = [f"{x:.1f} {y:.1f}" for x, y in xy]
    path = "M" + " L".join(coords) + " Z"
    start = [round(float(xy[0, 0]), 1), round(float(xy[0, 1]), 1)]
    return path, start, f"0 0 {w:.0f} {h:.0f}"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--season", type=int, default=2026)
    args = parser.parse_args()

    # A stalled F1 live-timing request must not hang the whole run.
    socket.setdefaulttimeout(30)
    load_env()
    os.chdir(HERE)  # the FastF1 cache lives in supabase-data-generator/cache
    os.makedirs("cache", exist_ok=True)
    fastf1.Cache.enable_cache("cache")

    db_races = fetch_db_races(args.season)
    schedule = fastf1.get_event_schedule(args.season, include_testing=False)
    by_name = {str(e["EventName"]).strip().lower(): e for _, e in schedule.iterrows()}
    out = {}
    rows = []

    for round_number, race in sorted(db_races.items()):
        location = race["location"]
        key = normalize_race_location(location)
        print(f"Round {round_number}: {race['name']} ({location})")
        xy, source, rotation = None, None, 0.0
        # FastF1 round numbers can differ from the DB's (cancelled rounds,
        # reordering), so match the event by race name.
        event = by_name.get(race["name"].strip().lower())
        if event is None:
            print(f"  warning: '{race['name']}' is not in the FastF1 schedule")
        for kind in ("R", "Q") if event is not None else ():
            session = load_session(args.season, int(event["RoundNumber"]), kind)
            if session is None:
                continue
            try:
                xy = fastest_lap_xy(session)
            except Exception as e:  # noqa: BLE001 - e.g. DataNotLoadedError
                print(f"  warning: {kind} data unavailable: {e}")
                xy = None
            if xy is None:
                print(f"  warning: no usable position data in {kind}")
                continue
            source = kind
            try:
                rotation = float(session.get_circuit_info().rotation)
            except Exception as e:  # noqa: BLE001
                print(f"  warning: no circuit rotation ({e}); using 0")
            fastf1_loc = session.event["Location"]
            if normalize_race_location(fastf1_loc) != key:
                print(f"  note: FastF1 location '{fastf1_loc}' != DB '{location}'")
            break
        if xy is None:
            print(f"  warning: skipping round {round_number}, no outline available")
            rows.append((round_number, location, key, "SKIPPED", "-"))
            continue
        path, start, view_box = build_outline(xy, rotation)
        out[key] = {"path": path, "start": start, "viewBox": view_box}
        rows.append((round_number, location, key, str(POINTS), source))

    dest = os.path.join(CLIENT_DIR, "constants", "circuits", f"{args.season}.json")
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    with open(dest, "w") as f:
        json.dump(out, f, separators=(",", ":"), ensure_ascii=True)
        f.write("\n")

    print("\nround | DB location | key | points | source")
    for r in rows:
        print(" | ".join(str(c) for c in r))
    print(f"\nWrote {len(out)} circuits to {dest} ({os.path.getsize(dest)} bytes)")
    if len(out) != len(db_races):
        print(f"Skipped {len(db_races) - len(out)} round(s)", file=sys.stderr)


if __name__ == "__main__":
    main()
