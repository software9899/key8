# Map recipes (kit `MK`, scenes in `index.html`) — the route helper is in route-craft.md

Everything below lives in the module script of `index.html`, between "1. satellite layers" and "server footer". The template is the working sample (Chiang Mai to Bangkok): copy its shape, replace places, boxes and lines.

## 1. Layers = the pictures (`layers.json` → `node route.mjs layers`)

`layers.json` is a list of `{ "name", "bbox": [west, south, east, north] }` (degrees, lon/lat). The command downloads each one from EOX (Sentinel-2 cloudless, 2016, CC BY 4.0, free, no key) with `GET https://tiles.maps.eox.at/wms?…layers=s2cloudless&srs=EPSG:4326`, one request at a time with a pause, cached in `~/.cache/genhaha-map/` (override `MR_CACHE`) so a re-run downloads nothing, writes `assets/gen/<name>.jpg` and `layers.js`; the page loads them in order with `MK.layer`. Add one fast: `node route.mjs layers --add bkk=99.9,13.2,101.1,14.3`; a box around a point: `node route.mjs box --center 99,18.8 --width-deg 1.6`.

| Layer | Lon width | Used at zoom |
| --- | --- | --- |
| base (first, whole region) | 40–60°, **north edge ≤ 26–28°N** (EOX has cloud strips further north) | 3.5 – 6 |
| country / big region | 8–12° | 5 – 9 |
| province / metro | 1.5–3° | 8 – 11.5 |
| city | 0.3–0.5° | 11 – 14 |
| site | 0.05–0.1° | 14 – 16 |

Rules: base first and big enough that the camera never sees past its edge (a 1080×1920 frame at zoom 5.6 shows ≈ 28° of latitude: base `[78,-12,122,26]` with the camera centre near lat 12.6 is safe; if you see a flat blue-grey band, widen the base or zoom in). One layer per level of detail the camera passes through (a z5 → z12 flight needs the layers between). Sharp detail ends near zoom 13–14. Up to ~8 layers.


## 2. Kit

| Call | What |
| --- | --- |
| `MK.geo.country("Thailand")` / `.province("Chiang Mai" \| "TH-50")` / `.countries([…])` / `.provinces([…])` / `.names("th" \| "world")` | borders (all countries + Thailand's 77 provinces). English names. Unknown name throws, list with `MK.geo.names("world")` |
| `MK.fill(geo, { color, opacity, outline, width })` | polygon fill + outline that draws on; `.set(p)` |
| `MK.mask(geo, { opacity })` | dims everything outside the shape; `.set(p)` |
| `MK.arc([lon,lat],[lon,lat], { color, lift })` | straight/great-circle line drawn on; `.set(p)`, `.km` = distance computed from the two points |
| `MK.trace(lineGeo, { color, width })` | draws a route (GeoJSON LineString) on |
| `MK.ring(lon, lat, { radiusKm })` | glowing circle on the ground |
| `MK.pin(lon, lat, { color })` | pin drop + pulse; `.set(p, t)` |
| `MK.label(lon, lat, text, { cls, dx, dy })` / `MK.chip(lon, lat, html, { dx, dy })` | label / pill that follows the map, clamped into the safe area; `<b>` = yellow keyword |
| `MK.stat(null, "77", { unit, label, x, y })` | infographic chip at a screen spot |
| `MK.setStyle("satellite", "paper", k)` | basemap look cross-fade: `relief`, `paper`, `blueprint` |
| `MK.credits({ mode: "end", total: TOTAL })` | attribution line in the last 2.2 s — required, call once |
| `distKm([lon,lat],[lon,lat])` | great-circle km (also `node route.mjs dist lon,lat lon,lat`) |

Every overlay's `.set(p)` must be called in every shot function (0 = hidden), because overlays keep their last value. `p` comes from `ramp(t, a, b)`.

## 3. Camera

`SHOTS = [[tStart, { lon, lat, zoom, pitch, bearing, dur, drift }], …]`, first at 0. Each entry flies from where the camera is (zoom out, pan, plunge) and then drifts slowly (default zoom +0.05/s; `drift: { zoom: 0 }` to hold). `dur: 0` is a hard cut. Fly on the word: `at("c1")` or `atW("c1", "เชียงใหม่")`.
Zoom (1080×1920): 3.5 ≈ South-East Asia · 5.6 ≈ all of Thailand · 8 ≈ a region · 9–11 ≈ a province or city · 14 ≈ a district. `pitch` 0 = top-down; 30–55 for a city. The camera `lat` sets the screen centre; the place talked about should sit a little above the centre (subtitles are at y ≈ 1290+), so use a `lat` slightly south of it.

## 4. Numbers and honesty

- Distances come from coordinates (`arc.km`, `distKm`): straight-line (great-circle) distance is not the road distance. Say which one, and give a road or flight figure only as "ราว"/"≈" and only if you know it.
- Credits are required: Sentinel-2 cloudless by EOX (CC BY 4.0), borders geoBoundaries (CC BY 4.0) / Natural Earth. `MK.credits` prints the imagery line; `video.json → sources` gets it from `layers`.
- Sensitive stories (disasters, crimes, real victims): no accusations, no private people; label "อิงจากเรื่องจริง" and name sources.

## 5. Look

Calm and cinematic: ONE accent colour for what the line talks about, dim the rest (`MK.mask`), never fill everything. Something readable in every beat (a shape, a label or a chip). No emoji, no icons. No chip on top of a `.lbl.big`. Text only y 250–1520, nothing right of x 960 below y 900; keep chips clear of the subtitle band (y ≈ 1300–1450).
<!-- genhaha:915fb0ee0889 -->
