// motion.js — the small timeline helper the Ukiyoe engine needs (vendored, no CDN):
//   const tl = gsap.timeline({ paused: true }), M = Motion(tl);
//   M.at("a2") / M.end("a2") / M.atW("a2", "สนิม")   seconds of a caption line start / end / a spoken word (per-character times from timing.js)
//   M.S("hook") / M.D("hook")                          start / duration of <section data-shot="hook"> (`ukiyoe voice` retimes them to the voice)
//   M.subtitles()                                      karaoke subtitles: words pop in as they are spoken, [brackets] = accent colour
(function () {
  window.Motion = function (tl, opts = {}) {
    const $ = (s) => document.querySelector(s);
    const CAP = opts.captions || window.CAPTIONS || [];
    const TT = window.TTS_TIMING || {};
    const TOTAL = parseFloat($("#root").dataset.duration);
    const find = (key) => { const c = CAP.find((c) => c.key === key); if (!c) throw new Error(`no caption key "${key}" in captions.js (have: ${CAP.map((c) => c.key).join(", ")})`); return c; };
    const at = (key) => find(key).start, end = (key) => find(key).end;
    const atW = (key, word) => {
      const i = CAP.findIndex((c) => c.key === key), c = find(key);
      const plain = c.text.replace(/[\[\]]/g, ""), idx = plain.indexOf(word);
      if (idx < 0) return c.start;
      const cps = [...plain.slice(0, idx)].length, ch = (TT.chars || [])[i];
      return ch && ch.length === [...plain].length ? ch[cps] : c.start + (cps / [...plain].length) * (c.end - c.start - 0.25);
    };
    const sec = (id) => { const e = $(`#sc-${id}`); if (!e) throw new Error(`no <section id="sc-${id}" data-shot="${id}"> in index.html`); return e; };
    const S = (id) => parseFloat(sec(id).dataset.start), D = (id) => parseFloat(sec(id).dataset.duration);
    const EASE = "power2.out";

    const subtitles = () => {
      const vars = (() => { try { return window.__hyperframes?.getVariables?.() || {}; } catch { return {}; } })();
      if (vars.subtitles === false) $("#captions").style.display = "none";
      const CH = TT.chars || [], LANG = document.documentElement.lang || "th", seg = new Intl.Segmenter(LANG, { granularity: "word" });
      const GLUE = new Set([...(opts.glue || window.SUB_GLUE || []), ...CAP.flatMap((c) => [...String(c.sub ?? c.text).matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]))].filter((w) => w && !/\s/.test(w)));
      const tokens = (s) => {
        if (LANG !== "th") return s.split(/(\s+)/).filter(Boolean);
        const out = [];
        for (const { segment, isWordLike } of seg.segment(s)) {
          if (!isWordLike && segment.trim() && out.length && out[out.length - 1].trim()) out[out.length - 1] += segment; else out.push(segment);
        }
        for (let i = 0; i < out.length; i++) for (let n = Math.min(4, out.length - i); n >= 2; n--) { const j = out.slice(i, i + n).join(""); if (GLUE.has(j)) { out.splice(i, n, j); break; } }
        return out;
      };
      CAP.forEach((c, i) => {
        const plain = [], hl = [];
        let inHl = false;
        for (const ch of c.sub ?? c.text) { if (ch === "[") inHl = true; else if (ch === "]") inHl = false; else { plain.push(ch); hl.push(inHl); } }
        const times = c.sub == null && CH[i] && CH[i].length === plain.length ? CH[i] : plain.map((_, k) => c.start + (k / Math.max(1, plain.length)) * Math.max(0.3, c.end - c.start - 0.25));
        const el = document.createElement("div");
        el.className = "cap"; el.id = `cap-${i}`;
        const line = document.createElement("span");
        line.className = "line";
        let idx = 0; const words = [];
        for (const segment of tokens(plain.join(""))) {
          const w = document.createElement("span");
          w.className = "w" + (hl[idx] ? " hl" : "");
          w.textContent = segment;
          line.appendChild(w);
          if (segment.trim()) words.push({ w, t: times[idx] });
          idx += [...segment].length;
        }
        el.appendChild(line);
        $("#captions").appendChild(el);
        tl.fromTo(el, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.2, ease: EASE }, c.start);
        tl.set(el, { opacity: 0 }, c.end);
        words.forEach(({ w, t }) => tl.fromTo(w, { opacity: 0, y: 14, scale: 0.85 }, { opacity: 1, y: 0, scale: 1, duration: 0.14, ease: "back.out(2.2)" }, Math.max(c.start, t - 0.04)));
      });
    };
    return { $, CAP, TOTAL, EASE, at, end, atW, S, D, subtitles };
  };
})();
// genhaha:ced9e30192bd
