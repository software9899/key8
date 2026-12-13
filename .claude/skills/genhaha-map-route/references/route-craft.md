# Route craft (route-kit.mjs)

`template/route-kit.mjs` sits on top of `map-kit.mjs`. It turns a list of points into one smooth line, a moving marker, stop pins with name labels, a stage title and a running distance / time chip, and a camera that follows the marker. Everything is a pure function of `t`.

## Points

```js
const R = Route(MK, [
  { name: "กรุงเทพฯ", lon: 100.5316, lat: 13.8032, h: 0 },   // named = a stop (numbered pin + label)
  { lon: 100.599, lat: 13.913 },                              // unnamed = only bends the line
  { name: "อยุธยา", lon: 100.5554, lat: 14.3533, h: 1.5, stage: "ถึงเมืองหลวงเก่า" },
  …
], { color: "#ffb547", totalKm: 750 });
```

- First and last point must be named. 3–6 stops is the sweet spot (labels stay readable).
- Unnamed points: add one every ~30–60 km where the real path bends (a coarse polyline looks like a ruler line). The curve passes through every point (Catmull-Rom), so a wrong point shows.
- `h` = cumulative hours at the stop (timetable, a round estimate). Give it on every stop or none: with none the chip uses `speed` km/h (default 60).
- `totalKm`: the real length of the route when you know it from a source. The drawn line is a simplified path (shorter than the real track), so the km counter is scaled to this number. Without it the counter shows the length of the drawn line (straight pieces + curve, great-circle). Say "ประมาณ" in the narration either way.
- `approx: true` (default in the templates): the counter reads "ราว 750 กม. | ราว 13 ชม." (km rounded to 10, hours to 0.5) so estimates look like estimates. Turn it off only for exact data.
- `stage`: title of the leg that ENDS at this stop (default "A → B"); `label`: text on the map if it should differ from `name`.
- Coordinates: `[lon, lat]`, lon first. Look them up from a real source (station list, Wikipedia infobox); do not guess. Check with `node route.mjs dist lon,lat lon,lat lon,lat …` (legs + total).

## Time: tie the marker to the narration

```js
R.schedule([
  { depart: at("b1") + 0.1 },                          // leaves stop 1
  { arrive: end("b1") - 0.1, depart: at("c1") + 0.1 }, // reaches stop 2, waits, leaves
  …
  { arrive: end("e1") - 0.1 },                         // reaches the last stop
]);
```

One entry per stop. Write the script so the line that says "ถึง X" ENDS with the stop name; then the marker arrives as the name is spoken. A leg should last 2.5–5 s; shorter looks like a jump, longer drags. The marker eases out of and into each stop.

## Camera

```js
const CAM = [
  [0, { lon: 99.8, lat: 16.3, zoom: 6.3, up: 70, zoomRate: 0.03 }],   // fixed view (overview), slow push
  [at("b1") - 0.7, { follow: true, zoom: 8.5, dur: 1.9 }],           // rides the marker
  [at("d1") - 0.2, { follow: true, zoom: 8.9, pitch: 18 }],           // closer / tilted for a stretch
  [end("e1") + 0.3, { lon: 99.8, lat: 16.3, zoom: 6.3, up: 70, dur: 2.4 }],   // pull back: the whole journey
];
```

`follow` keeps the marker ≈ 240 px above screen centre (`up`), so it stays clear of the subtitles (y ≈ 1290+); a small look-ahead and a window average smooth the corners. Zoom 8–9.5 for a 700 km route, 10–11 for a city walk. Fixed views fly in over `dur` (default 1.6 s) with a zoom dip when the move is long. In the clock callback call `R.cam(t, CAM)` before `R.frame(t)`.

## Layers

The camera passes the whole corridor at zoom 8–9, so one big picture is soft. Make the corridor out of 3–5 boxes along the path, each ≈ 1.5° × 1.5° (≈ 120 m/px at 1536 px): `node route.mjs box --center lon,lat --width-deg 1.5 --aspect 1`. Keep the base ≤ 25.5 °N (cloud strips north of it) and widen the base if you see a flat blue-grey band at the top of the overview. ≤ 8 layers.

## Layout rules (already in the kit)

Stage title y 300, chip y 392 (safe area 250–1520), subtitles y ≈ 1290. Pins are numbered, labels alternate left / right of the pin. Hook title: hide it before the marker leaves (it shares y 300 with the stage title). No emoji; the marker is a ring with a direction arrow.

## Honest numbers

Distances and times are estimates of a typical service. Narrate them with "ราว / ประมาณ". A historical or mythic route: say "เส้นทางโดยประมาณ" and cite the source in `video.json → sources`.

## Credits and music

`MK.credits({ mode: "end", total: TOTAL })` prints one 26 px line (y 1425, ends above y 1520) in the last 2.2 s: Sentinel-2 cloudless by EOX (CC BY 4.0). Keep it. The overview starts with a dark gradient at the top (`#topfade`) that hides the cloud strip EOX leaves north of ~24°N. Background music: see `route.mjs music` (synthesized, free).
<!-- genhaha:915fb0ee0889 -->
