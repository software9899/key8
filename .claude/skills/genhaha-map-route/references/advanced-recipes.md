# Advanced recipes: real roads, land outlines, photos, elevation and labels that never collide

These recipes are proven in a 103 s clip (ม.ราม อุทัยธานี). Use them whenever the story is about a place, not only about a line.

## 1. Real road geometry (OSRM, free, no key)

```bash
curl -s -A "map-clip/1.0" "https://router.project-osrm.org/route/v1/driving/LON1,LAT1;LON2,LAT2?overview=simplified&geometries=geojson" \
 | node -e 'const r=JSON.parse(require("fs").readFileSync(0)).routes[0];console.log((r.distance/1000).toFixed(1),"km",Math.round(r.duration/60),"min");console.log(JSON.stringify(r.geometry.coordinates.filter((_,i,a)=>i%Math.ceil(a.length/14)===0)))'
```

- Put the thinned coordinates between the named stops as unnamed bend points.
- Set `totalKm` to the sum of the OSRM legs and `h` to the cumulative hours.
- Name OSRM in `video.json → sources` and say "ไม่รวมรถติด".

## 2. Land or campus outline (OpenStreetMap)

1. Find the way id. Use Nominatim: `https://nominatim.openstreetmap.org/search?q=NAME&format=json&polygon_geojson=1` (send a User-Agent). Or run an Overpass `is_in` query. If Overpass returns 406 or 502, add a User-Agent, retry once, then fall back to Nominatim.
2. Fetch the full polygon: `https://api.openstreetmap.org/api/0.6/way/ID/full.json`. Build a GeoJSON `Polygon` from its node order.
3. Save it as `assets/campus.js` (`window.CAMPUS = {...}`) and load it with a `<script>` tag. `fetch` is not allowed in the page.
4. Draw it: `const campus = MK.fill(window.CAMPUS, { color: "#ffb547", opacity: .28, outline: "#ffe14d", width: 5 });` and fade it in the clock: `campus.set(p, ramp(t, a, b))`.
5. Province outlines are built in: `MK.fill(MK.geo.province("Uthai Thani"), {...})`.

Do not print the measured area as the official area. The OSM outline is approximate. Narrate the figure from the official source.

## 3. Photo cards (Wikimedia Commons)

- Search with the Commons API: `action=query&generator=search&gsrnamespace=6&gsrsearch=…&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=900`. Send a User-Agent and pause 1–2 s between calls, because the API rate-limits.
- Read `Artist` and `LicenseShortName` from the result. Download the `thumburl` into `assets/photos/`.
- `MK.card(img, { caption, credit: "Author · CC BY-SA 4.0", w: 300–440, x, y: 1030–1050, rot: ±2–4 })`. Show the card with `.set(p, win(t, arrive, leave))` while the voice talks about that place.
- Two cards side by side work well: w 300, h 330, x 290 and 760. Keep cards above the subtitles (y < 1250 for the card's bottom edge).

## 4. Stop labels that never hit the title, the chip or each other

The route's built-in labels clamp to the screen and can land on the stage title. For dense stops:

```js
const R = Route(MK, points, { ..., labels: false });
const SL = [["ชื่อ", lon, lat, side]].map(([n, lo, la, sd]) =>
  MK.label(lo, la, n, { cls: "sm", clamp: false, dy: -34, dx: sd * (Array.from(n).length * 10 + 76), anchor: "center" }));
// in the clock, after R.frame(t):
SL[i].set(win(t, R.sched[i].arrive, hideAt));
```

Put the label on the side away from the screen edge (`side` ±1). Check every label on real frames.

## 5. Elevation chart ("สูงจากระดับน้ำทะเล")

- Data: `https://api.open-meteo.com/v1/elevation?latitude=a,b,c&longitude=x,y,z`. It is the Copernicus DEM at 90 m. Say "ค่าประมาณ" and name the source on the chart.
- Build an HTML box inside its `<section>`: one row per place, holding a name, a number and a bar track. Animate it with the motion helpers:

```js
tl.to("#elevbox", { opacity: 1, duration: .5 }, at("f1") - .2);
tl.fromTo("#f1", { scaleX: 0 }, { scaleX: Math.max(.012, v / MAX), duration: .8, ease: "power2.out" }, t0);
count("#n1", 0, v, t0, .8, 0, " ม.");
```

- Use a near-opaque background (`rgba(4,8,14,.96)`) so the map does not show through. Place the box from top 470 px, so it stays clear of the chip at y 392.
- For a hill or temple on a hill, say whether the value is the foot or the summit.

## 6. Pacing for longer clips (60–110 s)

- Structure: hook → history beats, each with a year label → the route with 3–4 stops and their photos → one far landmark (a pin plus a zoomed-out camera) → a chart → an ending question.
- Fade the province fill in again only after the camera has pulled back. Otherwise a full-screen tint flashes during the zoom.
