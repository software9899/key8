// Adapted from sloemo01/diorama (MIT) — RIG proportions, lathe torso/pelvis profiles, joint fillers and pose sign conventions follow
// templates/peopleModel.js + poses.js. See CREDITS.md.
// diorama-cast.mjs — toy-scale people with real joints for diorama-3d. Rewritten for three r169 without the source's geometry helpers.
// Ours: outfits (swim trunks, swimsuit, vest, apron, helmet, goggles, belly), zombie variant, root tilt (swim / float / lie), the data-pose
// evaluator (poses live in diorama-data.mjs as plain data) and closed-form gaits (walk, run, shamble, carry, old, swim, waddle).
//
// Figure faces +Z, its left side is +X. Signs: +hip X / +shoulder X swing the limb BACKWARD, - forward; +knee X bends the heel back;
// -elbow X folds the forearm forward/up; +Z on a left limb lifts it outward (mirrored for right).
import * as THREE from "three";

export const RIG = { hipY: 0.86, hipX: 0.10, thigh: 0.42, shin: 0.40, shoulderY: 0.415, shoulderX: 0.182, upperArm: 0.30, foreArm: 0.27, headY: 0.584 };
const TORSO = [[0.135, -0.02], [0.165, 0.09], [0.19, 0.22], [0.198, 0.33], [0.196, 0.4], [0.168, 0.47], [0.09, 0.53], [0.062, 0.56]];
const PELVIS = [[0.105, -0.24], [0.15, -0.17], [0.176, -0.07], [0.18, 0.04], [0.168, 0.12]];
const TAU = Math.PI * 2;
export const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
export const lerp = (a, b, f) => a + (b - a) * f;
export const JOINTS = ["pelvis", "torso", "head", "shoulderL", "shoulderR", "elbowL", "elbowR", "wristL", "wristR", "hipL", "hipR", "kneeL", "kneeR", "ankleL", "ankleR"];

export function Cast({ clip = [], shadowOpacity = 0.75 } = {}) {
  const mats = new Map();
  const M = (c, o = {}) => { const k = c + JSON.stringify(o); if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0, clippingPlanes: clip, ...o })); return mats.get(k); };
  const shadowTex = (() => { const cv = document.createElement("canvas"); cv.width = cv.height = 64; const x = cv.getContext("2d"); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, `rgba(0,0,0,${shadowOpacity})`); g.addColorStop(0.6, `rgba(0,0,0,${shadowOpacity * 0.45})`); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); })();
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, clippingPlanes: clip });
  const part = (parent, geo, mat, x, y, z, rot, scale) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (rot) m.rotation.set(...rot); if (scale) m.scale.set(...scale); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
  const cap = (parent, r, len, mat, x, y, z, rot) => part(parent, new THREE.CapsuleGeometry(r, Math.max(0.01, len), 4, 10), mat, x, y, z, rot);
  const sph = (parent, r, mat, x, y, z, scale) => part(parent, new THREE.SphereGeometry(r, 14, 10), mat, x, y, z, null, scale);
  const box = (parent, w, h, d, mat, x, y, z, rot) => part(parent, new THREE.BoxGeometry(w, h, d), mat, x, y, z, rot);
  const lathe = (parent, prof, flat, mat, y, sx = 1) => { const g = new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(r, h)), 16); g.scale(sx, 1, flat); return part(parent, g, mat, 0, y, 0); };

  // spec (all plain data): skin, shirt, pants, shoes, hair, hairStyle short|cap|bun|messy|long|ponytail|none, hat, outfit casual|swim|swimsuit|zombie,
  // sleeves long|short, vest, apron, helmet, goggles, belly (0..1), scale, torn
  function person(spec = {}) {
    const S = { skin: "#e0b08a", shirt: "#f08a2c", pants: "#26305a", shoes: "#282624", hair: "#282624", hairStyle: "short", sleeves: "long", outfit: "casual", belly: 0, ...spec };
    const zombie = S.outfit === "zombie" || S.zombie;
    const swim = S.outfit === "swim", suit = S.outfit === "swimsuit";
    const skin = M(S.skin), shirt = M(swim ? S.skin : S.shirt), pants = M(S.pants), shoes = M(swim || suit ? S.skin : S.shoes), hair = M(S.hair);
    const legLow = swim || suit ? skin : pants, armMat = swim || suit || S.sleeves === "short" ? skin : shirt;
    const root = new THREE.Group(), body = new THREE.Group(), J = {};
    root.add(body);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), shadowMat); shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.012; shadow.renderOrder = 1; root.add(shadow);
    const pelvis = new THREE.Group(); pelvis.position.y = RIG.hipY; body.add(pelvis); J.pelvis = pelvis;
    lathe(pelvis, PELVIS, 0.86, suit ? M(S.shirt) : pants, 0, 1 + S.belly * 0.15);
    const torso = new THREE.Group(); torso.position.y = 0.02; pelvis.add(torso); J.torso = torso;
    lathe(torso, TORSO, 0.72 + S.belly * 0.3, suit ? M(S.shirt) : shirt, 0, 1 + S.belly * 0.25);
    if (suit) box(torso, 0.3, 0.06, 0.02, skin, 0, 0.47, 0.11);
    if (S.torn) { box(torso, 0.12, 0.08, 0.02, skin, 0.06, 0.12, 0.142, [0, 0, 0.4]); box(torso, 0.07, 0.1, 0.02, skin, -0.1, 0.3, 0.14, [0, 0, -0.3]); }
    if (S.vest) { const v = M(S.vest); box(torso, 0.3, 0.3, 0.02, v, 0, 0.27, 0.142); box(torso, 0.3, 0.3, 0.02, v, 0, 0.27, -0.142); }
    if (S.apron) box(torso, 0.3, 0.42, 0.02, M(S.apron), 0, 0.08, 0.15 + S.belly * 0.05);
    cap(torso, 0.055, 0.07, skin, 0, 0.545, 0);
    const head = new THREE.Group(); head.position.y = RIG.headY; torso.add(head); J.head = head;
    sph(head, 0.118, skin, 0, 0.105, 0.004, [1, 1.1, 0.96]);
    const eyeC = zombie ? M("#fbd98f", { emissive: "#fff7e0", emissiveIntensity: 2.2 }) : M("#16130f");
    for (const s of [-1, 1]) { box(head, 0.032, zombie ? 0.03 : 0.036, 0.02, eyeC, s * 0.045, 0.125, 0.11); box(head, 0.045, 0.012, 0.02, M(zombie ? "#2e3d1f" : S.hair), s * 0.046, 0.165, 0.108, [0, 0, s * (zombie ? 0.35 : -0.1)]); }
    box(head, 0.026, 0.04, 0.03, skin, 0, 0.09, 0.122);
    if (zombie) box(head, 0.07, 0.035, 0.02, M("#3c1a16"), 0, 0.045, 0.105); else box(head, 0.05, 0.012, 0.02, M("#7a3a2a"), 0, 0.045, 0.11);
    for (const s of [-1, 1]) sph(head, 0.028, skin, s * 0.118, 0.105, 0, [0.6, 1, 1]);
    const dome = (r, mat, y, z, rx, cut = 0.52) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10, 0, TAU, 0, Math.PI * cut), mat); m.position.set(0, y, z); m.rotation.x = rx; m.castShadow = true; head.add(m); return m; };
    const hs = S.hairStyle;
    if (["short", "bun", "long", "ponytail"].includes(hs)) dome(0.126, hair, 0.112, -0.008, -0.25);
    if (hs === "bun") sph(head, 0.06, hair, 0, 0.21, -0.09);
    if (hs === "long") box(head, 0.24, 0.26, 0.06, hair, 0, 0.0, -0.09);
    if (hs === "ponytail") { sph(head, 0.045, hair, 0, 0.15, -0.13); cap(head, 0.035, 0.12, hair, 0, 0.05, -0.15, [0.3, 0, 0]); }
    if (hs === "messy") for (let i = 0; i < 5; i++) sph(head, 0.05, hair, Math.sin(i * 2.1) * 0.07, 0.2 + (i % 2) * 0.02, -0.04 + Math.cos(i * 1.7) * 0.05);
    if (hs === "cap") { dome(0.128, M(S.hat || "#d9482b"), 0.115, 0, 0, 0.5); box(head, 0.2, 0.018, 0.12, M(S.hat || "#d9482b"), 0, 0.125, 0.15); }
    if (S.helmet) dome(0.14, M(S.helmet), 0.13, -0.03, -0.35, 0.38);
    if (S.goggles) { for (const s of [-1, 1]) box(head, 0.06, 0.045, 0.03, M(S.goggles, { emissive: S.goggles, emissiveIntensity: 0.4 }), s * 0.048, 0.128, 0.115); box(head, 0.25, 0.02, 0.22, M("#16130f"), 0, 0.13, 0.0); }
    for (const side of ["L", "R"]) { const s = side === "L" ? 1 : -1;
      const sh = new THREE.Group(); sh.position.set(s * (RIG.shoulderX + S.belly * 0.03), RIG.shoulderY, 0); torso.add(sh); J["shoulder" + side] = sh;
      sph(sh, 0.062, swim ? skin : suit ? skin : shirt, 0, 0, 0);
      cap(sh, 0.052, RIG.upperArm - 0.08, armMat, 0, -RIG.upperArm / 2, 0);
      const el = new THREE.Group(); el.position.y = -RIG.upperArm; sh.add(el); J["elbow" + side] = el;
      sph(el, 0.048, armMat, 0, 0, 0);
      cap(el, 0.044, RIG.foreArm - 0.08, armMat === shirt && S.sleeves !== "long" ? skin : armMat, 0, -RIG.foreArm / 2, 0);
      const wr = new THREE.Group(); wr.position.y = -RIG.foreArm; el.add(wr); J["wrist" + side] = wr;
      J["hand" + side] = sph(wr, 0.05, skin, 0, -0.04, 0, [0.85, 1.1, 0.8]); }
    for (const side of ["L", "R"]) { const s = side === "L" ? 1 : -1;
      const hp = new THREE.Group(); hp.position.set(s * RIG.hipX, -0.04, 0); pelvis.add(hp); J["hip" + side] = hp;
      sph(hp, 0.075, suit ? M(S.shirt) : pants, 0, 0, 0);
      cap(hp, 0.07, RIG.thigh - 0.1, swim ? pants : suit ? skin : pants, 0, -RIG.thigh / 2, 0);
      if (swim) cap(hp, 0.066, RIG.thigh - 0.24, skin, 0, -RIG.thigh * 0.78, 0);
      const kn = new THREE.Group(); kn.position.y = -RIG.thigh; hp.add(kn); J["knee" + side] = kn;
      sph(kn, 0.064, legLow, 0, 0, 0);
      cap(kn, 0.058, RIG.shin - 0.1, legLow, 0, -RIG.shin / 2, 0);
      const an = new THREE.Group(); an.position.y = -RIG.shin; kn.add(an); J["ankle" + side] = an;
      box(an, 0.1, 0.07, 0.22, shoes, 0, -0.03, 0.045); }
    root.scale.setScalar(S.scale || 1);
    const P = { root, body, J, spec: S, shadow };
    // place: x, y, z, yaw (radians); tilt: [pitch, roll] of the whole body around the hips (swim / float / lie)
    P.place = (x, y, z, yaw = 0, tilt = null) => { root.position.set(x, y, z); root.rotation.set(0, yaw, 0);
      const th = tilt ? tilt[0] : 0; body.rotation.set(th, 0, tilt ? tilt[1] : 0);   // pivot at the hips, then shift by tilt[2] (y)
      body.position.set(0, RIG.hipY * (1 - Math.cos(th)) + (tilt ? tilt[2] || 0 : 0), -RIG.hipY * Math.sin(th)); shadow.visible = !tilt; return P; };
    P.pose = (o) => { for (const k of JOINTS) if (J[k]) J[k].rotation.set(0, 0, 0); J.pelvis.position.y = RIG.hipY;
      for (const k in o) { if (k === "drop") J.pelvis.position.y = RIG.hipY - o.drop; else if (k === "lift") J.pelvis.position.y += o.lift; else if (J[k] && Array.isArray(o[k])) J[k].rotation.set(...o[k]); } return P; };
    P.handPos = (side, out = new THREE.Vector3()) => { root.updateMatrixWorld(true); return J["hand" + side].getWorldPosition(out); };
    return P;
  }
  return { person, M };
}

// ---------- data poses: { j: { joint: [x, y, z] }, o: [[joint, axis, amp, freq, phase]], drop, lift } → joint set at time t ----------
// k (0..1) shifts every oscillation phase so a crowd does not move in lockstep. "lift" / "drop" may oscillate too (axis ignored).
export function evalPose(P, t = 0, k = 0) {
  const out = {};
  for (const [j, v] of Object.entries(P.j || {})) out[j] = v.slice();
  if (P.drop != null) out.drop = P.drop;
  if (P.lift != null) out.lift = P.lift;
  for (const [j, axis, amp, freq, ph = 0] of P.o || []) {
    const v = amp * Math.sin(t * freq + ph + k * 6.1);
    if (j === "lift" || j === "drop") out[j] = (out[j] || 0) + v;
    else { (out[j] ||= [0, 0, 0])[axis] += v; }
  }
  return out;
}
export const blendPose = (a, b, f) => { const o = {}; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
  const x = a[k] ?? (typeof b[k] === "number" ? 0 : [0, 0, 0]), y = b[k] ?? (typeof a[k] === "number" ? 0 : [0, 0, 0]);
  o[k] = typeof x === "number" ? lerp(x, y, f) : x.map((v, i) => lerp(v, y[i], f)); } return o; };

// ---------- gaits: closed-form cycles, phase in cycles (one cycle = two steps) ----------
export const GAITS = {
  walk: (ph, run = 0) => { const a = Math.sin(ph * TAU), b = Math.cos(ph * TAU); const A = lerp(0.5, 0.85, run);
    return { torso: [lerp(0.06, 0.32, run), b * 0.06, 0], head: [lerp(0, -0.25, run), 0, 0], lift: Math.abs(b) * lerp(0.025, 0.06, run) - 0.02,
      hipL: [-a * A, 0, 0.02], hipR: [a * A, 0, -0.02], kneeL: [Math.max(0, -b) * lerp(0.9, 1.6, run) + 0.08, 0, 0], kneeR: [Math.max(0, b) * lerp(0.9, 1.6, run) + 0.08, 0, 0],
      ankleL: [-0.15 * a, 0, 0], ankleR: [0.15 * a, 0, 0],
      shoulderL: [a * lerp(0.45, 0.9, run), 0, 0.08], shoulderR: [-a * lerp(0.45, 0.9, run), 0, -0.08], elbowL: [lerp(-0.3, -1.5, run), 0, 0], elbowR: [lerp(-0.3, -1.5, run), 0, 0] }; },
  run: (ph) => GAITS.walk(ph, 1),
  shamble: (ph, k = 0) => { const a = Math.sin(ph * TAU), b = Math.cos(ph * TAU), lurch = Math.sin(ph * TAU + 0.6);
    return { torso: [0.28 + 0.08 * lurch, 0.1 * b, 0.12 * a + (k - 0.5) * 0.2], head: [0.15 + 0.1 * Math.sin(ph * TAU * 2), 0.2 * (k - 0.5), 0.35 * (k > 0.5 ? 1 : -1) + 0.1 * a], lift: Math.abs(b) * 0.03 - 0.03,
      hipL: [-a * 0.42, 0, 0.06], hipR: [a * 0.22 + 0.08, 0, -0.1], kneeL: [Math.max(0, -b) * 0.8 + 0.12, 0, 0], kneeR: [0.1 + Math.max(0, b) * 0.25, 0, 0], ankleL: [0, 0, 0], ankleR: [0.35, 0, -0.1],
      shoulderL: [-1.35 + 0.12 * Math.sin(ph * TAU + 1 + k * 3), 0, 0.12], shoulderR: [-1.25 + 0.15 * Math.sin(ph * TAU + 2 + k * 2), 0, -0.18 - 0.1 * k], elbowL: [-0.15, 0, 0], elbowR: [-0.3, 0, 0],
      wristL: [0.35, 0, 0], wristR: [0.4, 0, 0] }; },
  carry: (ph) => ({ ...GAITS.walk(ph, 0.15), torso: [-0.05, 0, 0], shoulderL: [-0.75, 0, 0.12], shoulderR: [-0.75, 0, -0.12], elbowL: [-1.0, 0, 0], elbowR: [-1.0, 0, 0] }),
  old: (ph) => { const w = GAITS.walk(ph, 0); return { ...w, torso: [0.32, w.torso[1], 0], head: [-0.3, 0, 0], shoulderL: [w.shoulderL[0] * 0.4 - 0.2, 0, 0.1], shoulderR: [w.shoulderR[0] * 0.4 - 0.2, 0, -0.1] }; },
  waddle: (ph) => { const w = GAITS.walk(ph, 0), a = Math.sin(ph * TAU); return { ...w, torso: [0.0, 0, 0.14 * a], head: [-0.1, 0, -0.1 * a], shoulderL: [0.1, 0, 0.35], shoulderR: [0.1, 0, -0.35], elbowL: [-0.5, 0, 0], elbowR: [-0.5, 0, 0] }; },
  // front crawl: use with tilt [1.45, 0] (lying face-down); arms windmill, legs flutter
  swim: (ph) => { const a = ph * TAU; return { head: [-0.9, 0.35 * Math.sin(a), 0], torso: [0, 0.12 * Math.sin(a), 0],
    shoulderL: [-Math.PI + ((a % TAU) / TAU) * TAU, 0, 0.15], shoulderR: [-Math.PI + (((a + Math.PI) % TAU) / TAU) * TAU, 0, -0.15], elbowL: [-0.25, 0, 0], elbowR: [-0.25, 0, 0],
    hipL: [0.25 * Math.sin(a * 2), 0, 0.04], hipR: [-0.25 * Math.sin(a * 2), 0, -0.04], kneeL: [0.2, 0, 0], kneeR: [0.2, 0, 0], ankleL: [0.5, 0, 0], ankleR: [0.5, 0, 0] }; },
};
export const GAIT_TILT = { swim: [1.45, 0, -0.78] };   // [pitch, roll, y offset] applied while the gait runs
// genhaha:75737766697d
