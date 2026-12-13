// diorama-kit.mjs — the diorama-3d player (ours): reads window.DIO_SCENE (plain data, scene.js) and drives a three-kit v2 renderer +
// the diorama post pass on the HyperFrames timeline. Every frame is a pure function of t: actors, cameras and FX are closed-form in time.
// Credit for adapted pieces (post pass, rig proportions, stage/camera/FX ideas): sloemo01/diorama (MIT) — see CREDITS.md and README.md.
//
//   import { Diorama } from "./diorama-kit.mjs"; await Diorama.build(tl, window.DIO_SCENE, window.M);   (M = Motion(tl) from motion.js)
import { Three3D, THREE } from "./three-kit.mjs";
import { DioramaPost } from "./diorama-post.mjs";
import { Cast, GAITS, GAIT_TILT, evalPose, blendPose, ease, lerp } from "./diorama-cast.mjs";
import * as DATA from "./diorama-data.mjs";
import { expandPalette } from "./diorama-palettes.mjs";
import { buildSlab, slabClip, placeProps, applyMood, applyCamera } from "./diorama-stage.mjs";
import { shotCam } from "./diorama-camera.mjs";
import { FxLayer } from "./diorama-fx.mjs";
import { toonify } from "./diorama-toon.mjs";
import { buildProp } from "./diorama-props.mjs";

const D2R = Math.PI / 180;
const SPEED = { walk: 1.1, run: 3.2, shamble: 0.5, carry: 0.9, old: 0.6, waddle: 0.8, swim: 0.9 };
const STRIDE = { walk: 1.2, run: 1.9, shamble: 0.9, carry: 1.1, old: 0.8, waddle: 0.7, swim: 1.6 };
const GROUND = 0;

export const Diorama = {
  async build(tl, SC, M) {
    if (!SC || !Array.isArray(SC.shots)) throw new Error("window.DIO_SCENE missing or has no shots (scene.js)");
    const QA = window.DIO_QA || null;
    const POSES = { ...DATA.POSES, ...(SC.poses || {}) };
    const look = SC.look || "pixel", [rw, rh] = DATA.QUALITY[SC.quality || "normal"] || DATA.QUALITY.normal;
    const T = Three3D("#gl", { w: 1080, h: 1920, pixelate: 1080 / rw, fov: 20, shadows: true, bloom: null, exposure: 1 });
    if (look === "toon") { const c = document.querySelector("#gl"); c.style.imageRendering = "auto"; }
    T.R.localClippingEnabled = true; T.R.setClearColor(0x000000, 0);
    T.key.shadow.mapSize.set(2048, 2048); Object.assign(T.key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 70 }); T.key.shadow.camera.updateProjectionMatrix();
    T.key.shadow.radius = 2; T.key.shadow.bias = -0.0008; T.key.shadow.normalBias = 0.05;   // less acne on the grazing slab sides
    const pal = (name) => expandPalette((DATA.PALETTES[name] || DATA.PALETTES.day).ramps);
    const post = DioramaPost(T.R, rw, rh, { palette: pal(SC.palette || DATA.SETS[SC.set || "pool"].palette) });
    if (look === "toon") post.set({ snap: false, dither: 0, ink: 0.85 });

    // ---------- shots ← sections (written by the sync step, retimed by the voice step) ----------
    const secs = [...document.querySelectorAll("section[data-shot]")].map((s) => ({ id: s.dataset.shot, start: +s.dataset.start, dur: +s.dataset.duration }));
    const shots = SC.shots.map((s, i) => { const sec = secs.find((x) => x.id === s.id) || { start: i * 4, dur: 4 }; return { ...s, start: sec.start, i }; });
    shots.forEach((s, i) => { s.end = i + 1 < shots.length ? shots[i + 1].start : M.TOTAL; s.D = s.end - s.start; });
    const tsec = (spec, sh, dflt = 0) => { if (spec == null) return dflt; if (typeof spec === "number") return spec;
      const m = String(spec).match(/^@([^:+\-]+)(?::([^+\-]+))?([+-]\d*\.?\d+)?$/); if (!m) return dflt;
      return (m[2] ? M.atW(m[1], m[2]) : M.at(m[1])) + (m[3] ? +m[3] : 0) - sh.start; };

    // ---------- sets (one group per set used) + per-shot extra props ----------
    const used = [...new Set([SC.set || "pool", ...SC.shots.map((s) => s.set).filter(Boolean)])];
    const SETS = {};
    for (const name of used) {
      const def = DATA.SETS[name]; const g = new THREE.Group(); g.visible = false; T.scene.add(g);
      g.add(buildSlab(T, def.slab));
      const placed = placeProps(T, def.props, DATA.PROPS, { hole: def.slab.hole, waterY: def.waterY || 0 }); g.add(placed.group);
      SETS[name] = { def, g, ...placed, clip: slabClip(def.slab), fx: FxLayer(g) };
    }
    shots.forEach((s) => { const set = SETS[s.set || SC.set || "pool"]; s.setRef = set;
      if (s.props?.length) { const pp = placeProps(T, s.props.map((p) => (typeof p === "string" ? { kind: p } : p)), DATA.PROPS, { hole: set.def.slab.hole, waterY: set.def.waterY || 0 }); pp.group.visible = false; set.g.add(pp.group); s.extra = pp; }
      s.hideSet = new Set(s.hide || []); });

    // ---------- cast ----------
    const C = Cast({});
    const castScale = (set) => set.def.castScale || 1;
    const people = {};
    for (const [name, spec] of Object.entries(SC.cast || {})) { const p = C.person(spec); p.root.visible = false; T.scene.add(p.root); people[name] = p; }
    const handProps = new Map();   // "who|r|kind" → group
    const handProp = (who, side, kind) => { const k = `${who}|${side}|${kind}`; if (!handProps.has(k)) { const b = buildProp(T, kind, {}); b.g.visible = false; T.scene.add(b.g); handProps.set(k, b); } return handProps.get(k); };

    // ---------- actor evaluation: pure function of shot time u ----------
    const inHole = (set, x, z) => { const h = set.def.slab.hole; return h && Math.abs(x - h.x) < h.w / 2 - 0.05 && Math.abs(z - h.z) < h.d / 2 - 0.05; };
    const groundY = (set, x, z) => (inHole(set, x, z) ? (set.def.waterY || 0) - 1.12 : GROUND);
    const v3 = (a, set) => (a.length === 3 ? a.slice() : [a[0], groundY(set, a[0], a[1]), a[1]]);
    const poseAt = (spec, u, sh, k, inWater) => {
      const one = (name, t) => (GAITS[name] ? GAITS[name](t * 0.8, k) : evalPose(POSES[name] || POSES.stand, t, k));
      if (spec == null) return one(inWater ? "tread" : "stand", u);
      if (typeof spec === "string") return one(spec, u);
      const keys = spec.map(([t, n]) => [tsec(t, sh), n]); let i = keys.length - 1; while (i > 0 && u < keys[i][0]) i--;
      const cur = one(keys[i][1], u); if (i === 0 || u - keys[i][0] > 0.2) return cur;
      return blendPose(one(keys[i - 1][1], u), cur, ease((u - keys[i][0]) / 0.2));
    };
    function evalActor(a, sh, u) {
      const set = sh.setRef, k = a.k ?? (Object.keys(people).indexOf(a.who) * 0.37) % 1;
      const pts = a.path ? [a.at || a.path[0], ...(a.at ? a.path : a.path.slice(1))].map((p) => v3(p, set)) : [v3(a.at || [0, 0], set)];
      const gait = a.gait || "walk", speed = a.speed || SPEED[gait] || 1.1, start = tsec(a.start, sh, 0);
      const segs = []; let L = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]); segs.push([pts[i - 1], pts[i], L, l]); L += l; }
      const posAlong = (d) => { if (!segs.length) return { p: pts[0], yaw: null }; for (const [p0, p1, s0, l] of segs) if (d <= s0 + l || p1 === segs[segs.length - 1][1]) { const f = l ? Math.min(1, Math.max(0, (d - s0) / l)) : 1; return { p: p0.map((v, i) => lerp(v, p1[i], f)), yaw: Math.atan2(p1[0] - p0[0], p1[2] - p0[2]) }; } };
      const J = a.jump, jAt = J ? tsec(J.at, sh, 1) : Infinity, jDur = J?.dur ?? 0.9;
      const d = Math.max(0, Math.min(L, (Math.min(u, jAt) - start) * speed)), moving = segs.length && u >= start && d < L && u < jAt;
      let { p, yaw } = posAlong(d); p = p.slice();
      const baseYaw = a.yaw != null ? a.yaw * D2R : yaw ?? 0;
      let out = { x: p[0], y: p[1], z: p[2], yaw: moving ? yaw : baseYaw, tilt: a.tilt || null, visible: true };
      const water = inHole(set, p[0], p[2]);
      if (moving) { out.pose = GAITS[gait](d / (STRIDE[gait] || 1.2) + k, k); if (GAIT_TILT[gait]) { out.tilt = GAIT_TILT[gait]; out.y = set.def.waterY || 0; } }
      else out.pose = poseAt(a.pose, u, sh, k, water);
      if (J && u >= jAt) {
        const to = v3(J.to, set), f = Math.min(1, (u - jAt) / jDur), h = J.height ?? 1.6, wet = inHole(set, to[0], to[2]);
        const landY = wet ? (set.def.waterY || 0) - 0.3 : to[1];
        if (f < 1) { out.x = lerp(p[0], to[0], f); out.z = lerp(p[2], to[2], f); out.y = lerp(p[1], landY, f) + 4 * h * f * (1 - f);
          out.yaw = Math.atan2(to[0] - p[0], to[2] - p[2]); out.pose = evalPose(POSES[J.pose || "tuck"] || POSES.tuck, u, k);
          if (J.spin) out.tilt = [J.spin * Math.PI * 2 * ease(f), 0, 0]; }
        else { const since = u - jAt - jDur; out.x = to[0]; out.z = to[2]; out.yaw = Math.atan2(to[0] - p[0], to[2] - p[2]);
          if (wet) { const pop = ease((since - 0.45) / 0.5); out.y = lerp((set.def.waterY || 0) - 2.2, groundY(set, to[0], to[2]), pop); out.visible = since > 0.45; out.pose = poseAt(a.pose || "tread", u, sh, k, true); out.tilt = null; }
          else { out.y = to[1]; out.pose = poseAt(a.pose, u, sh, k, false); } }
      }
      if (a.face === "camera" && !moving) out.yaw = (sh.camAz ?? 30) * D2R;
      else if (typeof a.face === "number" && !moving) out.yaw = a.face * D2R;
      if (a.show) { const [s0, s1] = a.show.map((x) => tsec(x, sh, 0)); out.visible = out.visible && u >= s0 && u <= (s1 ?? 1e9); }
      return out;
    }
    const posAt = (sh, who, u) => { const a = (sh.actors || []).find((x) => x.who === who); if (!a) return null; const r = evalActor(a, sh, u); return [r.x, r.y, r.z]; };

    // ---------- FX per shot (built once; absolute times) + auto splash for jumps that land in water ----------
    shots.forEach((sh) => { const set = sh.setRef, wy = set.def.waterY || 0;
      for (const f of sh.fx || []) { const t0 = sh.start + tsec(f.t ?? f.from, sh, 0), to = f.to != null ? sh.start + tsec(f.to, sh, 0) : sh.end;
        if (f.kind === "splash") set.fx.splash({ at: f.at, t0, power: f.power ?? 1, waterY: wy, seed: sh.i * 17 + 3 });
        if (f.kind === "ripples") set.fx.ripples({ at: f.at, t0, n: f.n ?? 3, waterY: wy });
        if (f.kind === "wake") set.fx.wake({ who: `${sh.i}:${f.who}`, from: t0, to, waterY: wy });
        if (f.kind === "confetti") set.fx.confetti({ t0, at: f.at || [0, 0], n: f.n ?? 90 });
        if (f.kind === "smoke") set.fx.smoke({ at: f.at.length === 2 ? [f.at[0], 0.3, f.at[1]] : f.at, from: t0, to });
        if (f.kind === "sparkle") set.fx.sparkle({ at: f.at.length === 2 ? [f.at[0], 1.6, f.at[1]] : f.at, t0, n: f.n ?? 6, color: f.color ? new THREE.Color(f.color).getHex() : 0xfff7c0 }); }
      for (const a of sh.actors || []) if (a.jump && a.jump.splash !== false) { const to = a.jump.to; if (inHole(set, to[0], to[to.length - 1]))
        set.fx.splash({ at: [to[0], to[to.length - 1]], t0: sh.start + tsec(a.jump.at, sh, 1) + (a.jump.dur ?? 0.9), power: a.jump.splash ?? 1.2, waterY: wy, seed: sh.i * 31 + 7 }); } });
    const fxCtx = { posAt: (who, t) => { const [i, name] = who.split(":"); const sh = shots[+i]; return posAt(sh, name, t - sh.start) || [0, 0, 0]; } };

    if (look === "toon" || look === "pixel-toon") toonify(T.scene);

    // ---------- per-frame ----------
    const stamp = document.querySelector("#stamp"), stampT = stamp && stamp.querySelector(".t"), dipEl = document.querySelector("#dip");
    const warned = new Set(), tip = new THREE.Vector3(), q = new THREE.Quaternion(), qx = new THREE.Quaternion(), vv = new THREE.Vector3();
    const camCtx = (sh) => ({ presets: DATA.CAM_PRESETS, slab: sh.setRef.def.slab, centre: [0, 0.6, 0], follow: (who, u) => posAt(sh, who, u) });
    const report = (window.__dioGuard = []);
    const update = (t) => {
      let i = shots.length - 1; while (i > 0 && t < shots[i].start) i--;
      const sh = shots[i], u = t - sh.start, set = sh.setRef;
      for (const s of Object.values(SETS)) s.g.visible = s === set;
      shots.forEach((s) => { if (s.extra) s.extra.group.visible = s === sh; });
      T.R.clippingPlanes = set.clip;
      const mood = DATA.MOODS[sh.mood || SC.mood || set.def.mood] || DATA.MOODS.day;
      post.set({ palette: pal(sh.palette || SC.palette || set.def.palette) });
      // props: hide list + animation (+ diving-board flex from jumps that start near a board tip)
      let flex = 0;
      for (const a of sh.actors || []) if (a.jump) { const jt = tsec(a.jump.at, sh, 1), x = u - jt; if (x > -0.45 && x < 0.6) flex = Math.max(flex, x < 0 ? ease((x + 0.45) / 0.45) : Math.max(0, Math.cos(x * 18) * Math.exp(-x * 5))); }
      const env = { lamps: mood.lamps, flex, u };
      const items = [...set.items, ...(sh.extra ? sh.extra.items : [])];
      for (const it of items) { it.g.visible = !sh.hideSet.has(it.id) && !sh.hideSet.has(it.kind); if (it.g.visible && it.anim) it.anim(t, env); }
      // actors
      Object.values(people).forEach((p) => { p.root.visible = false; }); handProps.forEach((b) => { b.g.visible = false; });
      sh.camAz = (typeof sh.cam === "object" && sh.cam?.az) ?? DATA.CAM_PRESETS[(typeof sh.cam === "string" ? sh.cam : sh.cam?.preset) || "hero"]?.az ?? 30;
      for (const a of sh.actors || []) { const p = people[a.who]; if (!p) continue; const r = evalActor(a, sh, u);
        p.root.visible = r.visible; if (!r.visible) continue;
        p.place(r.x, r.y, r.z, r.yaw, r.tilt); p.root.scale.setScalar((p.spec.scale || 1) * castScale(set)); p.pose(r.pose);
        p.shadow.visible = !r.tilt && Math.abs(r.y - groundY(set, r.x, r.z)) < 0.05 && !inHole(set, r.x, r.z);
        for (const [side, kind] of Object.entries(a.hold || {})) { const S = side === "l" ? "L" : "R", b = handProp(a.who, S, kind);
          p.root.updateMatrixWorld(true); p.J["hand" + S].getWorldPosition(vv); p.J["wrist" + S].getWorldQuaternion(q); qx.setFromAxisAngle(tip.set(1, 0, 0), Math.PI);
          b.g.quaternion.copy(q).multiply(qx); b.g.position.copy(vv); b.g.scale.setScalar(castScale(set)); b.g.visible = true; } }
      set.fx.update(t, fxCtx);
      // camera (QA focus overrides) + guard
      let cs = sh.cam;
      if (QA && QA.focus && (sh.actors || []).some((a) => a.who === QA.focus)) cs = { preset: "close", follow: QA.focus, move: "track", az: QA.az ?? 25, dist: QA.dist ?? 7 };
      const c = shotCam(cs || "hero", u, sh.D, camCtx(sh));
      const boxes = items.filter((it) => it.g.visible && it.box).map((it) => it.box);
      const g = applyCamera(T, c, boxes, t);
      if ((g.moved || g.block) && !warned.has(sh.id)) { warned.add(sh.id); const msg = g.moved ? `camera was inside "${g.moved}" → ${g.how}` : `"${g.block}" blocks the near half of the view`; report.push({ shot: sh.id, msg }); console.warn(`[diorama guard] shot ${sh.id}: ${msg}`); }
      applyMood(T, post, mood, sh.glow ? (() => { const gp = new THREE.Vector3(...(sh.glow.at || [0, 2, 0])).project(T.cam); return { glow: [gp.x * 0.5 + 0.5, gp.y * 0.5 + 0.5, sh.glow.r ?? 0.1, (sh.glow.k ?? 0.5) * (0.85 + 0.15 * Math.sin(t * 9))], glowC: sh.glow.color }; })() : {});
      if (stamp) { const s = sh.stamp ?? SC.stamp ?? ""; stamp.style.display = s ? "" : "none"; if (stampT) stampT.textContent = s; }
      if (dipEl) dipEl.style.opacity = i === 0 || sh.dip === false ? 0 : Math.max(0, 0.55 - u * 4.5);
    };
    Three3D.clock(tl, M.TOTAL, update, { render: () => post.render(T.scene, T.cam) });
    window.__dio = { T, post, shots, people, update, evalActor, SETS };
    return window.__dio;
  },
};
// genhaha:75737766697d
