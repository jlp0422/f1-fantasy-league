# Circuit outlines

`<season>.json` maps a normalised race location (see `normalizeRaceLocation` in
`helpers/cars.ts`) to an SVG outline: `{ path, start, viewBox }`. It is read by
`getCircuitOutline` (`index.ts`) and drawn by `components/wrapped/art/CircuitArt.tsx`.

## Sources

- Melbourne and Shanghai (2026): FastF1 position data, via
  `supabase-data-generator/generate_circuit_outlines.py`.
- All other circuits: GeoJSON outlines from
  [bacinger/f1-circuits](https://github.com/bacinger/f1-circuits), via
  `supabase-data-generator/generate_circuit_outlines_geojson.py`.

## Attribution

Circuit geometry from bacinger/f1-circuits, used under the MIT License.

Copyright (c) 2019-2025 Tomislav Bacinger

The full licence text is in that repository's `LICENSE.md`.

## Regenerating

```sh
python3 supabase-data-generator/generate_circuit_outlines_geojson.py \
  --season 2026 --source /path/to/f1-circuits.geojson
```

Existing entries in the JSON are kept unless `--overwrite` is passed. Cancelled
rounds are skipped (see `SKIP_ROUNDS` in the script).
