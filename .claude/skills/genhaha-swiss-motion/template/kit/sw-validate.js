// sw-validate.js — swiss-motion data checks, IN THE PAGE (MCP: an error becomes the red card in preview_frame) and in node (scripts/sync.mjs, check.mjs).
//   SWV.catalog()                        every valid name, read from the loaded kit (scene types, shapes, palettes, motions, colours)
//   SWV.validate(SCENE, caps, shotIds)   → [{ level: "error"|"warn", path, msg, fix }]  names with "did you mean", missing fields, spoken-word time specs,
//                                          text outside the safe area (y 250-1520, nothing right of x 960 below y 900, text above the subtitle lane y 1345), text over text
//   SWV.expand(SCENE, shotIds, caps)     → scene for SW.build (shots object → array in section order); merges SCENE.lines into caps
// Form: const SCENE = { palette, motion, grid, caption, lines: { <key>: { cap, en, hi } }, shots: { <shotId>: { type, motion?, kicker?, at?, …type fields } } }
(function (K) {
  const TOP_KEYS = ["palette", "motion", "grid", "seed", "caption", "lines", "shots", "title", "note"];
  const COMMON = ["type", "motion", "at", "subs", "dur", "note"];
  const PIECE_KEYS = ["shape", "box", "rect", "at", "label", "labelPos", "labelSize", "col", "cols", "rows", "value", "values", "track", "th", "dir", "on", "dim", "count", "hi", "text", "size", "weight", "align", "display", "x", "corner", "gap", "cycles", "fill"];
  const CAP_KEYS = ["show", "en", "max", "size"];
  const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/u;
  const SAFE = { top: 250, bottom: 1520, content: 1345, right: 960, rightFromY: 900 };
  const near = (v, list) => K.nearName(v, list);

  function catalog() {
    const T = K.TYPES || {}, S = K.SHAPES || {};
    return {
      types: Object.fromEntries(Object.entries(T).map(([k, v]) => [k, { fields: ["kicker", ...v.keys.filter((x) => x !== "kicker")], required: v.required, atRoles: v.roles.filter((r) => r !== "top") }])),
      shapes: Object.fromEntries(Object.entries(S).map(([k, v]) => [k, `${v.kind}: ${v.params}`])),
      palettes: Object.keys(K.PALETTES || {}), motions: Object.fromEntries(Object.entries(K.MOTIONS || {}).map(([k, v]) => [k, v.desc])), colors: K.COLORS || [],
      grid: { columns: 6, columnWidth: K.GRID.colW, gutter: K.GRID.gut, x: [K.GRID.x0, K.GRID.right], rows: K.GRID.rows, rowHeight: K.GRID.rowH, firstRowY: K.GRID.y0, box: "[col 0-5, row 0-13, cols, rows]", subtitleLane: [K.GRID.subRule, 1500] },
      topKeys: TOP_KEYS, shotKeys: COMMON, pieceKeys: PIECE_KEYS,
      timeSpec: "number = s from shot start | \"@key\" | \"@key:word\" | \"@key.end\" | \"end-0.4\" | \"40%\" | any + \"+0.3\"",
    };
  }
  const shotList = (S, shotIds) => {
    if (Array.isArray(S.shots)) return S.shots.map((s, i) => ({ ...s, id: s.id || `s${i + 1}` }));
    const o = S.shots || {}, ids = shotIds && shotIds.length ? shotIds : Object.keys(o);
    return ids.map((id) => ({ ...(o[id] || {}), id }));
  };
  const plain = (t) => String(t || "").replace(/[\[\]]/g, "");
  const strings = (v, out = []) => { if (typeof v === "string") out.push(v); else if (Array.isArray(v)) v.forEach((x) => strings(x, out)); else if (v && typeof v === "object") Object.values(v).forEach((x) => strings(x, out)); return out; };
  const inter = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

  function validate(S, caps, shotIds) {
    const C = catalog(), out = [], E = (p, msg, fix) => out.push({ level: "error", path: p, msg, fix }), Wn = (p, msg, fix) => out.push({ level: "warn", path: p, msg, fix });
    if (!S || typeof S !== "object") { E("SCENE", "no data", "const SCENE = { palette: \"paper\", shots: { <shotId>: { type: \"number\", value: \"42\", label: \"…\" } } };"); return out; }
    if (!S.shots || (Array.isArray(S.shots) ? !S.shots.length : !Object.keys(S.shots).length)) { E("shots", "no shots", "shots: { <shotId>: { type: \"statement\", lines: [\"…\"] }, … } — one entry per script shot"); return out; }
    const keys = new Map((caps || []).map((c) => [c.key, plain(c.text)]));
    const enumCheck = (p, v, list, what) => { if (v != null && !list.includes(v)) { const n = near(v, list); E(p, `unknown ${what} "${v}"${n ? ` — did you mean "${n}"?` : ""}`, `use one of: ${list.join(", ")}`); return false; } return true; };
    const timeCheck = (p, v) => {
      if (v == null || typeof v === "number") return;
      if (typeof v !== "string") return E(p, "time must be a number or a string", "1.2 · \"@key\" · \"@key:word\" · \"@key.end\" · \"end-0.4\" · \"40%\"");
      if (v[0] !== "@") { if (!/^(start|end|\d+(\.\d+)?%?|\d*\.\d+)?([+-]\d*\.?\d+)?$/.test(v.trim()) || !v.trim()) E(p, `bad time "${v}"`, C.timeSpec); return; }
      const m = v.slice(1).replace(/[+-]\d*\.?\d+$/, "").replace(/\.end$/, ""), [k, w] = m.split(":");
      if (keys.size && !keys.has(k)) E(p, `no script line with key "${k}"`, `keys: ${[...keys.keys()].join(", ")}`);
      else if (w && keys.size && !keys.get(k).includes(w)) E(p, `"${w}" is not in line ${k} ("${keys.get(k)}")`, "copy a word exactly as written in that line");
    };
    for (const k of Object.keys(S)) if (!TOP_KEYS.includes(k)) Wn(k, `unknown scene key "${k}" (ignored)${near(k, TOP_KEYS) ? ` — did you mean "${near(k, TOP_KEYS)}"?` : ""}`, `scene keys: ${TOP_KEYS.join(", ")}`);
    enumCheck("palette", S.palette, C.palettes, "palette"); enumCheck("motion", S.motion, Object.keys(C.motions), "motion");
    if (S.caption) { if (typeof S.caption !== "object") E("caption", "caption must be an object", "caption: { show: true, en: true, max: 26 }"); else for (const k of Object.keys(S.caption)) if (!CAP_KEYS.includes(k)) Wn(`caption.${k}`, `unknown caption key "${k}" (ignored)`, `caption keys: ${CAP_KEYS.join(", ")}`); }
    if (!Array.isArray(S.shots) && shotIds) {
      for (const id of Object.keys(S.shots)) if (!shotIds.includes(id)) E(`shots.${id}`, `no script shot "${id}"${near(id, shotIds) ? ` — did you mean "${near(id, shotIds)}"?` : ""}`, `shot ids: ${shotIds.join(", ")}`);
      for (const id of shotIds) if (!S.shots[id]) E(`shots.${id}`, "no data for this shot → empty frame", `add shots.${id}: { type: "statement", lines: ["…"] }`);
    }
    if (S.lines) for (const [k, l] of Object.entries(S.lines)) {
      if (keys.size && !keys.has(k)) { E(`lines.${k}`, `no script line with key "${k}"${near(k, [...keys.keys()]) ? ` — did you mean "${near(k, [...keys.keys()])}"?` : ""}`, `keys: ${[...keys.keys()].join(", ")}`); continue; }
      if (l && l.cap) [].concat(l.cap).forEach((c, j) => { const spoken = Array.isArray(c) ? c[1] : c; if (keys.size && typeof spoken === "string" && !keys.get(k).includes(spoken.split(/\s+/)[0])) Wn(`lines.${k}.cap[${j}]`, `phrase "${spoken}" not found in line ${k}`, "cap phrases must be words from the spoken line, in order; for digits use [\"6,000\", \"หกพัน\"]"); });
      for (const t of strings(l)) if (EMOJI.test(t)) E(`lines.${k}`, "emoji in a subtitle", "no emoji: write the word");
    }
    const tallies = [];
    shotList(S, shotIds).forEach((sh) => {
      const P = Array.isArray(S.shots) ? `shots[${sh.id}]` : `shots.${sh.id}`, T = (K.TYPES || {})[sh.type];
      if (sh.type == null) return E(`${P}.type`, "every shot needs a type", `type: ${Object.keys(C.types).join(" | ")}`);
      if (!T) return E(`${P}.type`, `unknown scene type "${sh.type}"${near(sh.type, Object.keys(C.types)) ? ` — did you mean "${near(sh.type, Object.keys(C.types))}"?` : ""}`, `use one of: ${Object.keys(C.types).join(", ")}`);
      const allowed = [...COMMON, ...T.keys];
      for (const k of Object.keys(sh)) if (k !== "id" && !allowed.includes(k)) Wn(`${P}.${k}`, `unknown key "${k}" for type ${sh.type} (ignored)${near(k, allowed) ? ` — did you mean "${near(k, allowed)}"?` : ""}`, `keys for ${sh.type}: ${allowed.join(", ")}`);
      for (const r of T.required) if (sh[r] == null || sh[r] === "") E(`${P}.${r}`, `type ${sh.type} needs "${r}"`, `${sh.type}: ${T.keys.join(", ")}`);
      enumCheck(`${P}.motion`, sh.motion, Object.keys(C.motions), "motion");
      if (sh.at != null) {
        if (typeof sh.at !== "object" || Array.isArray(sh.at)) E(`${P}.at`, "at must be an object { <part>: time }", `at: { value: "@${(caps && caps[0] && caps[0].key) || "e1"}:word" } — parts: ${T.roles.filter((r) => r !== "top").join(", ")}`);
        else for (const [r, v] of Object.entries(sh.at)) { if (!T.roles.includes(r)) E(`${P}.at.${r}`, `type ${sh.type} has no part "${r}"${near(r, T.roles) ? ` — did you mean "${near(r, T.roles)}"?` : ""}`, `parts: ${T.roles.filter((x) => x !== "top").join(", ")}`); timeCheck(`${P}.at.${r}`, v); }
      }
      for (const t of strings(sh)) if (EMOJI.test(t)) { E(P, "emoji in text", "no emoji: write the word or draw a piece (shape)"); break; }
      // field shapes
      const arr = (k, min, max, what) => { const v = sh[k]; if (v == null) return null; if (!Array.isArray(v)) { E(`${P}.${k}`, `${k} must be a list`, what); return null; } if (v.length < min || v.length > max) E(`${P}.${k}`, `${k} needs ${min}-${max} entries (got ${v.length})`, what); return v; };
      if (sh.type === "statement") { const l = arr("lines", 1, 5, "lines: [\"first line\", \"second line\"] (1-5 short lines)"); if (l) l.forEach((x, i) => { if (typeof x !== "string") E(`${P}.lines[${i}]`, "a line must be a string", "lines: [\"…\"]"); }); if (sh.hi != null) [].concat(sh.hi).forEach((n, i) => { if (!Number.isInteger(n) || n < 0 || (l && n >= l.length)) E(`${P}.hi`, `hi ${n} is not a line index (0-${(l || []).length - 1})`, "hi: [1] = the second line"); }); if (sh.mark != null) enumCheck(`${P}.mark`, sh.mark, ["color", "block"], "mark"); }
      if (sh.type === "timeline") { const m = arr("marks", 2, 6, "marks: [{ t: \"1999\", label: \"…\", sub: \"…\" }] (2-6)"); if (m) m.forEach((x, i) => { if (!x || typeof x !== "object" || x.label == null) E(`${P}.marks[${i}]`, "each mark needs a label", "{ t: \"1999\", label: \"…\" }"); }); }
      if (sh.type === "list") { const m = arr("items", 2, 5, "items: [{ label: \"…\", sub: \"…\" }] (2-5)"); if (m) m.forEach((x, i) => { if (!x || typeof x !== "object" || x.label == null) E(`${P}.items[${i}]`, "each item needs a label", "{ label: \"…\", sub: \"…\" }"); }); }
      if (sh.type === "bars") { const m = arr("items", 2, 7, "items: [{ label: \"…\", value: 12 }] (2-7)"); if (m) m.forEach((x, i) => { if (!x || typeof x !== "object" || x.label == null) E(`${P}.items[${i}]`, "each item needs a label", "{ label: \"…\", value: 12 }"); else if (typeof x.value !== "number" || !isFinite(x.value)) E(`${P}.items[${i}].value`, "value must be a number", "value: 12 (use text: \"12 m\" to show something else)"); }); }
      if (sh.type === "compare") for (const s of ["a", "b"]) { const o = sh[s]; if (o == null) continue; if (typeof o !== "object" || Array.isArray(o)) E(`${P}.${s}`, "a side is an object", `${s}: { label: "…", value: "40", unit: "%" }`); else if (o.value == null || o.label == null) E(`${P}.${s}`, "a side needs label and value", `${s}: { label: "…", value: "40" }`); }
      if (sh.type === "diagram") {
        const m = arr("pieces", 1, 12, "pieces: [{ shape: \"ring\", box: [0, 2, 3, 4], value: 0.4 }] (1-12)");
        if (m) m.forEach((p, i) => {
          const Q = `${P}.pieces[${i}]`; if (!p || typeof p !== "object" || Array.isArray(p)) return E(Q, "a piece is an object", "{ shape: \"ring\", box: [0, 2, 3, 4], value: 0.4 }");
          for (const k of Object.keys(p)) if (!PIECE_KEYS.includes(k)) Wn(`${Q}.${k}`, `unknown piece key "${k}" (ignored)${near(k, PIECE_KEYS) ? ` — did you mean "${near(k, PIECE_KEYS)}"?` : ""}`, `piece keys: ${PIECE_KEYS.join(", ")}`);
          if (!p.shape) E(`${Q}.shape`, "a piece needs a shape", `shape: ${Object.keys(C.shapes).join(" | ")}`); else enumCheck(`${Q}.shape`, p.shape, Object.keys(C.shapes), "shape");
          if (p.box != null && !(Array.isArray(p.box) && p.box.length >= 2 && p.box.length <= 4 && p.box.every((n) => typeof n === "number"))) E(`${Q}.box`, "box must be [col, row, cols, rows]", "box: [0, 2, 3, 4]");
          if (p.box == null && p.rect == null) E(`${Q}.box`, "a piece needs a box on the grid", "box: [col 0-5, row 0-13, cols, rows]");
          if (p.box && Array.isArray(p.box) && (p.box[0] < 0 || p.box[0] > 5 || p.box[1] < 0 || p.box[1] > 13)) E(`${Q}.box`, `box ${JSON.stringify(p.box)} starts outside the grid (col 0-5, row 0-13)`, "box: [col 0-5, row 0-13, cols, rows]");
          if (p.rect != null && !(Array.isArray(p.rect) && p.rect.length === 4 && p.rect.every((n) => typeof n === "number"))) E(`${Q}.rect`, "rect must be [x, y, w, h] in pixels", "rect: [72, 400, 400, 300]");
          if (p.shape === "text" && (p.text == null || p.text === "")) E(`${Q}.text`, "a text piece needs text", "{ shape: \"text\", text: \"…\", box: [0, 2, 6, 2] }");
          timeCheck(`${Q}.at`, p.at);
        });
      }
      if (sh.type === "number") {
        if (sh.piece != null) { const p = sh.piece; if (typeof p !== "object" || Array.isArray(p)) E(`${P}.piece`, "piece is an object", "piece: { shape: \"ring\", value: 0.4 }"); else { enumCheck(`${P}.piece.shape`, p.shape, Object.keys(C.shapes), "shape"); if (!p.shape) E(`${P}.piece.shape`, "a piece needs a shape", `shape: ${Object.keys(C.shapes).join(" | ")}`); } }
      }
      // colours named anywhere
      const colourOf = (o, Q) => { if (o && typeof o === "object") { if (o.col != null) enumCheck(`${Q}.col`, o.col, C.colors, "colour"); if (o.dim != null) enumCheck(`${Q}.dim`, o.dim, C.colors, "colour"); if (Array.isArray(o.cols) && typeof o.cols[0] === "string") o.cols.forEach((c, i) => enumCheck(`${Q}.cols[${i}]`, c, C.colors, "colour")); } };
      colourOf(sh.piece, `${P}.piece`); (sh.pieces || []).forEach((p, i) => colourOf(p, `${P}.pieces[${i}]`));
      // layout: line breaks, room, safe area, overlaps
      const r = K.layoutShot(sh);
      for (const i of r.issues) { const q = `${P}.${i.role}`; if (i.level === "warn") Wn(q, i.msg, i.fix); else E(q, i.msg, i.fix); }
      const texts = r.els.filter((e) => e.kind === "text"), pieces = r.els.filter((e) => e.kind === "shape");
      for (const e of texts) {
        const b = e.box, q = `${P}.${e.role}`, label = `"${e.lines[0].slice(0, 22)}"`;
        if (b.y < SAFE.top || b.y + b.h > SAFE.bottom) E(q, `text ${label} (y ${Math.round(b.y)}-${Math.round(b.y + b.h)}) leaves the safe area y ${SAFE.top}-${SAFE.bottom}`, "keep text between y 250 and 1520");
        else if (b.y + b.h > SAFE.content && sh.subs !== false) E(q, `text ${label} (bottom y ${Math.round(b.y + b.h)}) sits in the subtitle lane (y 1356-1500)`, "end the picture area at y 1340 (box rows 0-13) or set subs: false");
        if (b.x + b.w > SAFE.right + 1 && b.y + b.h > SAFE.rightFromY) E(q, `text ${label} reaches x ${Math.round(b.x + b.w)} below y ${SAFE.rightFromY} (app buttons)`, "keep text left of x 960");
        if (b.x < 40) E(q, `text ${label} starts at x ${Math.round(b.x)}`, "keep text inside the grid, x 72-960");
      }
      for (const e of pieces) { const b = e.box; if (b.x < -2 || b.y < 0 || b.x + b.w > 1082 || b.y + b.h > 1922) E(`${P}.${e.role}`, `piece ${e.shape} is off the 1080x1920 frame`, "use box: [col, row, cols, rows] inside the grid"); else if (b.y + b.h > SAFE.content + 4 && sh.subs !== false) Wn(`${P}.${e.role}`, `piece ${e.shape} reaches y ${Math.round(b.y + b.h)} (subtitle lane starts at 1356)`, "end pieces at row 13 (y 1340) so they do not touch the subtitle"); }
      for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
        const a = texts[i], b = texts[j]; if (a.role === b.role && a.g === b.g) continue;
        const ov = inter(a.box, b.box), sm = Math.min(a.box.w * a.box.h, b.box.w * b.box.h);
        if (sm > 0 && ov / sm > 0.12) E(`${P}.${b.role}`, `text "${b.lines[0].slice(0, 18)}" overlaps text "${a.lines[0].slice(0, 18)}" (${Math.round((ov / sm) * 100)}% of the smaller box)`, "move one to another row, shorten it, or give the box more space");
      }
      tallies.push({ id: sh.id, texts: texts.length, pieces: pieces.length });
    });
    return out;
  }

  // SCENE → scene for SW.build; merges per-line subtitle data into window.CAPTIONS (the platform keeps only t/key/sfx/pause per line); [word] = accent colour
  function expand(S, shotIds, caps) {
    const lines = S.lines || {};
    (caps || []).forEach((c) => {
      const l = lines[c.key] || {};
      const br = [...String(c.text || "").matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]);
      for (const f of ["cap", "en"]) if (l[f] != null) c[f] = l[f];
      const hi = [].concat(c.hi || [], l.hi || [], br); if (hi.length) c.hi = [...new Set(hi)];
    });
    const { lines: _l, shots: _s, ...rest } = S;
    return { ...rest, shots: shotList(S, shotIds) };
  }
  const api = { catalog, validate, expand };
  if (typeof window !== "undefined") window.SWV = api;
})((typeof window !== "undefined" ? (window.SWK = window.SWK || {}) : {}));
// genhaha:f20b33ea5eae
