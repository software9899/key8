// route-kit.mjs — journey helper on top of map-kit.mjs (MK). Free, deterministic (every frame is a pure function of t).
//
//   import { MapKit, ramp, SAFE } from "./map-kit.mjs";
//   import { Route, haversine, smooth } from "./route-kit.mjs";
//   const MK = MapKit("#gl", { w: 1080, h: 1920, ui: "#mapui", origin: [100.5, 16] });
//   const R = Route(MK, [
//     { name: "กรุงเทพฯ", lon: 100.517, lat: 13.737, h: 0 },        // a named point = a stop (pin + label)
//     { lon: 100.60, lat: 13.91 },                                  // no name = only shapes the line (waypoint)
//     { name: "อยุธยา", lon: 100.554, lat: 14.357, h: 1.5 },        // h = cumulative hours (optional; else km / speed)
//     …
//   ], { color: "#ffb547", speed: 60 });
//   R.schedule([{ depart: at("b1") }, { arrive: at("c1"), depart: at("c1") + 0.6 }, …, { arrive: at("f1") }]);   // when the marker leaves / reaches each stop
//   const CAM = [[0, { lon: 100.3, lat: 14, zoom: 7 }], [at("b1") - 0.3, { follow: true, zoom: 8.6 }], …];
//   …inside MapKit.clock(tl, TOTAL, (t) => { R.cam(t, CAM); R.frame(t); … })
//
// R.frame(t) sets everything the journey owns: the faint planned line, the drawn line, the moving marker, pins + labels (when the
// marker arrives), the stage title and the distance / time chip. R.cam(t, plan) is the camera: fixed views and "follow the marker".
import { THREE, SAFE } from "./map-kit.mjs";

const D2R = Math.PI / 180, EARTH_KM = 6371.0088, RM = 6378137;
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ramp = (t, a, b) => { const x = clamp01((t - a) / Math.max(1e-4, b - a)); return x * x * (3 - 2 * x); };
const mix = (a, b, f) => a + (b - a) * f;

// great-circle distance in km between [lon, lat] points
export const haversine = ([lo1, la1], [lo2, la2]) => {
  const a = Math.sin(((la2 - la1) * D2R) / 2) ** 2 + Math.cos(la1 * D2R) * Math.cos(la2 * D2R) * Math.sin(((lo2 - lo1) * D2R) / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(a)));
};
export const pathKm = (pts) => pts.reduce((s, p, i) => (i ? s + haversine(pts[i - 1], p) : 0), 0);

// waypoints -> smooth polyline through every waypoint (Catmull-Rom, `per` samples per segment). Returns { pts, index } where
// index[i] = position of waypoint i inside pts (so a stop sits exactly on the line).
export function smooth(wp, { per = 14, tension = 0.5 } = {}) {
  const n = wp.length, pts = [], index = [];
  const P = (i) => wp[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < n - 1; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    index.push(pts.length);
    for (let k = 0; k < per; k++) {
      const u = k / per, u2 = u * u, u3 = u2 * u, out = [];
      for (let c = 0; c < 2; c++) {
        const m1 = (p2[c] - p0[c]) * tension, m2 = (p3[c] - p1[c]) * tension;
        out.push((2 * u3 - 3 * u2 + 1) * p1[c] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2[c] + (u3 - u2) * m2);
      }
      pts.push(out);
    }
  }
  index.push(pts.length); pts.push([...wp[n - 1]]);
  return { pts, index };
}

const fmtDefault = {
  th: { km: "กม.", h: "ชม.", m: "น.", about: "ราว" },
  en: { km: "km", h: "h", m: "min", about: "~" },
};
const CSS = `
.rk-hud { position: absolute; left: 0; top: 0; width: 1080px; pointer-events: none; opacity: 0; }
.rk-stage { position: absolute; left: 60px; width: 960px; text-align: center; font-family: Kanit, sans-serif; font-weight: 700; font-size: 46px; line-height: 1.3; color: #f3ead6;
  text-shadow: 0 0 2px #000, 2px 2px 0 rgba(0,0,0,.85), -2px 2px 0 rgba(0,0,0,.85), 0 4px 14px rgba(0,0,0,.75); white-space: nowrap; }
.rk-stage b { color: var(--accent, #ffb547); font-weight: 800; margin-right: 12px; }
.rk-chip { position: absolute; left: 50%; transform: translateX(-50%); display: flex; align-items: baseline; gap: 22px; white-space: nowrap; font-family: Kanit, sans-serif; font-weight: 600; font-size: 38px; line-height: 1.3;
  padding: 6px 30px 10px; border-radius: 999px; background: rgba(4,8,14,.92); color: #fff; border: 2px solid rgba(255,255,255,.22); box-shadow: 0 4px 16px rgba(0,0,0,.45); font-variant-numeric: tabular-nums; }
.rk-chip b { color: #ffe14d; font-weight: 800; }
.rk-chip i { width: 2px; align-self: stretch; margin: 8px 0; background: rgba(255,255,255,.28); }
`;
const injectCSS = () => { if (document.getElementById("rk-css")) return; const s = document.createElement("style"); s.id = "rk-css"; s.textContent = CSS; document.head.appendChild(s); };

/**
 * Route(MK, points, opts)
 *   points  [{ name?, lon, lat, h?, stage?, label? }]  first + last must be named. name = stop. h = cumulative hours at the stop. stage = title of the leg that ENDS here.
 *   opts    color, speed (km/h when no h), totalKm (real route length; the counter scales to it, default = length of the drawn line), per (curve samples), tension, lang "th"|"en", width, markerPx, hud { stageY, chipY }, pins (true), labels (true), showPlan (faint full line),
 *           stageText(i, from, to) -> html, units { km, h, m }
 */
export function Route(MK, points, opts = {}) {
  injectCSS();
  const { approx = false, color = "#ffb547", speed = 60, per = 14, tension = 0.5, lang = "th", width = 6, markerPx = 84, pins = true, labels = true, showPlan = true } = opts;
  const U = { ...fmtDefault[lang === "en" ? "en" : "th"], ...(opts.units || {}) }, H = opts.h ?? 1920, hud = { stageY: 300, chipY: 392, ...(opts.hud || {}) };
  if (points.length < 2 || !points[0].name || !points[points.length - 1].name) throw new Error("Route: need ≥ 2 points; the first and last must have a name (they are stops)");
  const { pts, index } = smooth(points.map((p) => [p.lon, p.lat]), { per, tension });

  // ---- distances: km (great circle, summed along the curve) and scene length (what the drawn line uses), so marker, line and counter agree
  const W = pts.map(([lo, la]) => MK.W(lo, la));
  const km = [0], sc = [0];
  for (let i = 1; i < pts.length; i++) { km.push(km[i - 1] + haversine(pts[i - 1], pts[i])); sc.push(sc[i - 1] + W[i].distanceTo(W[i - 1])); }
  const geoKm = km[km.length - 1], kScale = opts.totalKm ? opts.totalKm / geoKm : 1;   // the drawn line is a simplified path: when the real length is known (opts.totalKm) the counter is scaled to it
  if (kScale !== 1) for (let i = 0; i < km.length; i++) km[i] *= kScale;
  const totalKm = km[km.length - 1], totalSc = sc[sc.length - 1];
  const seek = (p) => { p = clamp01(p); const L = p * totalSc; let lo = 1, hi = pts.length - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (sc[mid] < L) lo = mid + 1; else hi = mid; } return [lo, clamp01((L - sc[lo - 1]) / Math.max(1e-9, sc[lo] - sc[lo - 1]))]; };
  const pos = (p) => { const [k, f] = seek(p); return [mix(pts[k - 1][0], pts[k][0], f), mix(pts[k - 1][1], pts[k][1], f)]; };
  const kmAt = (p) => { const [k, f] = seek(p); return mix(km[k - 1], km[k], f); };
  const pOfKm = (x) => { x = Math.max(0, Math.min(totalKm, x)); let lo = 1, hi = pts.length - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (km[mid] < x) lo = mid + 1; else hi = mid; } const f = clamp01((x - km[lo - 1]) / Math.max(1e-9, km[lo] - km[lo - 1])); return mix(sc[lo - 1], sc[lo], f) / totalSc; };

  // ---- stops
  const stops = []; points.forEach((p, i) => { if (!p.name) return; const k = index[i]; stops.push({ ...p, i: stops.length, idx: k, p: sc[k] / totalSc, km: km[k], h: typeof p.h === "number" ? p.h : null }); });
  const hasH = stops.every((s) => s.h !== null);
  const hours = (kmv) => { // hours elapsed at a distance along the line
    if (hasH) { let i = 0; while (i < stops.length - 2 && kmv > stops[i + 1].km) i++; const a = stops[i], b = stops[i + 1]; return mix(a.h, b.h, clamp01((kmv - a.km) / Math.max(1e-9, b.km - a.km))); }
    return kmv / speed; };
  const legs = stops.length - 1;
  const legRange = (i) => [stops[i].p, stops[i + 1].p];

  // ---- drawn lines (screen-space width, casing, glow from the kit)
  const plan = showPlan ? MK.polyline(W, { color: "#ffffff", width: 3, glow: 0, opacity: 0.4, casing: 2.4, order: 38 }) : null;
  const line = MK.polyline(W, { color, width, glow: 2.2, head: false, order: 42 });
  if (plan) plan.set(1);

  // ---- marker: a ring + direction chevron (no emoji), always the same size on screen
  const mk = document.createElement("canvas"); mk.width = mk.height = 128; { const x = mk.getContext("2d");
    x.beginPath(); x.arc(64, 64, 52, 0, 7); x.fillStyle = "#04080e"; x.fill(); x.lineWidth = 8; x.strokeStyle = "#fff"; x.stroke();
    x.beginPath(); x.moveTo(64, 26); x.lineTo(92, 84); x.lineTo(64, 70); x.lineTo(36, 84); x.closePath(); x.fillStyle = color; x.fill(); x.lineWidth = 4; x.strokeStyle = "#fff"; x.lineJoin = "round"; x.stroke(); }
  const tex = new THREE.CanvasTexture(mk); tex.colorSpace = THREE.SRGBColorSpace;
  const marker = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false }));
  const sz = (markerPx / H) * 2 * Math.tan((MK.cam.fov * D2R) / 2); marker.scale.set(sz, sz, 1); marker.renderOrder = 80; marker.frustumCulled = false; marker.visible = false; MK.scene.add(marker);

  // ---- pins + labels (appear when the marker arrives)
  const sides = stops.map((s, i) => (i % 2 === 0 ? -1 : 1));
  const pinOf = [], lblOf = [];
  stops.forEach((s, i) => {
    if (pins) pinOf.push(MK.pin(s.lon, s.lat, { color: i === 0 ? "#ffffff" : i === legs ? "#ff6a4d" : color, icon: String(i + 1), iconColor: "#0b1320" }));
    if (labels) { const wpx = Array.from(s.label || s.name).length * 20 + 40; lblOf.push(MK.label(s.lon, s.lat, s.label || s.name, { cls: "sm", clamp: false, dy: -34, dx: sides[i] * (wpx / 2 + 56), anchor: "center" })); }
  });

  // ---- HUD: stage title + distance / time chip (screen-fixed, inside the safe area)
  const ui = document.querySelector("#mapui");
  const hudEl = document.createElement("div"); hudEl.className = "rk-hud";
  const stageEl = document.createElement("div"); stageEl.className = "rk-stage"; stageEl.style.top = `${hud.stageY}px`;
  const chipEl = document.createElement("div"); chipEl.className = "rk-chip"; chipEl.style.top = `${hud.chipY}px`;
  hudEl.append(stageEl, chipEl); ui.appendChild(hudEl);
  const hm = (hv) => { const mins = Math.round(hv * 60); return [Math.floor(mins / 60), mins % 60]; };
  const chipHTML = (p) => { const k = kmAt(p), hv = hours(k);
    if (approx) { // estimates read as estimates: "ราว 750 กม. | ราว 13 ชม."
      const kk = k >= 100 ? Math.round(k / 10) * 10 : Math.round(k), h2 = Math.round(hv * 2) / 2, tt = h2 < 1 ? `<b>${Math.round(hv * 60 / 5) * 5}</b> ${U.m}` : `<b>${Number.isInteger(h2) ? h2 : h2.toFixed(1)}</b> ${U.h}`;
      return `<span>${U.about} <b>${kk.toLocaleString("en-US")}</b> ${U.km}</span><i></i><span>${U.about} ${tt}</span>`; }
    const [hh, mm] = hm(hv);
    return `<span><b>${Math.round(k).toLocaleString("en-US")}</b> ${U.km}</span><i></i><span><b>${hh}</b> ${U.h} <b>${String(mm).padStart(2, "0")}</b> ${U.m}</span>`; };
  const stageHTML = (i) => opts.stageText ? opts.stageText(i, stops[i], stops[i + 1]) : `<b>${i + 1}/${legs}</b>${stops[i + 1].stage || `${stops[i].name} → ${stops[i + 1].name}`}`;

  // ---- schedule: when the marker leaves / reaches each stop. P(t) = progress 0..1 along the line
  let sched = null;
  const schedule = (list) => {
    if (list.length !== stops.length) throw new Error(`Route.schedule: ${stops.length} stops need ${stops.length} entries (got ${list.length})`);
    sched = list.map((s, i) => { const arrive = s.arrive ?? s.depart ?? 0, depart = s.depart ?? arrive; return { arrive, depart }; });
    for (let i = 1; i < sched.length; i++) if (sched[i].arrive <= sched[i - 1].depart) throw new Error(`Route.schedule: stop ${i + 1} (${stops[i].name}) arrives at ${sched[i].arrive.toFixed(2)} s, not after stop ${i} leaves at ${sched[i - 1].depart.toFixed(2)} s`);
    return R;
  };
  const legOf = (t) => { let i = 0; while (i < legs - 1 && t >= sched[i + 1].depart) i++; return i; };
  const P = (t) => {
    if (!sched) throw new Error("Route: call R.schedule([...]) first");
    if (t <= sched[0].depart) return stops[0].p;
    if (t >= sched[legs].arrive) return stops[legs].p;
    const i = legOf(t), a = sched[i].depart, b = sched[i + 1].arrive;
    if (t >= b) return stops[i + 1].p;
    const f = ramp(t, a, b), e = mix((t - a) / (b - a), f, 0.85);   // mostly smooth-step: pulls out of and into stations
    return mix(stops[i].p, stops[i + 1].p, e);
  };

  // ---- camera
  const mpp = (z) => (2 * Math.PI * RM) / (512 * 2 ** z) / 1000;   // scene units (unit = 1 km) per px at zoom z
  const stateOf = (spec, t, t0 = 0) => {
    let lon = spec.lon, lat = spec.lat;
    if (spec.follow || spec.at != null) {
      const p0 = spec.at != null ? spec.at : P(t), lead = spec.lead ?? 0.012, span = spec.window ?? 0.05, acc = [0, 0];
      for (let k = -2; k <= 2; k++) { const q = pos(clamp01(p0 + lead + (k / 2) * span)); acc[0] += q[0]; acc[1] += q[1]; }
      lon = acc[0] / 5; lat = acc[1] / 5;
    }
    const zoom = (spec.zoom ?? 8) + (spec.zoomRate || 0) * Math.max(0, t - t0 - (spec.dur ?? 1.6)), pitch = spec.pitch ?? 0, bearing = spec.bearing ?? 0, w = MK.W(lon, lat), b = bearing * D2R;
    const up = (spec.follow || spec.at != null) ? (spec.up ?? 240) * mpp(zoom) : (spec.up ?? 0) * mpp(zoom);   // px the target sits ABOVE screen centre (subtitles live below)
    return { x: w.x + Math.sin(b) * -up, z: w.z + Math.cos(b) * up, zoom, pitch, bearing };
  };
  // plan = [[tStart, spec], …]; spec = { lon, lat, zoom, zoomRate (slow push, zoom/s), pitch, bearing } | { follow: true, zoom, lead, up } | { at: p, zoom }; dur = flight seconds (default 1.6)
  const cam = (t, plan) => {
    let i = plan.length - 1; while (i > 0 && t < plan[i][0]) i--;
    const [t0, spec] = plan[i], cur = stateOf(spec, t, t0);
    if (i === 0) return MK.view(cur), cur;
    const prev = stateOf(plan[i - 1][1], t, plan[i - 1][0]), dur = spec.dur ?? 1.6, f = ramp(t, t0, t0 + dur);
    if (f >= 1) return MK.view(cur), cur;
    const dpx = Math.hypot(cur.x - prev.x, cur.z - prev.z) / mpp(Math.min(cur.zoom, prev.zoom)), hop = Math.min(1.6, Math.max(0, Math.log2(Math.max(1, dpx / 650)))) * Math.sin(Math.PI * f);
    const s = { x: mix(prev.x, cur.x, f), z: mix(prev.z, cur.z, f), zoom: mix(prev.zoom, cur.zoom, f) - hop, pitch: mix(prev.pitch, cur.pitch, f), bearing: mix(prev.bearing, cur.bearing, f) };
    MK.view(s); return s;
  };

  // ---- one call per frame (after R.cam so the marker's direction uses this frame's camera)
  const v3 = new THREE.Vector3();
  const frame = (t, o = {}) => {
    const p = P(t), shown = o.alpha ?? 1;
    line.set(ramp(t, sched[0].depart - 0.3, sched[0].depart) > 0 ? p : 0, shown);
    // marker
    const on = t >= sched[0].depart - 0.35 && shown > 0, q = pos(p);
    marker.visible = on;
    if (on) {
      marker.position.copy(MK.W(q[0], q[1])); marker.material.opacity = ramp(t, sched[0].depart - 0.35, sched[0].depart - 0.05) * shown;
      const a = MK.project(MK.W(...pos(clamp01(p - 0.01)))), b = MK.project(MK.W(...pos(clamp01(p + 0.01))));
      const ang = Math.atan2(b.x - a.x, -(b.y - a.y)); marker.material.rotation = -ang;
    }
    // stops
    stops.forEach((s, i) => { const arr = i === 0 ? Math.min(sched[0].arrive, sched[0].depart - 0.4) : sched[i].arrive - 0.15, a = ramp(t, arr, arr + 0.5) * shown;
      if (pins) pinOf[i].set(a, t); if (labels) lblOf[i].set(ramp(t, arr + 0.25, arr + 0.75) * shown); });
    // HUD
    const L = legOf(t), end = L < legs - 1 ? sched[L + 1].depart : sched[legs].arrive + 1.6, a0 = sched[L].depart;
    const sa = ramp(t, a0, a0 + 0.35) * (1 - ramp(t, end - 0.3, end)) * (t >= sched[0].depart ? 1 : 0);
    if (stageEl.dataset.k !== String(L)) { stageEl.dataset.k = String(L); stageEl.innerHTML = stageHTML(L); }
    stageEl.style.opacity = sa; stageEl.style.transform = `translateY(${(1 - sa) * -14}px)`;
    chipEl.innerHTML = chipHTML(p);
    hudEl.style.opacity = ramp(t, sched[0].depart - 0.4, sched[0].depart) * shown; hudEl.style.visibility = hudEl.style.opacity > 0 ? "visible" : "hidden";
    return p;
  };
  const R = { stops, legs, pts, totalKm, km: totalKm, geoKm, line, plan, marker, schedule, P, pos, kmAt, hours, pOfKm, legRange, cam, frame, stateOf, mpp,
    // progress 0..1 inside leg i given a 0..1 fraction (for hand-written scenes)
    legP: (i, f) => mix(stops[i].p, stops[i + 1].p, clamp01(f)),
    get sched() { return sched; } };
  return R;
}
export { ramp as rampT, SAFE };
// genhaha:915fb0ee0889
