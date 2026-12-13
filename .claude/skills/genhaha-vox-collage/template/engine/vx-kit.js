// vx-kit.js — vox-collage engine: a data-driven "paper collage" player (docs/48). Hand-cut paper pieces with seeded torn edges, white borders, flat offset shadows, tape, halftone dots,
// newspaper clippings, word-chip headlines, code-drawn icon cut-outs and REAL PHOTOS (the recommended hero: torn white border + shadow + tape, colours untouched) — all SVG.
// Idea from the "Vox explainer" collage look (beat map → themed collage poster per shot → living-paper motion); everything here is code, free and deterministic.
// Classic script. Load after gsap, timing.js, captions.js, motion.js, vx-themes.js, vx-icons.js, vx-validate.js, scene.js.   <div id="stage"> must exist.
//   const tl = gsap.timeline({ paused: true }); const M = Motion(tl); VX.build(tl, M, window.VX_SCENE); VX.subtitles(tl); window.__timelines = { main: tl };
// Why it renders fast: flat fills + patterns only (no filter / blur / drop-shadow / mix-blend-mode / clip-path / mask / css animation); each shot's camera is ONE setter-driven clock whose
// property is `tt` (seconds), computing zoom/pan/shake as a pure function of time; confetti is also one clock; seeded PRNG, no Math.random/Date. Frame = 1080×1920.
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const O = { svgOrigin: "0 0" };
  const f1 = (n) => Math.round(n * 10) / 10;
  const rngf = (seed) => { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h >>> 0; };
  const FONT = `font-family="Kanit, sans-serif"`;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lum = (hex) => { const h = hex.replace("#", ""), f = h.length === 3 ? h.split("").map((c) => c + c).join("") : h, n = parseInt(f.slice(0, 6), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
  const shade = (hex, amt) => { const h = hex.replace("#", ""), f = h.length === 3 ? h.split("").map((c) => c + c).join("") : h, n = parseInt(f.slice(0, 6), 16); const c = (v) => clamp(Math.round(amt >= 0 ? v + (255 - v) * amt : v * (1 + amt)), 0, 255); return "#" + [n >> 16, (n >> 8) & 255, n & 255].map((v) => c(v).toString(16).padStart(2, "0")).join(""); };

  // ---------- text width estimate (no DOM measuring: deterministic). Kanit ExtraBold: a Thai consonant ≈ 0.6 em, above/below marks 0 ----------
  const FW = 0.62, WIDE = new Set("มผฝพฟญณฒฬฎฏฐฑ".split(""));
  function tw(s, size) {
    let u = 0;
    for (const ch of s) {
      const c = ch.codePointAt(0);
      if (c === 0x0e31 || (c >= 0x0e34 && c <= 0x0e3a) || (c >= 0x0e47 && c <= 0x0e4e)) continue;
      if (c === 0x0e33) u += 0.3;
      else if (c >= 0x0e00 && c <= 0x0e7f) u += FW * (c >= 0x0e50 && c <= 0x0e59 ? 1 : 0.94) + (WIDE.has(ch) ? 0.1 : 0);
      else if (c === 32) u += 0.3;
      else if (c >= 65 && c <= 90) u += 0.72;
      else if (c >= 48 && c <= 57) u += 0.62;
      else u += 0.6;
    }
    return u * size;
  }

  // ---------- paper geometry ----------
  function outline(shape, w, h, rnd) {
    const hw = w / 2, hh = h / 2, P = [];
    switch (shape) {
      case "circle": for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2; P.push([hw * Math.cos(a), hh * Math.sin(a)]); } return P;
      case "blob": { const p1 = rnd() * 6, p2 = rnd() * 6; for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, r = 1 + 0.13 * Math.sin(2 * a + p1) + 0.09 * Math.sin(3 * a + p2); P.push([hw * r * Math.cos(a), hh * r * Math.sin(a)]); } return P; }
      case "hex": for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; P.push([hw * Math.cos(a), hh * Math.sin(a)]); } return P;
      case "burst": for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 0.74 : 1; P.push([hw * r * Math.cos(a), hh * r * Math.sin(a)]); } return P;
      case "star": for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 0.45 : 1; P.push([hw * r * Math.cos(a), hh * r * Math.sin(a)]); } return P;
      case "arrow": { const sh = h * 0.46, hl = w * 0.38; return [[-hw, -sh / 2], [hw - hl, -sh / 2], [hw - hl, -hh], [hw, 0], [hw - hl, hh], [hw - hl, sh / 2], [-hw, sh / 2]]; }
      case "tag": return [[-hw, -hh], [hw - h * 0.3, -hh], [hw, 0], [hw - h * 0.3, hh], [-hw, hh]];
      case "socket": { const r = Math.min(w * 0.33, h * 0.4), A = []; for (let i = 0; i <= 12; i++) { const a = Math.PI - (i / 12) * Math.PI; A.push([r * Math.cos(a), -hh + r * Math.sin(a)]); } return [[-hw, -hh], ...A, [hw, -hh], [hw, hh], [-hw, hh]]; }
      default: return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
    }
  }
  // tear / pink / cut the outline: subdivide long edges and push the new points off the line
  function roughen(P, edge, amp, rnd, dense) {
    if (edge === "straight" || dense) return P.map(([x, y]) => [x + (rnd() - 0.5) * amp, y + (rnd() - 0.5) * amp]);
    const step = edge === "zig" ? 12 : 15, out = []; let sign = 1;
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), n = Math.max(1, Math.round(len / step)), nx = -dy / (len || 1), ny = dx / (len || 1);
      out.push([a[0], a[1]]);
      for (let k = 1; k < n; k++) {
        const t = k / n; let off;
        if (edge === "zig") { off = amp * sign; sign = -sign; } else off = (rnd() - 0.5) * 2 * amp;
        out.push([a[0] + dx * t + nx * off, a[1] + dy * t + ny * off]);
      }
    }
    return out;
  }
  const D = (P) => "M" + P.map((p) => f1(p[0]) + "," + f1(p[1])).join("L") + "Z";
  const DENSE = new Set(["circle", "blob", "burst", "star", "hex"]);

  function mkGrain(rnd) {
    let s = "";
    for (let i = 0; i < 46; i++) { const x = rnd() * 64, y = rnd() * 64; s += rnd() < 0.6 ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(0.5 + rnd() * 1.1)}" fill="#000" fill-opacity="${f1(0.05 + rnd() * 0.06) }"/>` : `<path d="M${f1(x)},${f1(y)}l${f1((rnd() - 0.5) * 12)},${f1((rnd() - 0.5) * 6)}" stroke="#fff" stroke-opacity="${f1(0.1 + rnd() * 0.12)}" stroke-width="1.2" fill="none"/>`; }
    return `<pattern id="vx-grain" width="64" height="64" patternUnits="userSpaceOnUse">${s}</pattern>`;
  }

  function build(tl, M, SCENE) {
    const THEMES = window.VX_THEMES || {}, TH = THEMES[SCENE.theme];
    const stage = document.getElementById("stage");
    const CAPS = window.CAPTIONS || [];
    const secs = {}, secIds = [];
    document.querySelectorAll("section[data-shot]").forEach((s) => { const t0 = parseFloat(s.dataset.start); secs[s.dataset.shot] = [t0, t0 + parseFloat(s.dataset.duration)]; secIds.push(s.dataset.shot); });
    // ---- validate first: problems show as a red card in the frame (and on the console) instead of a blank video ----
    const problems = window.VX_VALIDATE ? window.VX_VALIDATE(SCENE, { keys: CAPS.map((c) => c.key), texts: Object.fromEntries(CAPS.map((c) => [c.key, c.text])), shotIds: secIds }) : [];
    if (problems.length) {
      const esc = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;");
      const d = document.createElement("div"); d.id = "vxerr";
      d.innerHTML = `<b>VX_SCENE error (${problems.length}) - fix scene.js</b>` + problems.slice(0, 4).map((p) => `<p>${esc(p.length > 420 ? p.slice(0, 420) + " …" : p)}</p>`).join("") + (problems.length > 4 ? `<p>… and ${problems.length - 4} more</p>` : "");
      stage.appendChild(d); console.error("vox-collage: " + problems.join("\n")); tl.to({}, { duration: M.TOTAL || 10 }, 0); return { shots: [], problems };
    }
    const PAL = TH.pal;
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("width", 1080); svg.setAttribute("height", 1920); svg.setAttribute("viewBox", "0 0 1080 1920");
    svg.innerHTML = `<defs>${mkGrain(rngf(7))}</defs><g id="shots"></g>`;
    stage.appendChild(svg);
    const shotsG = svg.querySelector("#shots");
    const mk = (tag, parent, attrs = {}, html = "") => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (html) e.innerHTML = html; parent && parent.appendChild(e); return e; };
    const { at, atW } = M;
    function T(sh, v) {
      if (typeof v === "number") return sh.t0 + v;
      let s = String(v), off = 0;
      const m = s.match(/([+-]\d*\.?\d+)$/); if (m && s[0] !== "-" && s[0] !== "+") { off = parseFloat(m[1]); s = s.slice(0, -m[1].length); }
      if (s === "end") return sh.t1 + off;
      if (s === "start") return sh.t0 + off;
      s = s.slice(1);
      if (s.endsWith(".end")) return M.end(s.slice(0, -4)) + off;
      const [key, word] = s.split(":");
      return (word ? atW(key, word) : at(key)) + off;
    }
    const tok = (c, bg) => (c === "bg" ? bg : PAL[c] || c);
    const inkOn = (hex) => (lum(hex) > 0.58 ? PAL.ink : PAL.white);
    const SH = TH.shadow, shadowOf = (d, extra = "") => `<path d="${d}" fill="#000" fill-opacity="${SH[2]}" transform="translate(${SH[0]} ${SH[1]})${extra}"/>`;

    // ---------- piece builders: each returns inner SVG markup centred on 0,0 ----------
    function paper(o, rnd, bg) {
      const shape = o.shape || "rect", edge = o.edge || TH.edge, amp = TH.amp, col = tok(o.color ?? "paper", bg), w = o.w ?? 300, h = o.h ?? 200, dense = DENSE.has(shape);
      const border = o.border ?? (TH.border && !o.text);
      const base = roughen(outline(shape, w, h, rnd), edge, amp, rnd, dense);
      let s = "";
      if (border) { const bw = 9, b = roughen(outline(shape, w + bw * 2, h + bw * 2, rnd), edge, amp * 1.2, rnd, dense); if ((o.shadow ?? true) !== false) s += shadowOf(D(b)); s += `<path d="${D(b)}" fill="#f7f2e6"/>`; }
      else if ((o.shadow ?? true) !== false) s += shadowOf(D(base));
      s += `<path d="${D(base)}" fill="${col}"/><path d="${D(base)}" fill="url(#vx-grain)"/>`;
      if (o.text) { const lines = String(o.text).split("\n"), size = o.size ?? Math.min(h * 0.4, 58), tc = tok(o.tc ?? inkOn(col), bg); lines.forEach((ln, i) => { s += `<text x="0" y="${f1((i - (lines.length - 1) / 2) * size * 1.18 + size * 0.36)}" ${FONT} font-weight="800" font-size="${size}" fill="${tc}" text-anchor="middle">${ln}</text>`; }); }
      return s;
    }
    function halftone(o, rnd, bg) {
      const w = o.w ?? 400, h = o.h ?? 400, shape = o.shape || "rect", col = tok(o.color ?? "ink", bg), dir = o.dir || "r";
      let gap = o.gap ?? 22; while ((w / gap) * (h / gap) > 460) gap += 2;
      const dot = o.dot ?? gap * 0.46; let d = "";
      for (let j = 0, y = -h / 2 + gap / 2; y < h / 2; y += gap, j++) for (let x = -w / 2 + gap / 2 + (j % 2 ? gap / 2 : 0); x < w / 2; x += gap) {
        if (shape === "circle" && Math.hypot(x / (w / 2), y / (h / 2)) > 1) continue;
        const u = dir === "r" ? (x + w / 2) / w : dir === "l" ? 1 - (x + w / 2) / w : dir === "d" ? (y + h / 2) / h : dir === "u" ? 1 - (y + h / 2) / h : 1 - Math.hypot(x / (w / 2), y / (h / 2));
        const r = dot * clamp(u, 0, 1);
        if (r < 0.9) continue;
        d += `M${f1(x - r)},${f1(y)}a${f1(r)},${f1(r)} 0 1,0 ${f1(2 * r)},0a${f1(r)},${f1(r)} 0 1,0 ${f1(-2 * r)},0`;
      }
      return `<path d="${d}" fill="${col}" fill-opacity="${o.r ?? 0.5}"/>`;
    }
    function news(o, rnd, bg) {
      const w = o.w ?? 360, h = o.h ?? 460, col = tok(o.color ?? "paper", bg), base = roughen(outline("rect", w, h, rnd), TH.edge === "straight" ? "zig" : TH.edge, TH.amp, rnd, false);
      let s = shadowOf(D(base)) + `<path d="${D(base)}" fill="${col}"/><path d="${D(base)}" fill="url(#vx-grain)"/>`;
      const x0 = -w / 2 + 22, x1 = w / 2 - 22; let y = -h / 2 + 26, bars = "", dark = "";
      dark += `M${f1(x0)},${f1(y)}h${f1(x1 - x0)}v${o.title === false ? 6 : 40}h${f1(x0 - x1)}Z`; y += (o.title === false ? 6 : 40) + 14;
      dark += `M${f1(x0)},${f1(y)}h${f1((x1 - x0) * 0.8)}v14h${f1(-(x1 - x0) * 0.8)}ZM${f1(x0)},${f1(y + 22)}h${f1((x1 - x0) * 0.55)}v14h${f1(-(x1 - x0) * 0.55)}Z`; y += 56;
      const ph = Math.min(120, h * 0.28);
      s += `<path d="${dark}" fill="#2a2724" fill-opacity="0.82"/>`;
      s += `<rect x="${f1(x0)}" y="${f1(y)}" width="${f1((x1 - x0) * 0.45)}" height="${f1(ph)}" fill="#8c867a" fill-opacity="0.65"/>`;
      let k = 0; for (let yy = y; yy < h / 2 - 22; yy += 17, k++) { const wL = (x1 - x0) * (0.4 + rnd() * 0.12); if (yy < y + ph) { bars += `M${f1(x0 + (x1 - x0) * 0.5)},${f1(yy)}h${f1((x1 - x0) * 0.5)}v7h${f1(-(x1 - x0) * 0.5)}Z`; } else bars += `M${f1(x0)},${f1(yy)}h${f1((x1 - x0) * (0.7 + rnd() * 0.3))}v7h${f1(-(x1 - x0) * (0.7 + rnd() * 0.3))}Z`; }
      return s + `<path d="${bars}" fill="#6d675c" fill-opacity="0.55"/>`;
    }
    function icon(o, rnd, bg) {
      const sz = o.s ? 1 : 1, size = o.size ?? 150, chip = o.chip ?? "circle", col = tok(o.color ?? "paper", bg), ink = tok(o.ink ?? "ink", bg), ic = tok(o.ic ?? "a", bg);
      let s = "";
      if (chip !== "none") s += paper({ shape: chip === "circle" ? "blob" : "rect", w: size, h: size, color: col, border: TH.border, edge: TH.edge }, rnd, bg);
      const sc = (size * (chip === "none" ? 1.1 : 0.62)) / 100;
      return s + `<g transform="scale(${f1(sc * 100) / 100})">${window.VX_ICONS.draw(o.name, ink, ic, tok("white", bg))}</g>`;
    }
    function tape(o, rnd, bg) {
      const w = o.w ?? 150, h = o.h ?? 46, col = tok(o.color ?? "#efd98c", bg), P = [];
      for (let i = 0; i <= 5; i++) P.push([-w / 2 - (i % 2 ? 4 : 0), -h / 2 + (i / 5) * h]);
      for (let i = 5; i >= 0; i--) P.push([w / 2 + (i % 2 ? 0 : 4), -h / 2 + (i / 5) * h]);
      return `<path d="${D(P)}" fill="#000" fill-opacity="0.16" transform="translate(2 4)"/><path d="${D(P)}" fill="${col}" fill-opacity="0.9"/><path d="M${-w / 2 + 14},${-h / 2 + 8}h${w - 28}" stroke="#fff" stroke-opacity="0.35" stroke-width="3"/>`;
    }
    function stamp(o, rnd, bg) {
      const size = o.size ?? 56, col = tok(o.color ?? "a", bg), lines = String(o.text).split("\n"), w = o.w ?? Math.max(...lines.map((l) => tw(l, size))) * 1.06 + 60, h = o.h ?? lines.length * size * 1.15 + 26;
      return `<rect x="${f1(-w / 2)}" y="${f1(-h / 2)}" width="${f1(w)}" height="${f1(h)}" rx="10" fill="none" stroke="${col}" stroke-width="7"/><rect x="${f1(-w / 2 + 9)}" y="${f1(-h / 2 + 9)}" width="${f1(w - 18)}" height="${f1(h - 18)}" rx="5" fill="none" stroke="${col}" stroke-width="2.5"/>` + lines.map((ln, i) => `<text x="0" y="${f1((i - (lines.length - 1) / 2) * size * 1.15 + size * 0.36)}" ${FONT} font-weight="900" font-size="${size}" fill="${col}" text-anchor="middle">${ln}</text>`).join("");
    }
    function photo(o, rnd, bg) {
      const w = o.w ?? 560, h = o.h ?? 420, bw = 15, edge = o.edge || TH.edge, amp = Math.max(1.2, TH.amp * 0.55);
      if (o.cut) {            // die-cut sticker made by tools/vx-cutout.mjs (white border + shadow already baked into the PNG): just the image, optional tape
        let c = `<image href="${o.src}" x="${f1(-w / 2)}" y="${f1(-h / 2)}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"/>`;
        if ((o.tape ?? 0) >= 1) c += `<g transform="translate(0 ${f1(-h * 0.36)}) rotate(-4)">${tape({ w: 140 }, rnd, bg)}</g>`;
        return c;
      }
      const b = roughen(outline("rect", w + bw * 2, h + bw * 2, rnd), edge, amp, rnd, false);
      let s = (o.shadow ?? true) !== false ? shadowOf(D(b)) : "";
      s += `<path d="${D(b)}" fill="#f7f2e6"/><path d="${D(b)}" fill="url(#vx-grain)" fill-opacity="0.7"/>`;
      s += `<image href="${o.src}" x="${f1(-w / 2)}" y="${f1(-h / 2)}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/>`;
      if (o.dots) s += `<g transform="translate(${f1(w * 0.22)} ${f1(h * 0.22)})">${halftone({ w: w * 0.62, h: h * 0.62, dir: "c", color: o.dots === true ? "ink" : o.dots, gap: 16, dot: 7, r: 0.5 }, rnd, bg)}</g>`;
      const nt = o.tape ?? 1;
      if (nt >= 1) s += `<g transform="translate(${f1(nt === 1 ? 0 : -w / 2 + 26)} ${f1(-h / 2 - bw + 4)}) rotate(${nt === 1 ? -3 : -34})">${tape({ w: 150 }, rnd, bg)}</g>`;
      if (nt >= 2) s += `<g transform="translate(${f1(w / 2 - 26)} ${f1(h / 2 + bw - 4)}) rotate(-34)">${tape({ w: 150 }, rnd, bg)}</g>`;
      return s;
    }

    // ---------- background decoration (inside the bg layer, scaled beyond the frame so the camera never shows an edge) ----------
    function deco(kind, bg, rnd) {
      const dark = lum(bg) < 0.45, c1 = shade(bg, dark ? 0.1 : -0.07), c2 = shade(bg, dark ? 0.18 : -0.13);
      if (kind === "rays") { let s = ""; const n = 18; for (let i = 0; i < n; i += 2) { const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2; s += `<path d="M540,860L${f1(540 + 2600 * Math.cos(a0))},${f1(860 + 2600 * Math.sin(a0))}L${f1(540 + 2600 * Math.cos(a1))},${f1(860 + 2600 * Math.sin(a1))}Z" fill="${c1}"/>`; } return `<g class="rays">${s}</g>`; }
      if (kind === "stripes") { let s = ""; for (let i = -6; i < 12; i += 2) s += `<path d="M${i * 220},1980L${i * 220 + 220},1980L${i * 220 + 1420},-60L${i * 220 + 1200},-60Z" fill="${c1}"/>`; return `<g>${s}</g>`; }
      if (kind === "dots") return `<g transform="translate(150 260)">${halftone({ w: 760, h: 760, shape: "circle", dir: "c", color: c2, gap: 26, dot: 13, r: 1 }, rnd, bg)}</g><g transform="translate(940 1500)">${halftone({ w: 700, h: 700, shape: "circle", dir: "c", color: c2, gap: 26, dot: 13, r: 1 }, rnd, bg)}</g>`;
      return "";
    }

    // ---------- shots ----------
    const shotEls = [];
    SCENE.shots.forEach((shot, si) => {
      const [t0, t1] = secs[shot.id], Dur = t1 - t0;
      const bgc = (() => { const b = shot.bg ?? si; return typeof b === "number" ? TH.bgs[b % TH.bgs.length] : tok(b, TH.bgs[0]); })();
      const sh = { id: shot.id, t0, t1, i: si, cfg: shot, items: {}, bg: bgc };
      const g = mk("g", shotsG, { id: "sh-" + shot.id, display: "none" });
      sh.g = g;
      const rnd = rngf(hash(shot.id) ^ 0x51ed);
      mk("rect", g, { width: 1080, height: 1920, fill: bgc });
      const layers = { bg: mk("g", g), mid: mk("g", g), fg: mk("g", g) };
      mk("rect", g, { width: 1080, height: 1920, fill: "url(#vx-grain)", "fill-opacity": 0.55, "pointer-events": "none" }); // paper fibre over everything but the pieces' own grain stays too
      // the fibre overlay sits ABOVE layers → move layers after it so pieces keep their own look
      g.appendChild(layers.bg); g.appendChild(layers.mid); g.appendChild(layers.fg);
      const decoKind = shot.deco ?? TH.deco;
      let rays = null;
      if (decoKind && decoKind !== "none") { const dg = mk("g", layers.bg, {}, deco(decoKind, bgc, rnd)); rays = dg.querySelector(".rays"); }
      if (rays) tl.fromTo(rays, { rotation: -3, svgOrigin: "540 860" }, { rotation: 5, svgOrigin: "540 860", duration: Dur, ease: "none", immediateRender: false }, t0);

      // camera clock: ONE tween of `tt` (seconds in shot); zoom/pan/shake are computed from it
      const camName = shot.cam || "static", amt = shot.camAmt ?? 1, MULT = camName === "parallax" ? [0.35, 1, 2.4] : [0.6, 1, 1.5];
      const shakes = (shot.events || []).filter((e) => e.do === "shake").map((e) => ({ s: T(sh, e.at) - t0, amp: e.amp ?? 16, dur: e.dur ?? 0.55 }));
      (shot.items || []).forEach((it) => { if (it.anim === "slam") shakes.push({ s: (it.at != null ? T(sh, it.at) : t0) - t0 + 0.22, amp: 9, dur: 0.4 }); });
      const ease = (u) => 0.35 * u + 0.65 * (u * u * (3 - 2 * u));
      const camAt = (tt) => {
        const u = clamp(tt / Dur, 0, 1), e = ease(u); let zm = 1, px = 0, py = 0;
        if (camName === "push_in") zm = 1 + 0.12 * amt * e;
        else if (camName === "pull_out") zm = 1 + 0.14 * amt * (1 - e);
        else if (camName === "pan") { zm = 1.07; px = (-50 + 100 * e) * amt; }
        else if (camName === "pan_l") { zm = 1.07; px = (50 - 100 * e) * amt; }
        else if (camName === "tilt") { zm = 1.07; py = (70 - 140 * e) * amt; }
        else if (camName === "tilt_d") { zm = 1.07; py = (-70 + 140 * e) * amt; }
        else if (camName === "parallax") { zm = 1 + 0.05 * e; px = (-32 + 64 * e) * amt; }
        let sx = 0, sy = 0;
        for (const k of shakes) { const l = tt - k.s; if (l >= 0 && l < k.dur) { const p = l / k.dur, env = (1 - p) * (1 - p); sx += k.amp * env * Math.sin(l * 70); sy += k.amp * env * Math.cos(l * 58) * 0.7; } }
        return { zm, px, py, sx, sy };
      };
      const apply = (tt) => {
        const c = camAt(tt);
        [layers.bg, layers.mid, layers.fg].forEach((L, i) => { const m = MULT[i], s = 1 + (c.zm - 1) * m; L.setAttribute("transform", `translate(${f1(540 + c.px * m + c.sx)} ${f1(960 + c.py * m + c.sy)}) scale(${s.toFixed(4)}) translate(-540 -960)`); });
      };
      const clock = {}; let curTT = 0; Object.defineProperty(clock, "tt", { enumerable: true, get: () => curTT, set: (v) => { curTT = v; apply(v); } });
      apply(0);
      tl.fromTo(clock, { tt: 0 }, { tt: Dur, duration: Dur, ease: "none", immediateRender: false }, t0);
      sh.layers = layers; sh.rnd = rnd;
      shotEls.push(sh);
    });

    // ---------- items ----------
    const NEED = { photo: "mid" };
    SCENE.shots.forEach((shot, si) => {
      const sh = shotEls[si], { t0, t1 } = sh, assemble = shot.build === "assemble";
      let autoN = 0;
      const sorted = (shot.items || []).map((it, i) => ({ it, i })).sort((a, b) => ({ bg: 0, mid: 1, fg: 2 }[a.it.layer || (a.it.k === "halftone" ? "bg" : "mid")] - { bg: 0, mid: 1, fg: 2 }[b.it.layer || (b.it.k === "halftone" ? "bg" : "mid")]) || (a.it.z ?? a.i) - (b.it.z ?? b.i) || a.i - b.i);
      sorted.forEach(({ it, i }) => {
        const layer = sh.layers[it.layer || (it.k === "halftone" ? "bg" : "mid")];
        const rnd = rngf(hash(shot.id + ":" + i + (it.id || "")));
        const g = mk("g", layer, {}), inner = mk("g", g);
        const rot = it.rot ?? (it.k === "head" || it.k === "icon" || it.k === "stamp" ? 0 : (TH.tilt ? (rnd() - 0.5) * 2 * TH.tilt : 0)), sc = it.s ?? 1, X = it.x ?? 540, Y = it.y ?? 960;
        let chips = null;
        if (it.k === "head") {
          // word chips: "|" = new line, space = new chip
          const size0 = it.size ?? 112, lines = String(it.text).split("|").map((l) => l.trim().split(/ +/).filter(Boolean));
          const padK = 0.3, gapK = 0.1;
          const widths = (size) => lines.map((l) => l.reduce((a, w) => a + tw(w, size) + size * padK * 2, 0) + size * gapK * (l.length - 1));
          let size = size0, mw = Math.max(...widths(size)); const maxW = it.w ?? 880; if (mw > maxW) { size = Math.max(40, size0 * (maxW / mw)); }
          const lh = size * 1.38; chips = [];
          const cl = (it.chips ? [].concat(it.chips) : TH.chips).map((c) => tok(c, sh.bg)).filter((c) => c.toLowerCase() !== sh.bg.toLowerCase()); let ci = Math.floor(rnd() * cl.length);
          lines.forEach((words, li) => {
            const ws = words.map((w) => { const sz = TH.mix ? size * (0.86 + rnd() * 0.3) : size; return { w, sz, width: tw(w, sz) + sz * padK * 2 }; });
            const total = ws.reduce((a, c) => a + c.width, 0) + size * gapK * (ws.length - 1); let cx = -total / 2;
            ws.forEach((c) => {
              const col = cl[ci++ % cl.length], tcol = tok(it.ink ?? inkOn(col), sh.bg), tilt = TH.fixedTilt != null ? TH.fixedTilt + (rnd() - 0.5) * 2 : (rnd() - 0.5) * 2 * Math.max(TH.tilt, 1.2) * (TH.mix ? 1.3 : 1), h = c.sz * 1.22;
              const cg = mk("g", inner), body = paper({ shape: "rect", w: c.width, h, color: col, border: false, edge: TH.edge === "straight" ? "straight" : TH.edge }, rnd, sh.bg);
              cg.innerHTML = body + `<text x="0" y="${f1(c.sz * 0.36)}" ${FONT} font-weight="${TH.mix ? (rnd() < 0.5 ? 900 : 700) : 800}" font-size="${f1(c.sz)}" fill="${tcol}" text-anchor="middle">${c.w}</text>`;
              chips.push({ g: cg, x: cx + c.width / 2, y: (li - (lines.length - 1) / 2) * lh, rot: tilt });
              cx += c.width + size * gapK;
            });
          });
          chips.forEach((c) => gsap.set(c.g, { x: c.x, y: c.y, rotation: c.rot, ...O }));
        } else {
          const sw = { paper, halftone, news, icon, tape, stamp, photo }[it.k];
          inner.innerHTML = sw(it, rnd, sh.bg);
        }
        gsap.set(g, { x: X, y: Y, rotation: rot + (it.k === "head" && TH.fixedTilt != null ? 0 : 0), scale: sc, ...O });
        const rec = { g, inner, chips, X, Y, rot, sc, id: it.id, cfg: it };
        if (it.id) sh.items[it.id] = rec;

        // entrance
        const anim = it.anim ?? (assemble && it.k !== "halftone" ? "assemble" : "none");
        let tIn = t0;
        if (it.at != null) tIn = T(sh, it.at); else if (anim !== "none") tIn = t0 + (assemble ? 0.05 + autoN * 0.1 : 0.1 + autoN * 0.07);
        if (it.at == null && anim !== "none") autoN++;
        const targets = chips ? chips.map((c) => c.g) : [g];
        if (anim !== "none") {
          gsap.set(g, { opacity: 0 });
          tl.set(g, { opacity: 1 }, tIn);
          targets.forEach((tg, k) => {
            const tt = tIn + (chips ? k * 0.09 : 0), r = rnd, base = chips ? chips[k] : { x: 0, y: 0, rot: 0 };
            const from = { opacity: 0 }, to = { opacity: 1, duration: 0.3, ease: "power2.out", immediateRender: false };
            if (anim === "pop") { Object.assign(from, { scale: 0, rotation: (chips ? base.rot : rot) - 14 }); Object.assign(to, { scale: chips ? 1 : sc, rotation: chips ? base.rot : rot, duration: 0.42, ease: "back.out(2.2)" }); }
            else if (anim === "slam") { Object.assign(from, { scale: (chips ? 1 : sc) * 2.3 }); Object.assign(to, { scale: chips ? 1 : sc, duration: 0.22, ease: "power4.in" }); }
            else if (anim === "drop") { Object.assign(from, { y: (chips ? base.y : Y) - 700 }); Object.assign(to, { y: chips ? base.y : Y, duration: 0.7, ease: "bounce.out" }); }
            else if (anim.startsWith("slide")) { const d = anim.slice(6), dx = d === "l" ? -900 : d === "r" ? 900 : 0, dy = d === "u" ? -900 : d === "d" ? 900 : 0; Object.assign(from, { x: (chips ? base.x : X) + dx, y: (chips ? base.y : Y) + dy }); Object.assign(to, { x: chips ? base.x : X, y: chips ? base.y : Y, duration: 0.55, ease: "power3.out" }); }
            else if (anim === "flip") { Object.assign(from, { scaleX: 0 }); Object.assign(to, { scaleX: chips ? 1 : sc, duration: 0.4, ease: "back.out(1.6)" }); }
            else if (anim === "assemble") { const a = r() * Math.PI * 2, dist = 1000; Object.assign(from, { x: (chips ? base.x : X) + Math.cos(a) * dist, y: (chips ? base.y : Y) + Math.sin(a) * dist, rotation: (chips ? base.rot : rot) + (r() - 0.5) * 80 }); Object.assign(to, { x: chips ? base.x : X, y: chips ? base.y : Y, rotation: chips ? base.rot : rot, duration: 0.55 + r() * 0.2, ease: "back.out(1.15)" }); }
            tl.fromTo(tg, from, to, tt);
          });
          if (chips) chips.forEach((c) => gsap.set(c.g, { opacity: 0 }));
        } else if (tIn > t0 + 0.02) { gsap.set(g, { opacity: 0 }); tl.set(g, { opacity: 1 }, tIn); }
        // exit
        if (it.out != null) { const to = T(sh, it.out); tl.to(g, { scale: 0, duration: 0.22, ease: "back.in(2)" }, to); tl.set(g, { opacity: 0 }, to + 0.23); }

        // living motion (inner group, looping to the end of the shot)
        const motion = it.motion ?? (it.k === "photo" ? "sway" : it.k === "icon" ? "bob" : "none");
        const start = Math.max(t0, tIn) + (anim !== "none" ? 0.5 : 0) + rnd() * 0.3, A = it.amp ?? 1;
        const loop = (vars, per, from) => { const n = Math.max(1, Math.ceil((t1 - start) / per)); gsap.set(inner, from); tl.to(inner, { ...vars, duration: per, ease: "sine.inOut", yoyo: true, repeat: n, immediateRender: false }, start); };
        if (motion === "bob") { gsap.set(inner, { y: 5 * A }); tl.fromTo(inner, { y: 5 * A }, { y: -5 * A, duration: 0.8 + rnd() * 0.3, ease: "sine.inOut", yoyo: true, repeat: Math.ceil((t1 - start) / 0.9) + 1, immediateRender: false }, start); }
        else if (motion === "sway") { gsap.set(inner, { rotation: -1.6 * A }); tl.fromTo(inner, { rotation: -1.6 * A }, { rotation: 1.6 * A, duration: 1.2 + rnd() * 0.4, ease: "sine.inOut", yoyo: true, repeat: Math.ceil((t1 - start) / 1.3) + 1, immediateRender: false }, start); }
        else if (motion === "flutter") { gsap.set(inner, { rotation: -2.2 * A, skewX: -2 * A }); tl.fromTo(inner, { rotation: -2.2 * A, skewX: -2 * A }, { rotation: 2.2 * A, skewX: 2 * A, duration: 0.26 + rnd() * 0.1, ease: "sine.inOut", yoyo: true, repeat: Math.ceil((t1 - start) / 0.3) + 1, immediateRender: false }, start); }
        else if (motion === "pulse") { gsap.set(inner, { scale: 1 }); tl.fromTo(inner, { scale: 1 }, { scale: 1 + 0.08 * A, duration: 0.45, ease: "sine.inOut", yoyo: true, repeat: Math.ceil((t1 - start) / 0.45) + 1, immediateRender: false }, start); }
        else if (motion === "spin") { tl.fromTo(inner, { rotation: 0 }, { rotation: 360 * (it.dur ? 1 : 1), duration: it.dur ?? 6, ease: "none", repeat: Math.ceil((t1 - start) / (it.dur ?? 6)), immediateRender: false }, start); }
        else if (motion === "float") { gsap.set(inner, { x: -8 * A, y: 6 * A }); tl.fromTo(inner, { x: -8 * A }, { x: 8 * A, duration: 2.3, ease: "sine.inOut", yoyo: true, repeat: Math.ceil((t1 - start) / 2.3) + 1, immediateRender: false }, start); tl.fromTo(inner, { y: 6 * A }, { y: -6 * A, duration: 1.7, ease: "sine.inOut", yoyo: true, repeat: Math.ceil((t1 - start) / 1.7) + 1, immediateRender: false }, start); }
      });

      // ---------- events ----------
      (shot.events || []).forEach((e, ei) => {
        const t = T(sh, e.at), ids = [].concat(e.id || [], e.ids || []).map((id) => sh.items[id]);
        if (e.do === "move") { ids.forEach((r) => tl.to(r.g, { x: e.x ?? r.X, y: e.y ?? r.Y, rotation: e.rot ?? r.rot, scale: e.s ?? r.sc, duration: e.dur ?? 0.6, ease: e.ease || "power2.inOut" }, t)); }
        else if (e.do === "hide") ids.forEach((r) => { tl.to(r.g, { scale: 0, duration: 0.2, ease: "back.in(2)" }, t); tl.set(r.g, { opacity: 0 }, t + 0.21); });
        else if (e.do === "show") ids.forEach((r) => { tl.set(r.g, { opacity: 1 }, t); tl.fromTo(r.g, { scale: 0 }, { scale: r.sc, duration: 0.35, ease: "back.out(2)", immediateRender: false }, t); });
        else if (e.do === "pulse") ids.forEach((r) => tl.fromTo(r.inner, { scale: 1 }, { scale: 1 + (e.amt ?? 0.18), duration: 0.17, ease: "power2.out", yoyo: true, repeat: 1, immediateRender: false }, t));
        else if (e.do === "wiggle") ids.forEach((r) => tl.fromTo(r.inner, { rotation: -7 }, { rotation: 7, duration: 0.07, ease: "none", yoyo: true, repeat: 5, immediateRender: false }, t));
        else if (e.do === "color") ids.forEach((r) => { r.g.querySelectorAll("path,text").forEach((el) => { if (el.getAttribute("fill") && !/url|#000/.test(el.getAttribute("fill"))) tl.set(el, { attr: { fill: tok(e.color, sh.bg) } }, t); }); });
        else if (e.do === "flash") { const fl = mk("rect", sh.layers.fg, { width: 1080, height: 1920, fill: tok(e.color ?? "white", sh.bg), opacity: 0 }); tl.fromTo(fl, { opacity: 0.85 }, { opacity: 0, duration: e.dur ?? 0.35, ease: "power2.out", immediateRender: false }, t); }
        else if (e.do === "confetti") {
          const n = e.n ?? 40, rn = rngf(hash(sh.id) + ei * 977), grp = mk("g", sh.layers.fg, { opacity: 0 }), cols = (e.colors || TH.chips.concat(["a", "b"])).map((c) => tok(c, sh.bg)), S = [];
          for (let k = 0; k < n; k++) { const w = 12 + rn() * 14, h = 18 + rn() * 26, el = mk("path", grp, { d: D(rn() < 0.35 ? [[0, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]] : [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]), fill: cols[Math.floor(rn() * cols.length)] }); const a = -Math.PI / 2 + (rn() - 0.5) * 2.4, v = (e.spread ?? 620) * (0.35 + rn() * 0.75); S.push({ el, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r0: rn() * 360, vr: (rn() - 0.5) * 900, sc: 0.8 + rn() * 0.7 }); }
          const dur = e.dur ?? 1.7, x0 = e.x ?? 540, y0 = e.y ?? 900, gr = e.power ?? 1500;
          const drv = {}; let cp = 0;
          const upd = (p) => { cp = p; const s = p * dur; S.forEach((c) => { const x = x0 + c.vx * s, y = y0 + c.vy * s + 0.5 * gr * s * s; c.el.setAttribute("transform", `translate(${f1(x)} ${f1(y)}) rotate(${f1(c.r0 + c.vr * s)}) scale(${c.sc})`); }); grp.setAttribute("opacity", p >= 1 ? 0 : p > 0.7 ? f1(1 - (p - 0.7) / 0.3) : 1); };
          Object.defineProperty(drv, "p", { get: () => cp, set: upd });
          upd(0); grp.setAttribute("opacity", 0); tl.set(grp, { opacity: 1 }, t); tl.fromTo(drv, { p: 0 }, { p: 1, duration: dur, ease: "none", immediateRender: false }, t);
        }
      });

      // ---------- shot visibility + enter ----------
      const enter = shot.enter ?? "cut", nextEnter = SCENE.shots[si + 1]?.enter ?? "cut";
      if (t0 < 0.02) sh.g.setAttribute("display", "inline"); else tl.set(sh.g, { attr: { display: "inline" } }, t0);
      if (si < SCENE.shots.length - 1) tl.set(sh.g, { attr: { display: "none" } }, t1 + (nextEnter === "cut" ? 0.01 : 0.42));
      if (si > 0 && enter !== "cut") tl.fromTo(sh.g, enter === "slide" ? { x: 1080 } : { y: 1920 }, enter === "slide" ? { x: 0, duration: 0.4, ease: "power3.out", immediateRender: false } : { y: 0, duration: 0.4, ease: "power3.out", immediateRender: false }, t0);
    });
    return { shots: shotEls };
  }

  // ---------- SUBTITLES: white heavy Thai with a dark stroke; a [keyword] turns the theme's accent colour exactly when it is spoken (chars from align.mjs) ----------
  function subtitles(tl, opts = {}) {
    const CAP = window.CAPTIONS || [], TT = window.TTS_TIMING || {}, CH = TT.chars || [], root = document.getElementById("captions"), KEY = opts.gold ?? (window.VX_THEMES?.[window.VX_SCENE?.theme]?.sub || "#ffd23f");
    const vars = (() => { try { return window.__hyperframes?.getVariables?.() || {}; } catch { return {}; } })();
    if (vars.subtitles === false) root.style.display = "none";
    const seg = new Intl.Segmenter("th", { granularity: "word" });
    const tokens = (s) => { const out = []; for (const { segment, isWordLike } of seg.segment(s)) { if (!isWordLike && segment.trim() && out.length && out[out.length - 1].trim()) out[out.length - 1] += segment; else out.push(segment); } return out; };
    CAP.forEach((c, i) => {
      const plain = [], kw = []; let inK = false;
      for (const ch of String(c.sub ?? c.text)) { if (ch === "[") inK = true; else if (ch === "]") inK = false; else { plain.push(ch); kw.push(inK); } }
      const times = c.sub == null && CH[i] && CH[i].length === plain.length ? CH[i] : plain.map((_, k) => c.start + (k / Math.max(1, plain.length)) * Math.max(0.3, c.end - c.start - 0.25));
      const el = document.createElement("div"); el.className = "cap"; el.id = `cap-${i}`;
      const line = document.createElement("span"); line.className = "line"; let idx = 0;
      for (const segment of tokens(plain.join(""))) {
        const w = document.createElement("span"), n = [...segment].length, isK = kw.slice(idx, idx + n).some(Boolean);
        w.className = "w" + (isK ? " k" : ""); w.textContent = segment; line.appendChild(w);
        if (isK) { const tk = Math.max(c.start, times[idx] - 0.03); tl.set(w, { color: KEY }, tk); tl.fromTo(w, { scale: 1 }, { scale: 1.14, duration: 0.12, ease: "power2.out", yoyo: true, repeat: 1, immediateRender: false }, tk); }
        idx += n;
      }
      el.appendChild(line); root.appendChild(el);
      tl.fromTo(el, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.18, ease: "power2.out" }, c.start);
      tl.set(el, { opacity: 0 }, c.end + (c.hold ?? 0.12));
    });
  }
  window.VX = { version: 1, build, subtitles, tw };
})();
// genhaha:529e22854d2a
