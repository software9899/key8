// hl-run.js — hairline runner (original). Shared by the MCP style page and the local skill page.
//   HLRun(tl, M, SCENE)   normalises the data, validates it (named errors with "Fix:"), builds the picture, or shows a red error card.
// SCENE is DATA: { recipe, theme, seed, payoff, text, camera, dot, line, bg, params, beats: { <shotId>: { line?, dot?, label?, ... } } }.
// `beats` may be an OBJECT keyed by shot id (what the MCP uses: the id is found by the platform's shot check) or an ARRAY of { key, ... }.
// Load after gsap, timing.js, captions.js, motion.js, hl-core.js, hl-kit.js. Never edit.
(function () {
  const esc = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  window.HLRun = function (tl, M, SCENE) {
    const root = document.getElementById("root"), total = +root.dataset.duration;
    const F = HL.frame(+root.dataset.width || 1080, +root.dataset.height || 1920);   // 1080x1920 portrait or 1920x1080 landscape (16:9)
    if (F.wide) document.body.classList.add("land");
    const V = (window.__HL_VALIDATION = { errors: [], warnings: [], info: null });
    const card = (list) => {
      V.errors.push(...list);
      const d = document.createElement("div"); d.id = "hlerr";
      d.innerHTML = "<b>SCENE data error (" + list.length + ") - fix set_scenes</b>" + list.slice(0, 4).map((p) => "<p>" + esc(p.length > 520 ? p.slice(0, 520) + " ..." : p) + "</p>").join("") + (list.length > 4 ? "<p>... and " + (list.length - 4) + " more (fix these first)</p>" : "");
      (document.getElementById("chrome") || root).appendChild(d);
      tl.to({}, { duration: total }, 0);
      console.error("hairline: " + list.join("\n"));
    };
    try {
      if (typeof SCENE === "undefined" || !SCENE || typeof SCENE !== "object")
        throw Object.assign(new Error("no SCENE"), { problems: ['scenes_js must be exactly one statement: const SCENE = { recipe: "stairs", theme: "ink", beats: { b1: {}, b2: {} } };' + (window.__sceneError ? " JavaScript error: " + window.__sceneError : "")] });
      const caps = (window.CAPTIONS || M.CAP || []).map((c) => ({ key: c.key, text: c.text, start: c.start, end: c.end }));
      const S = Object.assign({}, SCENE);
      const pre = [];
      if (S.beats && !Array.isArray(S.beats) && typeof S.beats === "object") {
        const keys = caps.map((c) => c.key), obj = S.beats;
        const unused = keys.filter((k) => obj[k] === undefined), unknown = Object.keys(obj).filter((k) => !keys.includes(k));
        for (const k of Object.keys(obj)) if (!keys.includes(k)) {
          const n = unknown.length === 1 && unused.length === 1 ? unused[0] : HL.nearest ? HL.nearest(k, keys) : keys[0];
          pre.push('beats.' + k + ': "' + k + '" is not the key of a script line. Keys in the script: ' + keys.join(", ") + '. Nearest: "' + n + '". Fix: rename beats.' + k + ' to ' + n + " (one beat per line, key = shot id).");
        }
        S.beats = keys.filter((k) => obj[k] !== undefined).map((k) => Object.assign({ key: k }, obj[k]));
        const lost = keys.filter((k) => obj[k] === undefined);
        if (lost.length) pre.push("beats: script lines without a beat: " + lost.join(", ") + ". Fix: add " + lost[0] + ": {} to beats (every line moves the picture; use { dot: \"stay\" } for a pause).");
      }
      if (pre.length) throw Object.assign(new Error("invalid SCENE"), { problems: pre });
      const C = HL.compile(S, { caps });
      if (C.errors.length) throw Object.assign(new Error("invalid SCENE"), { problems: C.errors });
      C.warnings.forEach((w) => V.warnings.push(w));
      // airtime per picture: 2.5-6 s (the kit's own rule). Measured from the beat's landing to the next one.
      const lk = { at: M.at, atW: M.atW, end: M.end }, [lo, hi] = HL.SPEC.limits.beatSeconds;
      C.beats.forEach((b, i) => {
        const cap = caps.find((c) => c.key === b.key), nx = C.beats[i + 1] && caps.find((c) => c.key === C.beats[i + 1].key);
        if (!cap) return;
        const air = (nx ? nx.start : total) - cap.start;
        if (air < lo) V.warnings.push("beats." + b.key + ": only " + air.toFixed(1) + " s on screen (min " + lo + "). Fix: merge it with the next line or add pause: 0.6 to the next line.");
        if (nx && air > hi + 1.5) V.warnings.push("beats." + b.key + ": " + air.toFixed(1) + " s on one picture (aim 3-5). Fix: split the line into two beats.");
      });
      V.info = { recipe: C.recipe, theme: C.theme.name, stations: C.N, payoff: C.pay.kind, payoff_radius: Math.round(C.pay.fit) };
      HL.build(tl, M, S);
    } catch (e) {
      card(e.problems || ["engine error: " + (e && e.message ? e.message : e)]);
    }
    window.__HL_READY = true;   // the page registers the timeline itself (HyperFrames reads it from the page source)
  };
})();
// genhaha:821d400e91b5
