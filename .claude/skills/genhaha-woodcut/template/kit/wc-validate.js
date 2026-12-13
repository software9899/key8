// wc-validate.js — woodcut data checks, IN THE PAGE (MCP: an error becomes the red card in preview_frame) and in node (skill: lint / check / catalog / sync).
//   WCV.catalog()                        every valid name, read from the loaded kit (palettes, pieces, scene types, cameras)
//   WCV.validate(SCENE, caps, shotIds)   -> [{ level: "error" | "warn", path, msg, fix }]   (never throws)
//   WCV.expand(SCENE, shotIds, caps)     -> scene for WC.build (shots object -> array in section order); merges SCENE.lines into caps
// Form: const SCENE = { palette, seed, caption, lines: { <key>: { cap, en, hi } }, shots: { <shotId>: { type, …type params, cam, pieces: [ { draw | text, … } ] } } }
(function (K) {
  const TOP_KEYS = ["palette", "seed", "caption", "lines", "shots", "title", "note"];
  const SHOT_COMMON = ["type", "cam", "pieces", "title", "titleY", "titleSize", "subs", "dur", "note"];
  const ITEM_COMMON = ["draw", "x", "y", "s", "flip", "at", "z", "note"];
  const TEXT_KEYS = ["text", "x", "y", "size", "align", "color", "weight", "reg", "at", "maxW", "z", "note"];
  const NUM = ["x", "y", "s", "z", "size", "weight", "maxW", "dur", "titleY", "titleSize", "horizon", "sx", "sy", "amp"];
  const SAFE = { top: 250, bottom: 1300, hardBottom: 1520, right: 960, rightFromY: 900 };
  const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/u;
  const COLORS = ["cut", "accent", "block"];
  const isPt = (p) => Array.isArray(p) && p.length === 2 && p.every((v) => typeof v === "number" && isFinite(v));
  const plain = (t) => String(t || "").replace(/[\[\]]/g, "");
  const near = (v, list) => {
    let best = null, bd = 1e9; const a = String(v);
    for (const b of list) { const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) dp[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); const d = dp[a.length][b.length]; if (d < bd) { bd = d; best = b; } }
    return bd <= Math.max(2, a.length / 2) ? best : null;
  };
  const pieceKeys = (name) => Object.keys((K.PIECES[name] || {}).p || {});

  function catalog() {
    return {
      palettes: Object.fromEntries(Object.entries(K.PALETTES || {}).map(([k, v]) => [k, v.note])),
      pieces: Object.fromEntries(Object.entries(K.PIECES || {}).map(([k, v]) => [k, `z ${v.z}${Object.keys(v.p || {}).length ? " · " + Object.entries(v.p).map(([a, t]) => (Array.isArray(t) ? `${a}: ${t.join("|")}` : t === "b" ? `${a}: true|false` : a)).join(", ") : ""} — ${v.doc}`])),
      types: Object.fromEntries(Object.entries(K.TYPES || {}).map(([k, v]) => [k, `${Object.entries(v.p || {}).map(([a, t]) => (Array.isArray(t) ? `${a}: ${t.join("|")}` : a)).join(", ") || "(none)"} — ${v.doc}`])),
      cams: Object.fromEntries(Object.entries(K.CAMS || {}).map(([k, v]) => [k, v.note])),
      itemKeys: [...ITEM_COMMON, "…the piece's own parameters"], textKeys: TEXT_KEYS, shotKeys: SHOT_COMMON, topKeys: TOP_KEYS,
      timeSpec: "number = s from shot start | \"@key\" | \"@key:word\" | \"@key.end\" | \"end-0.4\" | \"40%\" | any + \"+0.3\"",
    };
  }

  function validate(S, caps, shotIds) {
    const C = catalog(), out = [], E = (p, msg, fix) => out.push({ level: "error", path: p, msg, fix }), Wn = (p, msg, fix) => out.push({ level: "warn", path: p, msg, fix });
    if (!S || typeof S !== "object") { E("SCENE", "no data", "const SCENE = { palette: \"ink\", shots: { <shotId>: { type: \"landscape\", pieces: [ … ] } } };"); return out; }
    if (!S.shots || (Array.isArray(S.shots) ? !S.shots.length : !Object.keys(S.shots).length)) { E("shots", "no shots", "shots: { <shotId>: { type: \"landscape\", sky: \"moon\", ground: \"hills\" }, … } — one entry per script shot"); return out; }
    const fnAt = (v, path, d = 0) => { if (typeof v === "function") return path; if (d < 8 && v && typeof v === "object") for (const [k, x] of Object.entries(v)) { const r = fnAt(x, `${path}.${k}`, d + 1); if (r) return r; } return null; };
    const bad = fnAt(S, "SCENE"); if (bad) { E(bad, "a function in the data", "scenes_js is data only: names, numbers, strings, lists and objects — no functions or =>"); return out; }
    const keys = new Map((caps || []).map((c) => [c.key, plain(c.text)]));
    const enumCheck = (p, v, list, what) => { if (v != null && !list.includes(v)) { const n = near(v, list); E(p, `unknown ${what} "${v}"`, `use one of: ${list.join(", ")}${n ? ` (did you mean "${n}"?)` : ""}`); return false; } return true; };
    const timeCheck = (p, v) => {
      if (v == null || typeof v === "number") return;
      if (typeof v !== "string") return E(p, "time must be a number or a string", "1.2 · \"@key\" · \"@key:word\" · \"@key.end\" · \"end-0.4\" · \"40%\"");
      if (v[0] !== "@") { if (!/^(start|end|\d+(\.\d+)?%?|\d*\.\d+)?([+-]\d*\.?\d+)?$/.test(v.trim()) || !v.trim()) E(p, `bad time "${v}"`, C.timeSpec); return; }
      const m = v.slice(1).replace(/[+-]\d*\.?\d+$/, "").replace(/\.end$/, ""), [k, w] = m.split(":");
      if (!keys.has(k)) E(p, `no script line with key "${k}"`, `keys: ${[...keys.keys()].join(", ")}`);
      else if (w && !keys.get(k).includes(w)) E(p, `"${w}" is not in line ${k} ("${keys.get(k)}")`, "copy a word exactly as written in that line");
    };
    for (const k of Object.keys(S)) if (!TOP_KEYS.includes(k)) Wn(k, `unknown scene key "${k}" (ignored)`, near(k, TOP_KEYS) ? `did you mean "${near(k, TOP_KEYS)}"?` : `scene keys: ${TOP_KEYS.join(", ")}`);
    enumCheck("palette", S.palette, Object.keys(C.palettes), "palette");
    if (S.seed != null && typeof S.seed !== "number") E("seed", "seed must be a number", "seed: 7");
    if (S.caption && S.caption.y != null && (S.caption.y < 1330 || S.caption.y > 1460)) E("caption.y", `subtitle y ${S.caption.y} is outside the paper margin`, "keep caption.y between 1330 and 1460 (default 1372)");
    if (!Array.isArray(S.shots) && shotIds) {
      for (const id of Object.keys(S.shots)) if (!shotIds.includes(id)) E(`shots.${id}`, `no script shot "${id}"`, `shot ids: ${shotIds.join(", ")}`);
      for (const id of shotIds) if (!S.shots[id]) Wn(`shots.${id}`, "no data for this shot → empty plate", `add shots.${id}`);
    }
    if (S.lines) for (const [k, l] of Object.entries(S.lines)) {
      if (!keys.has(k)) { E(`lines.${k}`, `no script line with key "${k}"`, `keys: ${[...keys.keys()].join(", ")}`); continue; }
      if (l && l.cap) [].concat(l.cap).forEach((c, j) => { const spoken = Array.isArray(c) ? c[1] : c; if (typeof spoken === "string" && !keys.get(k).includes(spoken.split(/\s+/)[0])) Wn(`lines.${k}.cap[${j}]`, `phrase "${spoken}" not found in line ${k}`, "cap items are the spoken words in order; [\"shown\", \"as spoken\"] to show digits"); });
      for (const t of [].concat((l && l.cap) || []).flat()) if (EMOJI.test(String(t))) E(`lines.${k}.cap`, "emoji in a subtitle", "no emoji: the font has none (they render as boxes)");
    }
    const shotList = Array.isArray(S.shots) ? S.shots.map((s, i) => ({ ...s, id: s.id || `s${i + 1}` })) : (shotIds && shotIds.length ? shotIds : Object.keys(S.shots)).map((id) => ({ ...(S.shots[id] || {}), id }));

    // camera reach: the camera scales / shifts the whole plate around the block centre, so carved text must stay safe at the worst moment of the move
    const camExt = (cam) => {
      const c = typeof cam === "string" ? K.CAMS[cam] : cam && typeof cam === "object" ? cam : K.CAMS.drift; if (!c) return { S: 1, dx: 0, dy: 0 };
      const S = Math.max(...(c.s || [1, 1])), dx = Math.max(...(c.x || [0, 0]).map(Math.abs), c.par ? 80 : 0, c.shake ? 16 : 0), dy = Math.max(...(c.y || [0, 0]).map(Math.abs), c.shake ? 10 : 0);
      return { S, dx, dy };
    };
    // one text box on the plate: fitted like the engine does (shrink to maxW), moved by the camera, then inside the safe area
    const textBox = (Q, o, cam) => {
      const sz = o.size ?? 84, x = o.x ?? 540, y = o.y ?? 700, maxW = o.maxW ?? 860, ls = String(o.text).split("\n"), { S, dx, dy } = camExt(cam);
      let size = sz; const wid = Math.max(...ls.map((l) => K.textW(l, sz)));
      if (wid > maxW) { size = sz * (maxW / wid); if (size < sz * 0.75) Wn(`${Q}.text`, `"${ls.find((l) => K.textW(l, sz) === wid).slice(0, 18)}…" is too wide for size ${sz} (it will shrink to ${Math.round(size)})`, "shorten the line, add \\n, or lower size"); if (size < 34) E(`${Q}.text`, `text would shrink below 34 px`, "break it into more lines with \\n"); }
      const w = Math.min(wid, maxW), al = o.align || "center", x0 = al === "left" ? x : al === "right" ? x - w : x - w / 2, x1 = x0 + w, top = y - size * 0.95, bot = y + size * 0.3 + (ls.length - 1) * size * 1.18;
      const cx = (v) => 540 + (v - 540) * S, cy = (v) => 765 + (v - 765) * S, cam1 = S > 1 || dx || dy ? ` at the worst moment of cam "${typeof cam === "string" ? cam : "custom"}"` : "";
      const T1 = cy(top) - dy, B1 = cy(bot) + dy, X0 = cx(x0) - dx, X1 = cx(x1) + dx;
      if (T1 < SAFE.top) E(`${Q}.y`, `text "${ls[0].slice(0, 16)}" (y ${y}, size ${sz}) rises to y ${Math.round(T1)}${cam1}, above the safe area y ${SAFE.top}`, `move it down to about y ${Math.ceil(y + (SAFE.top - T1) / S) + 4} or more, use a smaller size, or a calmer cam (still, drift)`);
      if (B1 > SAFE.bottom) E(`${Q}.y`, `text "${ls[ls.length - 1].slice(0, 16)}" (y ${y}, size ${sz}) reaches y ${Math.round(B1)}${cam1}, past the printed block (y ${SAFE.bottom}) where the subtitle sits (safe area y ${SAFE.top}-${SAFE.hardBottom})`, "move it up, lower size, or use cam still / drift");
      if (B1 > SAFE.rightFromY && X1 > SAFE.right) E(`${Q}.x`, `text runs to x ${Math.round(X1)}${cam1} below y ${SAFE.rightFromY} (phone buttons: nothing right of x ${SAFE.right})`, "centre it (x 540), make it smaller, or move it left / up");
      if (X0 < 60) E(`${Q}.x`, `text starts at x ${Math.round(X0)}${cam1}`, "x ≥ 60: shorten the line or use cam still");
    };
    const checkItem = (Q, it, sh) => {
      if (!it || typeof it !== "object" || Array.isArray(it)) return E(Q, "an item must be an object", "{ draw: \"pine\", x: 300, y: 1000, s: 1.2 } or { text: \"…\", x: 540, y: 500, size: 120 }");
      const kinds = ["draw", "text"].filter((k) => it[k] != null);
      if (kinds.length !== 1) return E(Q, kinds.length ? "item has draw + text — use exactly one" : "item needs draw or text", "{ draw: \"<piece>\", x, y, s } | { text: \"…\", x, y, size }");
      for (const k of NUM) if (it[k] != null && (typeof it[k] !== "number" || !isFinite(it[k]))) E(`${Q}.${k}`, `${k} must be a number`, `${k}: 540`);
      timeCheck(`${Q}.at`, it.at);
      const x = it.x ?? 540, y = it.y ?? (it.draw ? 900 : 700);
      if (x < -200 || x > 1280 || y < -200 || y > 2120) E(Q, `position (${x}, ${y}) is far off the 1080×1920 sheet`, "x 0–1080, y 150–1290 for the picture");
      if (it.text != null) {
        for (const k of Object.keys(it)) if (!TEXT_KEYS.includes(k)) Wn(`${Q}.${k}`, `unknown text key "${k}" (ignored)`, near(k, TEXT_KEYS) ? `did you mean "${near(k, TEXT_KEYS)}"?` : `text keys: ${TEXT_KEYS.join(", ")}`);
        if (typeof it.text !== "string" || !it.text.trim()) return E(`${Q}.text`, "text must be a non-empty string", "text: \"บ้านร้าง\"");
        if (EMOJI.test(it.text)) E(`${Q}.text`, "emoji in carved text", "no emoji: write the word, or place a piece");
        enumCheck(`${Q}.color`, it.color, COLORS, "colour"); enumCheck(`${Q}.align`, it.align, ["center", "left", "right"], "align");
        if (it.size != null && (it.size < 28 || it.size > 260)) E(`${Q}.size`, `text size ${it.size} out of range`, "size 40–230 (titles 130–190, labels 44–60)");
        textBox(Q, it, sh.cam);
      } else {
        const P = K.PIECES[it.draw];
        if (!enumCheck(`${Q}.draw`, it.draw, Object.keys(K.PIECES), "piece")) return;
        const ok = [...ITEM_COMMON, ...Object.keys(P.p || {})];
        for (const k of Object.keys(it)) if (!ok.includes(k)) Wn(`${Q}.${k}`, `unknown key "${k}" for piece "${it.draw}" (ignored)`, near(k, ok) ? `did you mean "${near(k, ok)}"?` : `${it.draw} keys: ${ok.join(", ")}`);
        if (it.s != null && (it.s <= 0 || it.s > 8)) E(`${Q}.s`, `scale ${it.s} out of range`, "s between 0.3 and 4 (1 ≈ 300 px tall)");
        if (it.flip != null && typeof it.flip !== "boolean") E(`${Q}.flip`, "flip must be true or false", "flip: true");
        for (const [k, t] of Object.entries(P.p || {})) {
          const v = it[k]; if (v == null) continue;
          if (Array.isArray(t)) enumCheck(`${Q}.${k}`, v, t, k);
          else if (t === "n" && (typeof v !== "number" || !isFinite(v))) E(`${Q}.${k}`, `${k} must be a number`, `${k}: 1`);
          else if (t === "b" && typeof v !== "boolean") E(`${Q}.${k}`, `${k} must be true or false`, `${k}: true`);
          else if (t === "pts" && !(Array.isArray(v) && v.length > 1 && v.every(isPt))) E(`${Q}.${k}`, `${k} must be [[x, y], [x, y], …]`, `${k}: [[300, 900], [540, 700]]`);
        }
      }
    };

    shotList.forEach((sh) => {
      const P = Array.isArray(S.shots) ? `shots[${sh.id}]` : `shots.${sh.id}`, type = sh.type || "free", TY = K.TYPES[type];
      if (!enumCheck(`${P}.type`, sh.type, Object.keys(K.TYPES), "scene type")) return;
      const ok = [...SHOT_COMMON, ...Object.keys((TY && TY.p) || {})];
      for (const k of Object.keys(sh)) if (k !== "id" && !ok.includes(k)) Wn(`${P}.${k}`, `unknown shot key "${k}" for type "${type}" (ignored)`, near(k, ok) ? `did you mean "${near(k, ok)}"?` : `${type} keys: ${ok.join(", ")}`);
      for (const k of NUM) if (sh[k] != null && typeof sh[k] !== "number") E(`${P}.${k}`, `${k} must be a number`, `${k}: 1000`);
      if (typeof sh.cam === "string") enumCheck(`${P}.cam`, sh.cam, Object.keys(C.cams), "camera");
      else if (sh.cam != null) { const c = sh.cam, bad = typeof c !== "object" || Array.isArray(c) || ["s", "x", "y"].some((k) => c[k] != null && !(Array.isArray(c[k]) && c[k].length === 2 && c[k].every((v) => typeof v === "number"))); if (bad) E(`${P}.cam`, "cam must be a name or { s: [from, to], x: [from, to], y: [from, to] }", `names: ${Object.keys(C.cams).join(", ")}`); }
      for (const [k, t] of Object.entries((TY && TY.p) || {})) {
        const v = sh[k]; if (v == null) continue;
        if (Array.isArray(t)) enumCheck(`${P}.${k}`, v, t, k);
        else if (t === "n" && typeof v !== "number") E(`${P}.${k}`, `${k} must be a number`, `${k}: 1`);
        else if (t === "b" && typeof v !== "boolean") E(`${P}.${k}`, `${k} must be true or false`, `${k}: true`);
        else if (t === "s" && typeof v !== "string") E(`${P}.${k}`, `${k} must be text`, `${k}: "…"`);
        else if (t === "piece") enumCheck(`${P}.${k}`, v, Object.keys(K.PIECES), "piece");
        else if (t === "pts" && !(Array.isArray(v) && v.length > 1 && v.every(isPt))) E(`${P}.${k}`, `${k} must be [[x, y], [x, y], …]`, `${k}: [[300, 900], [540, 700]]`);
        else if (t === "marks" && !(Array.isArray(v) && v.every((m) => m && typeof m === "object"))) E(`${P}.${k}`, `${k} must be a list of objects`, type === "timeline" ? "marks: [{ label: \"1850\", sub: \"…\" }, …]" : "marks: [{ x: 400, y: 800, label: \"…\" }]");
        else if (t === "obj" && !(v && typeof v === "object" && !Array.isArray(v))) E(`${P}.${k}`, `${k} must be an object { draw: "<piece>", label: "…" }`, `${k}: { draw: "mask", label: "…" }`);
        if (t === "obj" && v && v.draw != null) enumCheck(`${P}.${k}.draw`, v.draw, Object.keys(K.PIECES), "piece");
      }
      if (type === "timeline") { const m = sh.marks || []; if (m.length < 2 || m.length > 5) E(`${P}.marks`, `timeline needs 2–5 marks, got ${m.length}`, "marks: [{ label: \"1782\" }, { label: \"1851\" }]"); m.forEach((k, j) => { if (k && k.draw != null) enumCheck(`${P}.marks[${j}].draw`, k.draw, Object.keys(K.PIECES), "piece"); if (k && (k.label == null || EMOJI.test(String(k.label)))) E(`${P}.marks[${j}].label`, "each mark needs a text label (no emoji)", "{ label: \"พ.ศ. 2325\" }"); }); }
      if (type === "plate" && !sh.text) E(`${P}.text`, "plate needs text", "text: \"ห้ามเปิดประตู\\nบานนั้น\"");
      if (type === "quote" && !sh.text) E(`${P}.text`, "quote needs text", "text: \"…\\n…\", by: \"…\"");
      if (type === "split" && !(sh.a && sh.b)) E(`${P}.a`, "split needs both a and b", "a: { draw: \"hut\", label: \"ก่อน\" }, b: { draw: \"ghost\", label: \"หลัง\" }");
      for (const [k, v] of [["text", sh.text], ["sub", sh.sub], ["by", sh.by], ["title", sh.title], ["vs", sh.vs]]) if (v != null && EMOJI.test(String(v))) E(`${P}.${k}`, "emoji in carved text", "no emoji");
      if (sh.pieces != null && !Array.isArray(sh.pieces)) { E(`${P}.pieces`, "pieces must be a list", "pieces: [ { draw: \"pine\", x: 300, y: 1000 } ]"); return; }
      (sh.pieces || []).forEach((it, j) => checkItem(`${P}.pieces[${j}]`, it, sh));
      if (sh.title != null) { if (typeof sh.title !== "string" || !sh.title.trim()) E(`${P}.title`, "title must be text", "title: \"บ้านร้าง\""); else textBox(`${P}.title`, { text: sh.title, x: 540, y: sh.titleY ?? 420, size: sh.titleSize ?? 150 }, sh.cam); }
      // the type's own text (plate / quote / timeline / map labels): run it through the same box check
      try { if (TY && !out.some((i) => i.level === "error" && i.path.startsWith(P))) (TY.plan(sh) || []).forEach((it, j) => { if (it.text != null) textBox(`${P}[${type}.${j}]`, it, sh.cam); }); } catch (e) { E(P, `type "${type}" could not be planned: ${e.message}`, "check the type's parameters (wc catalog)"); }
      const n = (sh.pieces || []).length; if (n > 16) Wn(`${P}.pieces`, `${n} pieces on one plate`, "2–8 pieces read best; more looks like noise");
      if (type === "free" && !n && sh.title == null) Wn(P, "empty plate (type free, no pieces)", "give it a type or pieces");
    });
    return out;
  }

  // SCENE -> scene for WC.build; merges per-line subtitle data into window.CAPTIONS (the platform keeps only t/key/sfx/pause per line); [word] = accent colour
  function expand(S, shotIds, caps) {
    const lines = S.lines || {};
    (caps || []).forEach((c) => {
      const l = lines[c.key] || {};
      const br = [...String(c.text || "").matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]);
      for (const f of ["cap", "en"]) if (l[f] != null) c[f] = l[f];
      const hi = [].concat(c.hi || [], l.hi || [], br); if (hi.length) c.hi = [...new Set(hi)];
    });
    const { lines: _l, shots: _s, ...rest } = S;
    const list = Array.isArray(S.shots) ? S.shots.map((s, i) => ({ ...s, id: s.id || `s${i + 1}` })) : (shotIds && shotIds.length ? shotIds : Object.keys(S.shots)).map((id) => ({ ...(S.shots[id] || {}), id }));
    return { ...rest, shots: list };
  }
  const api = { catalog, validate, expand };
  if (typeof window !== "undefined") window.WCV = api;
})((typeof window !== "undefined" ? (window.WCK = window.WCK || {}) : {}));
// genhaha:60dfda321e59
