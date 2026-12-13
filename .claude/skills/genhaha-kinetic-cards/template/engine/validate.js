// validate.js — named errors with "did you mean" for the kinetic-cards engine. Loaded BEFORE motion.js and kc-kit.js.
// Every wrong name or value in SCENES (scene type, shot id, caption key, spoken word, background letter, wipe, fx, anim, meter, list style …) is recorded in
// window.__KC_VALIDATION = { errors, warnings } instead of crashing half way; a scene with errors is drawn empty and KCards() throws one
// "SCENES has N error(s)" at the end. `kinetic check` prints the lists.
(function () {
  const V = (window.__KC_VALIDATION = window.__KC_VALIDATION || { errors: [], warnings: [] });
  const TYPES = ["opener", "punch", "number", "list", "summary"];
  const BGS = ["K", "C", "O"], DECOS = ["dots", "stripes", "none"], WIPES = ["down", "up", "left", "right", "cut"], FX = ["flash", "shake", "black"];
  const ANIMS = ["slam", "left", "right", "drop", "rise", "pop", "spin"], METERS = ["battery", "bar"], STYLES = ["bubble", "steps"];
  const KEYS = {
    scene: ["shot", "type", "bg", "deco", "wipe", "push", "fx", "blackout", "flashColor", "lines", "key", "tok", "from", "to", "suffix", "label", "labelTok", "meter", "dur", "low", "lowAt", "size", "meterY", "endColor", "style", "buzz", "title", "items", "hit"],
    line: ["key", "rows", "items", "split", "bg", "hit"],
  };
  const lev = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
  const dym = (name, list) => {
    const n = String(name).toLowerCase(); let best = null, bd = 99;
    for (const x of list) { const l = String(x).toLowerCase(), d = l.includes(n) || n.includes(l) ? 1 : lev(n, l); if (d < bd) { bd = d; best = x; } }
    return best != null && bd <= Math.max(2, Math.floor(n.length / 3)) ? `Did you mean "${best}"? ` : "";
  };
  const err = (m) => { if (!V.errors.includes(m)) V.errors.push(m); };
  const warn = (m) => { if (!V.warnings.includes(m)) V.warnings.push(m); };
  window.KCDYM = dym; window.KCErr = err; window.KCWarn = warn;
  const num = (v) => typeof v === "number" && Number.isFinite(v);
  const oneOf = (kind, val, list, where) => { if (list.includes(val)) return true; err(`${where}: ${kind} "${val}" does not exist. ${dym(val, list)}Valid ${kind}s: ${list.join(" ")}`); return false; };

  // the substring of a spoken line closest to a wrong token (shared prefix), to help the author
  const hint = (tok, plain) => { for (let n = tok.length - 1; n >= 1; n--) { const p = tok.slice(0, n); if (plain.includes(p)) return ` The line says "${plain}" (it does contain "${p}").`; } return ` The line says "${plain}".`; };

  // validate one scene; returns true when it can be drawn
  window.KCValidate = function (SCENES, M, kit) {
    const { CAP, parse } = Object.assign({ parse: null }, kit, { CAP: M.CAP });
    const capKeys = CAP.map((c) => c.key), sections = [...document.querySelectorAll("section[data-shot]")].map((s) => s.dataset.shot), seen = [];
    const plainOf = (c) => c.text.replace(/[\[\]]/g, "");
    const ok = SCENES.map((sc, i) => {
      const before = V.errors.length, w = `SCENES[${i}]${sc && sc.shot ? ` ("${sc.shot}")` : ""}`;
      if (!sc || typeof sc !== "object") { err(`${w}: a scene must be an object { shot, type, … }`); return false; }
      for (const k of Object.keys(sc)) if (!KEYS.scene.includes(k)) warn(`${w}: unknown field "${k}" is ignored. ${dym(k, KEYS.scene)}`);
      if (!sc.shot || !document.querySelector("#sc-" + sc.shot)) { err(`${w}: there is no <section id="sc-${sc.shot}" data-shot="${sc.shot}"> in index.html (and no shot "${sc.shot}" in captions.js). ${dym(sc.shot || "", sections)}Sections: ${sections.join(" ") || "none"}`); return false; }
      if (seen.includes(sc.shot)) err(`${w}: the shot "${sc.shot}" is used by two scenes — one scene per shot`);
      seen.push(sc.shot);
      if (!oneOf("type", sc.type, TYPES, w)) return false;
      if (sc.bg != null) oneOf("background", sc.bg, BGS, w);
      if (sc.deco != null) oneOf("deco", sc.deco, DECOS, w);
      if (sc.wipe != null) oneOf("wipe", sc.wipe, WIPES, w);
      const shotKeys = CAP.filter((c) => c.shot === sc.shot).map((c) => c.key);
      if (!shotKeys.length) err(`${w}: captions.js has no line for the shot "${sc.shot}"`);
      const keyOk = (key, where) => { if (!capKeys.includes(key)) { err(`${where}: caption key "${key}" does not exist in captions.js. ${dym(String(key), capKeys)}Keys of this shot: ${shotKeys.join(" ")}`); return null; }
        if (!shotKeys.includes(key)) err(`${where}: caption key "${key}" belongs to another shot — use one of this shot's keys: ${shotKeys.join(" ")}`); return CAP.find((c) => c.key === key); };
      const tokOk = (key, tok, where) => { const c = keyOk(key, where); if (c && tok != null && !plainOf(c).includes(tok)) err(`${where}: "${tok}" is not part of the spoken line ${key}.${hint(String(tok), plainOf(c))} Every word on screen must be said (captions.js).`); };
      const textOk = (spec, key, where) => {
        const c = CAP.find((x) => x.key === key); if (!parse) return;
        if (spec == null || (typeof spec === "string" ? !spec.trim() : !(spec.t || "").trim())) { err(`${where}: empty text`); return; }
        const row = parse(spec);
        if (!row.words.length) { err(`${where}: no words in "${typeof spec === "string" ? spec : spec.t}"`); return; }
        for (const wd of row.words) { if (wd.a && !ANIMS.includes(wd.a)) err(`${where}: anim "${wd.a}" does not exist. ${dym(wd.a, ANIMS)}Valid anims: ${ANIMS.join(" ")}`);
          if (c && !plainOf(c).includes(wd.tok)) err(`${where}: the word "${wd.tok}" is not said in line ${key}.${hint(wd.tok, plainOf(c))} Write it as "shown|spoken" if the screen shows something else (e.g. 40%|สี่สิบเปอร์เซ็นต์).`); }
      };
      const lines = (needKey) => { if (!Array.isArray(sc.lines) || !sc.lines.length) { err(`${w}: lines must be a non-empty array of { key, ${needKey}: […] }`); return []; }
        sc.lines.forEach((ln, li) => { const lw = `${w} line ${li + 1}`; keyOk(ln.key, lw); for (const k of Object.keys(ln || {})) if (!KEYS.line.includes(k)) warn(`${lw}: unknown field "${k}" is ignored. ${dym(k, KEYS.line)}`); if (ln.bg != null) oneOf("background", ln.bg, BGS, lw);
          if (!Array.isArray(ln[needKey]) || !ln[needKey].length) err(`${lw}: ${needKey} must be a non-empty array`); }); return sc.lines.filter((l) => Array.isArray(l[needKey])); };
      if (sc.type === "opener" || sc.type === "punch") {
        lines("rows").forEach((ln, li) => { const lw = `${w} line ${li + 1} (${ln.key})`;
          if (ln.rows.length > 3) warn(`${lw}: ${ln.rows.length} rows — more than 3 rows get small; split into two lines`);
          ln.rows.forEach((r, ri) => textOk(r, ln.key, `${lw} row ${ri + 1}`)); });
        if (sc.type === "punch" && !sc.lines.some((l) => (l.rows || []).some((r) => /\*[^*]+\*/.test(typeof r === "string" ? r : r.t || "")))) warn(`${w}: a punch scene has no *accent* word — mark the verdict word like "*ตบให้แรง*"`);
      } else if (sc.type === "list") {
        if (sc.style != null) oneOf("style", sc.style, STYLES, w);
        lines("items").forEach((ln, li) => ln.items.forEach((it, ii) => { const iw = `${w} line ${li + 1} item ${ii + 1}`; textOk(it, ln.key, iw);
          if (it && it.cap && it.capTok == null) { const c = CAP.find((x) => x.key === ln.key); if (c && !plainOf(c).includes(it.cap)) warn(`${iw}: the small caption "${it.cap}" is not said in ${ln.key} — it appears when the line starts; set capTok:"…" to tie it to a spoken word`); } }));
        const n = (sc.lines || []).reduce((a, l) => a + (l.items || []).length, 0);
        if (n > 6) warn(`${w}: ${n} list items — more than 6 do not fit; split the list`);
      } else if (sc.type === "number") {
        if (!num(sc.to)) err(`${w}: number needs a numeric "to" (got ${JSON.stringify(sc.to)})`);
        if (sc.from != null && !num(sc.from)) err(`${w}: "from" must be a number`);
        if (sc.dur != null && !(num(sc.dur) && sc.dur > 0)) err(`${w}: "dur" must be a positive number of seconds`);
        if (sc.meter != null) oneOf("meter", sc.meter, METERS, w);
        if (sc.key == null) err(`${w}: number needs key (a caption key) and tok (the spoken word where the count starts)`); else tokOk(sc.key, sc.tok ?? "", `${w} tok`);
        if (sc.labelTok != null) tokOk(sc.key, sc.labelTok, `${w} labelTok`);
      } else if (sc.type === "summary") {
        if (!Array.isArray(sc.items) || !sc.items.length) err(`${w}: summary needs items: [{ t, key, tok }]`);
        else { if (sc.items.length > 5) warn(`${w}: ${sc.items.length} summary rows — more than 5 get cramped`);
          sc.items.forEach((it, ii) => { const iw = `${w} item ${ii + 1}`; keyOk(it.key, iw); textOk(it.tok ? { t: it.t, tok: it.tok } : it.t, it.key, iw); if (it.tok != null) tokOk(it.key, it.tok, `${iw} tok`); }); }
      }
      (sc.fx || []).forEach((f, fi) => { const fw = `${w} fx ${fi + 1}`; oneOf("fx", f.do, FX, fw); tokOk(f.key, f.tok, fw); });
      if (sc.blackout) { if (!sc.blackout.key) err(`${w}: blackout needs { key, after? }`); else keyOk(sc.blackout.key, `${w} blackout`); }
      return V.errors.length === before;
    });
    // structure: every section of index.html needs a scene, every shot of captions.js a section
    sections.forEach((s) => { if (!SCENES.some((sc) => sc && sc.shot === s)) warn(`section "${s}" has no scene in SCENES — that shot would be an empty screen`); });
    [...new Set(CAP.map((c) => c.shot))].forEach((s) => { if (!sections.includes(s)) err(`captions.js shot "${s}" has no <section id="sc-${s}" data-shot="${s}"> in index.html`); });
    // pacing: scenes >= 2.5 s, a hook that does not sit on one picture for long
    SCENES.forEach((sc, i) => { if (!sc || !document.querySelector("#sc-" + sc.shot)) return; const d = M.D(sc.shot), n = CAP.filter((c) => c.shot === sc.shot).length;
      if (d < 2.4) warn(`scene "${sc.shot}" lasts ${d.toFixed(1)} s (< 2.5 s) — merge it with a neighbour`);
      if (d > 8) warn(`scene "${sc.shot}" lasts ${d.toFixed(1)} s (> 8 s) — split it so the picture changes`);
      if (i === 0 && d > 5 && n < 3) warn(`hook "${sc.shot}" lasts ${d.toFixed(1)} s with only ${n} line(s) — split the hook into 3-4 short lines (one slam per line, ~1.5 s each) or shorten it; a slow first scene loses viewers`);
      if (i === 0 && sc.type !== "opener") warn(`the first scene is "${sc.type}" — an opener (words slam in within the first 2 s) hooks better`); });
    return ok;
  };
})();
// genhaha:59e457919da0
