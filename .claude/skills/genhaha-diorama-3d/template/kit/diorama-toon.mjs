// Adapted from sloemo01/diorama (MIT) — templates/stroked-toon.js (4-step byte ramp [68, 122, 184, 246] on MeshToonMaterial, ink colour,
// "replaces the pixel post, never stacked") and pixel-stroke.js (toon + palette snap as one hybrid). See CREDITS.md.
// diorama-toon.mjs — ours: instead of OutlineEffect (inverted hulls) the ink comes from our post pass (luma edge + silhouette), so the
// look switch is one call: toonify(scene) swaps every lit material for a toon one with the same colour/map/emissive. look: "toon" | "pixel-toon".
import * as THREE from "three";

export const TOON_BANDS = [68, 122, 184, 246];
export function makeToonRamp(bands = TOON_BANDS) {
  if (bands.length !== 4 || !bands.every((v) => Number.isInteger(v) && v >= 0 && v <= 255)) throw new Error("toon ramp needs four byte-valued steps");
  const ramp = new THREE.DataTexture(new Uint8Array(bands), 4, 1, THREE.RedFormat);
  ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.generateMipmaps = false; ramp.needsUpdate = true; return ramp;
}
export function toonify(root, ramp = makeToonRamp()) {
  const done = new Map();
  const conv = (m) => { if (!m || !m.isMeshStandardMaterial) return m; if (done.has(m)) return done.get(m);
    const t = new THREE.MeshToonMaterial({ color: m.color, map: m.map, gradientMap: ramp, emissive: m.emissive, emissiveIntensity: m.emissiveIntensity, emissiveMap: m.emissiveMap,
      transparent: m.transparent, opacity: m.opacity, side: m.side, clippingPlanes: m.clippingPlanes });
    // keep later intensity changes (lamps, windows) working: forward emissiveIntensity
    Object.defineProperty(m, "emissiveIntensity", { get: () => t.emissiveIntensity, set: (v) => { t.emissiveIntensity = v; }, configurable: true });
    done.set(m, t); return t; };
  root.traverse((o) => { if (o.isMesh) o.material = Array.isArray(o.material) ? o.material.map(conv) : conv(o.material); });
  return done.size;
}
// genhaha:75737766697d
