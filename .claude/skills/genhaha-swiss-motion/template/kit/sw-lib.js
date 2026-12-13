// sw-lib.js — Swiss-motion tokens and helpers: grid, 4 palettes, 6 motion presets, easing, text measuring / wrapping / fitting.
// Pure functions only (no clock, no Math.random). Runs in the page and in Node (the validator): without a canvas, text widths are estimated.
(function (K) {
  const W = 1080, H = 1920;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  // the one precise ease for snaps (cubic-bezier .7,0,.2,1); drawn lines use linear
  function bez(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const X = (u) => ((ax * u + bx) * u + cx) * u, Y = (u) => ((ay * u + by) * u + cy) * u;
    return (x) => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let lo = 0, hi = 1, u = x;
      for (let i = 0; i < 28; i++) { const v = X(u); if (Math.abs(v - x) < 1e-6) break; if (v < x) lo = u; else hi = u; u = (lo + hi) / 2; }
      return Y(u);
    };
  }
  const ez = bez(0.7, 0, 0.2, 1);

  // ---- grid: 6 columns x 128 px + 24 px gutters (pitch 152) from x 72 to 960; rows of 70 px from y 360 to 1340 (the picture area).
  // Safe area: text only in y 250-1520 and left of x 960 below y 900. The subtitle lane is y 1356-1500, so content ends at 1340.
  const GRID = { x0: 72, colW: 128, gut: 24, pitch: 152, cols: 6, right: 960, y0: 360, rowH: 70, rows: 14, bottom: 1340, ruleY: 266, subRule: 1356, subY: 1430, safeTop: 250, safeBottom: 1520, safeRightFromY: 900, safeRight: 960 };
  const cell = (c, r, cw = 1, rh = 1) => ({ x: GRID.x0 + GRID.pitch * c, y: GRID.y0 + GRID.rowH * r, w: GRID.pitch * cw - GRID.gut, h: GRID.rowH * rh });

  // ---- palettes: every colour name used by the data resolves here (ink, accent, mute, faint, bg, panel, on)
  const PALETTES = {
    paper: { bg: "#F2F0EA", panel: "#FFFFFF", ink: "#141414", mute: "#6F6D68", faint: "#DEDCD4", accent: "#FF5A00", on: "#FFFFFF" },
    ink: { bg: "#0E0E0D", panel: "#1B1B19", ink: "#F4F2EC", mute: "#9C998F", faint: "#2A2A27", accent: "#D6FF3F", on: "#0E0E0D" },
    cobalt: { bg: "#1A39D6", panel: "#2548E8", ink: "#FFFFFF", mute: "#B9C4F7", faint: "#3555E2", accent: "#FFD21F", on: "#14224F" },
    moss: { bg: "#E3EAD9", panel: "#F4F8EE", ink: "#0F2A1D", mute: "#587060", faint: "#CBD6BF", accent: "#128C4E", on: "#FFFFFF" },
  };
  const COLORS = ["ink", "accent", "mute", "faint", "bg", "panel", "on"];

  // ---- motion presets (the way a scene arrives; one name per shot or one for the whole clip)
  //  text / shape = the entrance of text lines / drawn pieces; stag = seconds between items; dur = seconds per item; exit = items leave in the last 0.28 s
  const MOTIONS = {
    snap: { text: "rise", shape: "grow", stag: 0.2, dur: 0.45, lead: 0.1, exit: true, desc: "text rises out of clip rects, bars and rings grow (default)" },
    slide: { text: "slide", shape: "slide", stag: 0.16, dur: 0.5, lead: 0.1, exit: true, desc: "items slide in from the left margin" },
    scale: { text: "scale", shape: "scale", stag: 0.17, dur: 0.4, lead: 0.1, exit: true, desc: "scale-snap: blocks and words pop from their own anchor" },
    cascade: { text: "reveal", shape: "reveal", stag: 0.11, dur: 0.45, lead: 0.1, exit: true, desc: "items are revealed top to bottom like a blind" },
    wipe: { text: "static", shape: "static", stag: 0, dur: 0, lead: 0, exit: false, wipe: true, desc: "grid wipe: six column shutters cover the old scene and open on the new one" },
    cut: { text: "cut", shape: "cut", stag: 0.24, dur: 0, lead: 0.12, exit: false, desc: "hard cut: items appear one by one on the beat, no tween" },
  };
  const EXIT = 0.28;

  // ---- text ----
  const THAI = /[฀-๿]/;
  const FAM = { disp: '"Inter Tight","IBM Plex Sans Thai",sans-serif', text: '"Inter","IBM Plex Sans Thai",sans-serif' };
  let MC;
  const mctx = () => { if (MC !== undefined) return MC; try { MC = typeof document !== "undefined" ? document.createElement("canvas").getContext("2d") : null; } catch (e) { MC = null; } return MC; };
  const ZERO = /[ัิ-ฺ็-๎]/;
  const lsOf = (str, size) => (size >= 56 && !THAI.test(str) ? -0.02 * size : 0);
  function measure(str, size, weight, fam) {
    str = String(str);
    const g = mctx();
    if (g) { g.font = `${weight} ${size}px ${FAM[fam] || FAM.text}`; g.letterSpacing = lsOf(str, size) + "px"; return g.measureText(str).width; }
    let w = 0;   // estimate (Node): Latin ~0.58 em, digits 0.6, Thai base letters ~0.52, marks 0, space 0.26 (bold wider)
    for (const ch of str) w += ZERO.test(ch) ? 0 : ch === " " ? 0.26 : THAI.test(ch) ? 0.52 : /[0-9]/.test(ch) ? 0.6 : /[ilIj.,:;'|!]/.test(ch) ? 0.3 : /[mwMW]/.test(ch) ? 0.85 : 0.58;
    return w * size * (weight >= 700 ? 1.04 : 1) + lsOf(str, size) * str.length;
  }
  const segs = (str) => { try { if (typeof Intl !== "undefined" && Intl.Segmenter) return [...new Intl.Segmenter("th", { granularity: "word" }).segment(str)].map((s) => s.segment); } catch (e) { /* fall through */ } return str.split(/(\s+)/); };
  // greedy wrap at word boundaries (Thai uses the ICU word segmenter); "\n" breaks are kept
  function wrap(str, size, weight, fam, maxW) {
    const out = [];
    for (const para of String(str).split("\n")) {
      let cur = "";
      for (const s of segs(para)) {
        const next = cur + s;
        if (cur && measure(next.replace(/\s+$/, ""), size, weight, fam) > maxW) { out.push(cur.replace(/\s+$/, "")); cur = s.replace(/^\s+/, ""); } else cur = next;
      }
      out.push(cur.replace(/\s+$/, ""));
    }
    return out.filter((l, i, a) => l || a.length === 1);
  }
  // fit: the largest size in [min, size] where the text wraps into <= maxLines lines no wider than maxW → { lines, size, lh, w, shrunk, ok }
  function fit(str, o = {}) {
    const weight = o.weight || 700, fam = o.fam || "text", maxW = o.maxW || 888, maxLines = o.maxLines || 1, min = o.min || Math.round((o.size || 60) * 0.55), lhK = o.lh || 1.15;
    let size = o.size || 60, lines;
    for (let i = 0; i < 40; i++) {
      lines = maxLines === 1 && !/\n/.test(str) ? [String(str)] : wrap(str, size, weight, fam, maxW);
      const w = Math.max(...lines.map((l) => measure(l, size, weight, fam)));
      if (lines.length <= maxLines && w <= maxW + 0.5 && (!o.maxH || size + (lines.length - 1) * size * lhK <= o.maxH)) return { lines, size, lh: size * lhK, w, shrunk: size / (o.size || 60), ok: true, weight, fam };
      if (size <= min) break;
      size = Math.max(min, Math.floor(size * 0.94));
    }
    const w = Math.max(...lines.map((l) => measure(l, size, weight, fam)));
    return { lines, size, lh: size * lhK, w, shrunk: size / (o.size || 60), ok: lines.length <= maxLines && w <= maxW + 0.5 && (!o.maxH || size + (lines.length - 1) * size * lhK <= o.maxH), weight, fam };
  }
  // numeric-ish value text: a single line, the largest size that fits
  function fitOne(str, weight, fam, maxW, maxSize, minSize = 40) {
    const w200 = measure(str, 200, weight, fam), s = Math.floor((200 * maxW) / Math.max(1, w200));
    return Math.max(minSize, Math.min(maxSize, s));
  }
  const nearName = (v, list) => {
    let best = null, bd = 1e9; const a = String(v).toLowerCase();
    for (const b of list) {
      const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) dp[0][j] = j;
      for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (dp[a.length][b.length] < bd) { bd = dp[a.length][b.length]; best = b; }
      if (b.includes(a) || a.includes(b)) { if (bd > 1) { bd = 1; best = b; } }
    }
    return bd <= Math.max(2, a.length / 2) ? best : null;
  };

  Object.assign(K, { W, H, clamp, lerp, bez, ez, GRID, cell, PALETTES, COLORS, MOTIONS, EXIT, THAI, FAM, measure, wrap, fit, fitOne, lsOf, nearName });
})((typeof window !== "undefined" ? (window.SWK = window.SWK || {}) : {}));
// genhaha:f20b33ea5eae
