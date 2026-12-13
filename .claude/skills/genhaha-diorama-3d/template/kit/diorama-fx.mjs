// Adapted from sloemo01/diorama (MIT) — templates/splash.js + wake.js (droplet burst + foam disc + expanding rings; foam trail + pooled rings,
// unlit so they stay bright after the palette snap). See CREDITS.md.
// diorama-fx.mjs — ours: everything rewritten as CLOSED FORM in time (the source integrates dt and needs reset() on a seek; HyperFrames seeks
// every frame, so here a burst's state is computed from its age), plus a water column, confetti, smoke and sparkle.
//   const fx = FxLayer(scene); fx.splash({ at, t0, power, waterY }); … fx.update(t, ctx)   ctx.posAt(who, t) for wakes
import * as THREE from "three";

const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const basic = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false, ...o });

export function FxLayer(root) {
  const group = new THREE.Group(); root.add(group); const list = [];
  const mk = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.visible = false; m.frustumCulled = false; m.castShadow = false; group.add(m); return m; };
  const ringGeo = new THREE.RingGeometry(0.30, 0.39, 28); ringGeo.rotateX(-Math.PI / 2);
  const discGeo = new THREE.CircleGeometry(0.62, 22); discGeo.rotateX(-Math.PI / 2);

  function splash({ at, t0, power = 1, waterY = 0, seed = 1 }) {
    const n = Math.round(30 + 20 * Math.min(2, power)), drops = [];
    for (let i = 0; i < n; i++) { const r = 0.03 + (i % 5) * 0.008, a = hash(seed * 31 + i) * Math.PI * 2, chunky = i % 5 === 0;
      const sp = (chunky ? 0.35 : 0.6 + hash(seed * 7 + i * 3) * 1.7) * power, up = (chunky ? 1.2 + hash(i + seed) * 0.8 : 2.0 + hash(seed * 13 + i) * 2.4) * Math.sqrt(power);
      drops.push({ m: mk(new THREE.IcosahedronGeometry(r * (0.8 + 0.4 * power), 0), basic(i % 3 ? 0xf2fbf7 : 0xbce9e4, { transparent: false })), v: [Math.cos(a) * sp, up, Math.sin(a) * sp], o: [(hash(i * 5 + seed) - 0.5) * 0.25, (hash(i * 9 + seed) - 0.5) * 0.25] }); }
    const rings = [0, 1, 2, 3].map((i) => ({ m: mk(ringGeo, basic(0xe6f7f2)), d: i * 0.14 }));
    const foam = mk(discGeo, basic(0xe6f7f2));
    const col = mk(new THREE.CylinderGeometry(0.12, 0.34, 1, 10, 1, true), basic(0x9ddddb, { side: THREE.DoubleSide, opacity: 0.7 }));
    list.push({ kind: "splash", update(t) {
      const tau = t - t0, live = tau >= 0 && tau < 2.4;
      drops.forEach((d) => { if (!live) return (d.m.visible = false); const y = waterY + 0.05 + d.v[1] * tau - 4.9 * tau * tau; d.m.visible = y > waterY - 0.03;
        d.m.position.set(at[0] + d.o[0] + d.v[0] * tau, y, at[1] + d.o[1] + d.v[2] * tau); d.m.rotation.set(tau * 5, tau * 3, 0); });
      rings.forEach((r) => { const k = (tau - r.d) / 1.5; r.m.visible = live && k >= 0 && k < 1; if (!r.m.visible) return; r.m.position.set(at[0], waterY + 0.01 + r.d * 0.01, at[1]); r.m.scale.setScalar((0.3 + k * 3.2) * Math.sqrt(power)); r.m.material.opacity = 0.8 * (1 - k) * (1 - k); });
      const kf = tau / 0.9; foam.visible = live && kf < 1; if (foam.visible) { foam.position.set(at[0], waterY + 0.012, at[1]); foam.scale.setScalar((0.4 + kf * 1.4) * Math.sqrt(power)); foam.material.opacity = 0.75 * (1 - kf) * (1 - kf); }
      const kc = tau / 0.7; col.visible = live && kc < 1; if (col.visible) { const h = Math.max(0.01, 1.2 * Math.min(power, 1.6) * Math.sin(Math.PI * kc)); col.scale.set(Math.min(1.4, Math.sqrt(power)) * (1 + kc), h, Math.min(1.4, Math.sqrt(power)) * (1 + kc)); col.position.set(at[0], waterY + h / 2, at[1]); col.material.opacity = 0.7 * (1 - kc * 0.7); }
    } });
  }
  function ripples({ at, t0, n = 3, waterY = 0 }) {
    const rings = Array.from({ length: n }, (_, i) => ({ m: mk(ringGeo, basic(0xe6f7f2)), d: i * 0.45 }));
    list.push({ kind: "ripples", update(t) { rings.forEach((r) => { const k = (t - t0 - r.d) / 1.8; r.m.visible = k >= 0 && k < 1; if (!r.m.visible) return; r.m.position.set(at[0], waterY + 0.012, at[1]); r.m.scale.setScalar(0.4 + k * 2.2); r.m.material.opacity = 0.6 * (1 - k); }); } });
  }
  // wake: a foam streak behind the actor + rings dropped every 0.42 s at its past positions (positions come from ctx.posAt(who, time))
  const wakeTex = (() => { const c = document.createElement("canvas"); c.width = 128; c.height = 64; const x = c.getContext("2d");
    const head = x.createRadialGradient(108, 32, 2, 108, 32, 26); head.addColorStop(0, "rgba(244,253,249,0.95)"); head.addColorStop(1, "rgba(244,253,249,0)"); x.fillStyle = head; x.fillRect(70, 0, 58, 64);
    for (const s of [-1, 1]) { const gr = x.createLinearGradient(110, 32, 4, 32 + s * 20); gr.addColorStop(0, "rgba(238,252,247,0.7)"); gr.addColorStop(1, "rgba(238,252,247,0)"); x.strokeStyle = gr; x.lineWidth = 6; x.beginPath(); x.moveTo(108, 32); x.quadraticCurveTo(60, 32 + s * 11, 4, 32 + s * 21); x.stroke(); }
    return new THREE.CanvasTexture(c); })();
  function wake({ who, from = 0, to = 1e9, waterY = 0 }) {
    const geo = new THREE.PlaneGeometry(2.4, 1.2); geo.rotateX(-Math.PI / 2);
    const trail = mk(geo, basic(0xffffff, { map: wakeTex, opacity: 0.85 }));
    const rings = Array.from({ length: 4 }, () => mk(ringGeo, basic(0xe9f9f3)));
    list.push({ kind: "wake", update(t, ctx) {
      const live = t >= from && t <= to + 1.5, p = live && ctx.posAt(who, Math.min(t, to)), q = live && ctx.posAt(who, Math.min(t, to) - 0.12);
      trail.visible = !!p && t <= to; if (trail.visible) { const yaw = Math.atan2(p[0] - q[0], p[2] - q[2]); trail.position.set(p[0] - Math.sin(yaw) * 0.95, waterY + 0.01, p[2] - Math.cos(yaw) * 0.95); trail.rotation.y = yaw - Math.PI / 2; trail.material.opacity = 0.75 + 0.1 * Math.sin(t * 3.1); }
      rings.forEach((r, k) => { const ts = from + (Math.floor((t - from) / 0.42) - k) * 0.42, age = t - ts; r.visible = live && ts >= from && ts <= to && age < 1.6; if (!r.visible) return;
        const s = ctx.posAt(who, ts); r.position.set(s[0], waterY + 0.011, s[2]); r.scale.setScalar(0.35 + (age / 1.6) * 1.2); r.material.opacity = 0.55 * (1 - age / 1.6) ** 2; });
    } });
  }
  function confetti({ t0, at = [0, 0], n = 90, area = 7 }) {
    const cols = [0xff5b4a, 0xffcf3a, 0x3a8ef0, 0x3fc0a8, 0xff8fb8, 0xffffff], geo = new THREE.PlaneGeometry(0.1, 0.16);
    const bits = Array.from({ length: n }, (_, i) => ({ m: mk(geo, basic(cols[i % cols.length], { side: THREE.DoubleSide, transparent: false })), x: at[0] + (hash(i * 3.1) - 0.5) * area, z: at[1] + (hash(i * 7.7) - 0.5) * area, h: 5 + hash(i) * 3, v: 0.9 + hash(i * 2.3) * 0.7, p: hash(i * 9.1) * 6 }));
    list.push({ kind: "confetti", update(t) { const tau = t - t0; bits.forEach((b) => { const y = b.h - b.v * tau; b.m.visible = tau >= 0 && y > 0.02; if (!b.m.visible) return;
      b.m.position.set(b.x + Math.sin(tau * 2 + b.p) * 0.25, y, b.z + Math.cos(tau * 1.7 + b.p) * 0.2); b.m.rotation.set(tau * 5 + b.p, tau * 3 + b.p, 0); }); } });
  }
  function smoke({ at, from = 0, to = 1e9 }) {
    const puffs = Array.from({ length: 8 }, () => mk(new THREE.SphereGeometry(0.16, 6, 5), basic(0xd9d1c3, { opacity: 0.8 })));
    list.push({ kind: "smoke", update(t) { puffs.forEach((s, i) => { const age = (t * 0.6 + i / puffs.length) % 1; s.visible = t >= from && t <= to; if (!s.visible) return;
      s.position.set(at[0] + Math.sin(i * 2.3) * 0.25 * age - 0.4 * age, at[1] + 0.15 + age * 2.0, at[2] + Math.cos(i * 1.7) * 0.25 * age); s.scale.setScalar(0.5 + age * 1.6); s.material.opacity = 0.8 * (1 - age); }); } });
  }
  function sparkle({ at, t0, n = 6, color = 0xfff7c0 }) {
    const geo = new THREE.BoxGeometry(0.05, 0.36, 0.05);
    const stars = Array.from({ length: n }, (_, i) => { const s = new THREE.Group(); s.add(new THREE.Mesh(geo, basic(color, { transparent: false }))); const h = new THREE.Mesh(geo, basic(color, { transparent: false })); h.rotation.z = Math.PI / 2; s.add(h); s.visible = false; group.add(s); return { s, a: (i / n) * Math.PI * 2, d: hash(i + 3) * 0.5 }; });
    list.push({ kind: "sparkle", update(t) { stars.forEach((st) => { const k = (t - t0 - st.d) / 0.9; st.s.visible = k >= 0 && k < 1; if (!st.s.visible) return;
      st.s.position.set(at[0] + Math.cos(st.a) * (0.35 + 0.3 * k), at[1] + Math.sin(st.a) * (0.35 + 0.3 * k), at[2]); st.s.scale.setScalar(Math.sin(Math.PI * k) * 0.9); st.s.rotation.z = k * 2; }); } });
  }
  return { group, splash, ripples, wake, confetti, smoke, sparkle, update: (t, ctx) => list.forEach((f) => f.update(t, ctx)) };
}
// genhaha:75737766697d
