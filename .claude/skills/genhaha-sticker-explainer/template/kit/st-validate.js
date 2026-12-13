// st-validate.js - sticker-explainer data checks, IN THE PAGE (MCP: an error becomes the red card in preview_frame) and in Node (`lint`, `check`).
//   STV.catalog()                        every valid name, read from the loaded kit (st-lib.js + st-art.js)
//   STV.validate(SCENE, caps, shotIds)   -> [{ level: "error"|"warn", path, msg, fix }]   (wrong names get "did you mean", text boxes get the edge / overlap check)
//   STV.expand(SCENE, shotIds, caps)     -> scene for ST.build (shots object -> array in section order); merges SCENE.lines into caps
// Form: const SCENE = { sheet, lang, seed, progress, caption, lines: { <key>: { cap, en, hi } }, shots: { <shotId>: { layout, icon, title, ... } } }
(function (K) {
  const TOP_KEYS = ["sheet", "lang", "seed", "progress", "caption", "lines", "shots", "title", "note"];
  const SHOT_KEYS = K.COMMON;
  const LAYOUT_KEYS = { versus: ["a", "b", "mid"], checklist: ["items"], timer: ["seconds", "unit", "ring", "tint2"], warning: ["tone"], tip: ["text"], number: ["value", "unit"], cover: ["pill"], recap: ["done"], hero: [] };
  const SIDE_KEYS = ["icon", "label", "tint"], ITEM_KEYS = ["icon", "label", "tint", "at"];
  const NUM_KEYS = ["seed", "n", "dx", "dy", "seconds"];
  const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/u;
  const S = K.SAFE;
  const near = (v, list) => {
    let best = null, bd = 1e9; const a = String(v);
    for (const b of list) { const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) dp[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (dp[a.length][b.length] < bd) { bd = dp[a.length][b.length]; best = b; } }
    return bd <= Math.max(2, a.length / 2) ? best : null;
  };
  const plain = (t) => String(t || "").replace(/[\[\]]/g, "");

  function catalog() {
    return {
      sheets: Object.fromEntries(Object.entries(K.SHEETS || {}).map(([k, v]) => [k, v.note])),
      layouts: Object.fromEntries(Object.entries(K.LAYOUTS || {}).map(([k, v]) => [k, `${v.desc} | needs: ${v.req.join(", ") || "-"}`])),
      icons: Object.keys(K.ICONS || {}), iconGroups: K.ICON_GROUPS || {}, tints: Object.keys(K.TINTS || {}), shapes: K.SHAPES || [], motions: K.MOTIONS || {}, exits: K.EXITS || {}, tones: Object.keys(K.TONES || {}), progress: K.PROGRESS || [],
      shotKeys: SHOT_KEYS, layoutKeys: LAYOUT_KEYS, topKeys: TOP_KEYS,
      timeSpec: "number = s from shot start | \"@key\" | \"@key:word\" | \"@key.end\" | \"end-0.4\" | \"40%\" | any + \"+0.3\"",
      safe: "text inside y 250-1520, nothing right of x 960 below y 900, subtitles own y 1360-1500 (text boxes stay above y 1340)",
    };
  }
  const shotList = (Sc, shotIds) => {
    if (Array.isArray(Sc.shots)) return Sc.shots.map((s, i) => ({ ...s, id: s.id || `s${i + 1}` }));
    const o = Sc.shots || {}, ids = shotIds && shotIds.length ? shotIds : Object.keys(o);
    return ids.map((id) => ({ ...(o[id] || {}), id }));
  };

  function validate(Sc, caps, shotIds) {
    const C = catalog(), out = [], E = (p, msg, fix) => out.push({ level: "error", path: p, msg, fix }), Wn = (p, msg, fix) => out.push({ level: "warn", path: p, msg, fix });
    if (!Sc || typeof Sc !== "object") { E("SCENE", "no data", "const SCENE = { sheet: \"desk\", shots: { <shotId>: { layout: \"hero\", icon: \"hand\", title: \"...\" } } };"); return out; }
    if (!Sc.shots || (Array.isArray(Sc.shots) ? !Sc.shots.length : !Object.keys(Sc.shots).length)) { E("shots", "no shots", "shots: { <shotId>: { layout: \"hero\", icon: \"hand\", title: \"...\" }, ... } - one entry per script shot"); return out; }
    const keys = new Map((caps || []).map((c) => [c.key, plain(c.text)]));
    const enumCheck = (p, v, list, what) => { if (v != null && !list.includes(v)) { const n = near(v, list); E(p, `unknown ${what} "${v}"${n ? ` - did you mean "${n}"?` : ""}`, `use one of: ${list.length > 16 ? list.slice(0, 16).join(", ") + `, ... (${list.length} names, run: sticker-explainer catalog)` : list.join(", ")}`); return false; } return true; };
    const timeCheck = (p, v) => {
      if (v == null || typeof v === "number") return;
      if (typeof v !== "string") return E(p, "time must be a number or a string", "1.2 | \"@key\" | \"@key:word\" | \"@key.end\" | \"end-0.4\" | \"40%\"");
      if (v[0] !== "@") { if (!/^(start|end|\d+(\.\d+)?%?|\d*\.\d+)?([+-]\d*\.?\d+)?$/.test(v.trim()) || !v.trim()) E(p, `bad time "${v}"`, C.timeSpec); return; }
      const m = v.slice(1).replace(/[+-]\d*\.?\d+$/, "").replace(/\.end$/, ""), [k, w] = m.split(":");
      if (!keys.has(k)) E(p, `no script line with key "${k}"${near(k, [...keys.keys()]) ? ` - did you mean "${near(k, [...keys.keys()])}"?` : ""}`, `keys: ${[...keys.keys()].join(", ")}`);
      else if (w && !keys.get(k).includes(w)) E(p, `"${w}" is not in line ${k} ("${keys.get(k)}")`, "copy a word exactly as written in that line");
    };
    const iconCheck = (p, v) => { if (v != null && typeof v !== "string") return E(p, "icon must be a name", `icon: "hand" (see catalog)`); enumCheck(p, v, C.icons, "icon"); };
    const emoji = (p, t) => { if (t != null && EMOJI.test(String(t))) E(p, "emoji in text", "no emoji: the look has none (use an icon name instead)"); };
    for (const k of Object.keys(Sc)) if (!TOP_KEYS.includes(k)) Wn(k, `unknown scene key "${k}" (ignored)${near(k, TOP_KEYS) ? ` - did you mean "${near(k, TOP_KEYS)}"?` : ""}`, `scene keys: ${TOP_KEYS.join(", ")}`);
    enumCheck("sheet", Sc.sheet, Object.keys(C.sheets), "sheet"); enumCheck("progress", Sc.progress, C.progress, "progress style"); enumCheck("lang", Sc.lang, ["th", "en"], "lang");
    if (Sc.caption && Sc.caption.y != null && (Sc.caption.y < 1300 || Sc.caption.y > 1470)) E("caption.y", `subtitle y ${Sc.caption.y} is outside the subtitle lane`, "keep caption.y between 1300 and 1470 (default 1415)");
    if (!Array.isArray(Sc.shots) && shotIds) {
      for (const id of Object.keys(Sc.shots)) if (!shotIds.includes(id)) E(`shots.${id}`, `no script shot "${id}"${near(id, shotIds) ? ` - did you mean "${near(id, shotIds)}"?` : ""}`, `shot ids: ${shotIds.join(", ")}`);
      for (const id of shotIds) if (!Sc.shots[id]) Wn(`shots.${id}`, "no data for this shot -> empty sheet", `add shots.${id}`);
    }
    if (Sc.lines) for (const [k, l] of Object.entries(Sc.lines)) {
      if (!keys.has(k)) { E(`lines.${k}`, `no script line with key "${k}"`, `keys: ${[...keys.keys()].join(", ")}`); continue; }
      if (l && l.cap) [].concat(l.cap).forEach((cc, j) => { const spoken = Array.isArray(cc) ? cc[1] : cc; if (typeof spoken === "string" && !keys.get(k).includes(spoken.split(/\s+/)[0])) Wn(`lines.${k}.cap[${j}]`, `phrase "${spoken}" not found in line ${k}`, "cap items are the spoken words in order; [\"shown\", \"as spoken\"] to show digits"); });
      for (const t of [].concat((l && l.cap) || []).flat()) emoji(`lines.${k}.cap`, t);
    }
    const list = shotList(Sc, shotIds), steps = [], numOf = {}; let nn = 0;
    list.forEach((sh) => { if ((K.LAYOUTS[sh.layout || "hero"] || {}).step) { nn++; numOf[sh.id] = sh.n != null && sh.n !== false ? +sh.n : nn; steps.push({ n: sh.n != null && sh.n !== false ? +sh.n : nn, icon: sh.icon || (sh.a && sh.a.icon) || (sh.items && sh.items[0] && sh.items[0].icon) || "check", tint: sh.tint }); } });
    const spans = {}; for (const cc of caps || []) { const r = (spans[cc.shot] = spans[cc.shot] || { s: 1e9, e: 0 }); r.s = Math.min(r.s, cc.start); r.e = Math.max(r.e, cc.end); }
    list.forEach((sh, si) => {
      const P = Array.isArray(Sc.shots) ? `shots[${sh.id}]` : `shots.${sh.id}`, L = sh.layout || "hero";
      if (!enumCheck(`${P}.layout`, L, Object.keys(C.layouts), "layout")) return;
      const allowed = [...SHOT_KEYS, ...(LAYOUT_KEYS[L] || [])];
      for (const k of Object.keys(sh)) if (k !== "id" && !allowed.includes(k)) Wn(`${P}.${k}`, `"${k}" is not used by layout ${L} (ignored)${near(k, allowed) ? ` - did you mean "${near(k, allowed)}"?` : ""}`, `keys for ${L}: ${allowed.join(", ")}`);
      for (const k of K.LAYOUTS[L].req) if (sh[k] == null || sh[k] === "") E(`${P}.${k}`, `layout ${L} needs "${k}"`, `${L}: ${C.layouts[L]}`);
      for (const k of NUM_KEYS) if (sh[k] != null && sh[k] !== false && (typeof sh[k] !== "number" || !isFinite(sh[k]))) E(`${P}.${k}`, `${k} must be a number`, `${k}: 3`);
      iconCheck(`${P}.icon`, sh.icon); enumCheck(`${P}.shape`, sh.shape, C.shapes, "shape"); enumCheck(`${P}.tint`, sh.tint, C.tints, "tint");
      enumCheck(`${P}.motion`, sh.motion, Object.keys(C.motions), "motion"); enumCheck(`${P}.exit`, sh.exit, Object.keys(C.exits), "exit"); enumCheck(`${P}.tone`, sh.tone, C.tones, "tone"); enumCheck(`${P}.ring`, sh.ring, ["ring", "bar"], "ring style");
      if (sh.hand != null && typeof sh.hand !== "boolean") E(`${P}.hand`, "hand must be true or false", "hand: true (a finger presses the sticker down)");
      if (sh.deco != null) { if (!Array.isArray(sh.deco)) E(`${P}.deco`, "deco must be a list of icon names", "deco: [\"sparkle\", \"bubbles\"]"); else { if (sh.deco.length > 3) Wn(`${P}.deco`, "more than 3 deco stickers (extra ones ignored)", "deco: up to 3"); sh.deco.forEach((d, j) => iconCheck(`${P}.deco[${j}]`, d)); } }
      timeCheck(`${P}.at`, sh.at);
      ["title", "sub", "text", "unit", "done", "pill", "note", "value"].forEach((k) => emoji(`${P}.${k}`, sh[k]));
      if (L === "versus") ["a", "b"].forEach((sd) => { const o = sh[sd]; if (o == null) return; if (typeof o !== "object" || Array.isArray(o)) return E(`${P}.${sd}`, `${sd} must be { icon, label, tint? }`, `${sd}: { icon: "hand", label: "..." }`); for (const k of Object.keys(o)) if (!SIDE_KEYS.includes(k)) Wn(`${P}.${sd}.${k}`, `unknown key "${k}"`, `keys: ${SIDE_KEYS.join(", ")}`); if (!o.icon) E(`${P}.${sd}.icon`, "needs an icon", "icon: \"hand\""); iconCheck(`${P}.${sd}.icon`, o.icon); enumCheck(`${P}.${sd}.tint`, o.tint, C.tints, "tint"); emoji(`${P}.${sd}.label`, o.label); if (!o.label) Wn(`${P}.${sd}.label`, "no label under the sticker", "label: \"before\""); });
      if (L === "versus") iconCheck(`${P}.mid`, sh.mid);
      if (L === "checklist") { if (!Array.isArray(sh.items)) E(`${P}.items`, "items must be a list of { icon, label }", "items: [{ icon: \"hand\", label: \"...\" }, ...] (2-4)"); else { if (sh.items.length < 2 || sh.items.length > 4) E(`${P}.items`, `checklist needs 2-4 items, got ${sh.items.length}`, "split it into two steps or trim"); sh.items.forEach((it, j) => { if (!it || typeof it !== "object") return E(`${P}.items[${j}]`, "item must be { icon, label }", "{ icon: \"hand\", label: \"...\" }"); for (const k of Object.keys(it)) if (!ITEM_KEYS.includes(k)) Wn(`${P}.items[${j}].${k}`, `unknown key "${k}"`, `keys: ${ITEM_KEYS.join(", ")}`); iconCheck(`${P}.items[${j}].icon`, it.icon); enumCheck(`${P}.items[${j}].tint`, it.tint, C.tints, "tint"); timeCheck(`${P}.items[${j}].at`, it.at); emoji(`${P}.items[${j}].label`, it.label); if (!it.label) E(`${P}.items[${j}].label`, "needs a label", "label: \"...\""); }); } }
      if (L === "timer" && sh.seconds != null && (typeof sh.seconds !== "number" || sh.seconds < 1 || sh.seconds > 999)) E(`${P}.seconds`, `seconds ${sh.seconds} out of range`, "seconds: 1-999");
      if (L === "number" && sh.value != null && String(sh.value).length > 4) E(`${P}.value`, `value "${sh.value}" is too long for the badge`, "up to 4 characters, e.g. \"20\", \"1.5\", \"100\"");
      if (L === "recap" && steps.length < 2) Wn(`${P}`, "recap with fewer than 2 steps", "a recap shows every step's icon; add steps first");
      if (si === 0 && L !== "cover") Wn(`${P}.layout`, "the first shot is not a cover", "start with layout: \"cover\" (title + step count)");
      if (si === list.length - 1 && L !== "recap" && list.length > 3) Wn(`${P}.layout`, "the last shot is not a recap", "end with layout: \"recap\" (the finished sheet)");
      const sp = spans[sh.id]; if (sp && sp.e - sp.s < 2.5) Wn(`${P}`, `shot is on screen ${(sp.e - sp.s).toFixed(1)} s (< 2.5 s)`, "merge the line into the neighbour or lengthen the sentence (3-5 s per step)");
      // geometry: the same expansion the page draws, then the edge / overlap rules on every text box
      let ex; try { ex = K.expand({ ...sh }, { n: numOf[sh.id], N: steps.length, steps }, Sc); } catch (e) { return E(P, "layout could not be built: " + e.message, "check the fields above"); }
      const capOn = !(Sc.caption && Sc.caption.show === false) && sh.subs !== false;
      ex.els.filter((e) => e.k === "tag" && e.shrunk < 0.72).forEach((e) => Wn(`${P}`, `text "${e.title}" is shrunk to ${Math.round(e.shrunk * 100)}% to fit`, "shorten it (about 22 characters for a title)"));
      const bx = ex.boxes;
      bx.filter((b) => b.text.trim()).forEach((b) => {
        const w = b.x1 - b.x0, tl = `"${b.text.slice(0, 24)}" (${b.what})`;
        if (b.y0 < S.top || b.y1 > S.bottom) E(`${P}.${b.what}`, `${tl} leaves the safe area y ${S.top}-${S.bottom} (y ${Math.round(b.y0)}-${Math.round(b.y1)})`, "less dy, a shorter text, or fewer items");
        else if (capOn && b.y1 > S.capTop && b.what !== "badge") E(`${P}.${b.what}`, `${tl} reaches y ${Math.round(b.y1)}, into the subtitle lane (y ${S.capTop}+)`, "move it up (negative dy) or set caption.show false");
        if (b.x0 < 40 || b.x1 > 1040) E(`${P}.${b.what}`, `${tl} is off the sides (x ${Math.round(b.x0)}-${Math.round(b.x1)})`, "shorten the text");
        else if (b.y1 > S.rightFromY && b.x1 > S.right) E(`${P}.${b.what}`, `${tl} runs right of x ${S.right} below y ${S.rightFromY} (the side buttons)`, "shorten the text or use dx -40");
        if (w > 940) E(`${P}.${b.what}`, `${tl} is ${Math.round(w)} px wide`, "shorten the text");
      });
      const tb = bx.filter((b) => b.text.trim()); for (let a = 0; a < tb.length; a++) for (let b = a + 1; b < tb.length; b++) { const p = tb[a], q = tb[b], ox = Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0), oy = Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0); if (ox > 6 && oy > 6) E(`${P}`, `text overlaps text: "${p.text.slice(0, 18)}" and "${q.text.slice(0, 18)}"`, "shorten one, or move the shot with dy"); }
    });
    return out;
  }

  // SCENE -> scene for ST.build; merges per-line subtitle data into window.CAPTIONS (the platform keeps only t/key/sfx/pause per line); [word] = highlight
  function expand(Sc, shotIds, caps) {
    const lines = Sc.lines || {};
    (caps || []).forEach((c) => {
      const l = lines[c.key] || {}, br = [...String(c.text || "").matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]);
      for (const f of ["cap", "en"]) if (l[f] != null) c[f] = l[f];
      const hi = [].concat(c.hi || [], l.hi || [], br); if (hi.length) c.hi = [...new Set(hi)];
    });
    const { lines: _l, shots: _s, ...rest } = Sc;
    return { ...rest, shots: shotList(Sc, shotIds) };
  }
  const api = { catalog, validate, expand };
  if (typeof window !== "undefined") window.STV = api;
})((typeof window !== "undefined" ? (window.STK = window.STK || {}) : {}));
// genhaha:51a2907c7c1c
