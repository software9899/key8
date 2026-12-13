// motion.js — caption-time lookups for the kinetic-cards engine (loaded after validate.js, timing.js and captions.js).
//   const M = Motion(tl);  const { at, atW, atC, end, S, D, ends } = M;
//   at("a1")          start of the caption line with key "a1" (seconds)           end("a1")  its end
//   atW("a1","ดับ")    the moment the word "ดับ" is SPOKEN in that line (per-character times written by `kinetic voice`; spread over the line before a voice exists)
//   atC("a1", 7)      the same for the character index 7 of the line text
//   S("hook") D("hook") ends("hook")   start / duration / end of the scene section #sc-hook (retimed to the voice by `kinetic voice`)
// A wrong key or word is recorded as a named error (validate.js) and returns the line start (or 0) instead of crashing.
(function () {
  window.Motion = function (tl, opts = {}) {
    const $ = (s) => document.querySelector(s);
    const CAP = opts.captions || window.CAPTIONS || [];
    const TT = window.TTS_TIMING || {};
    const TOTAL = parseFloat($("#root").dataset.duration);
    const keys = CAP.map((c) => c.key);
    const dym = window.KCDYM || (() => ""), err = window.KCErr || (() => {}), warn = window.KCWarn || (() => {});
    const line = (fn, key) => {
      const c = CAP.find((c) => c.key === key);
      if (!c) err(`${fn}("${key}"): no caption line with key "${key}" in captions.js. ${dym(key, keys)}Keys: ${keys.join(" ")}`);
      return c;
    };
    const plainOf = (c) => c.text.replace(/[\[\]]/g, "");
    const at = (key) => { const c = line("at", key); return c ? c.start : 0; };
    const end = (key) => { const c = line("end", key); return c ? c.end : 0; };
    const atC = (key, idx) => {
      const i = CAP.findIndex((c) => c.key === key), c = CAP[i];
      if (!c) return 0;
      const plain = [...plainOf(c)], ch = (TT.chars || [])[i];
      return ch && ch.length === plain.length ? ch[Math.min(idx, plain.length - 1)] : c.start + (idx / Math.max(1, plain.length)) * Math.max(0.3, c.end - c.start - 0.25);
    };
    const atW = (key, word) => {
      const c = line("atW", key);
      if (!c) return 0;
      const plain = plainOf(c), idx = plain.indexOf(word);
      if (idx < 0) { err(`atW("${key}", "${word}"): the word is not in the spoken line "${plain}" — every word on screen must be part of what is said (captions.js)`); return c.start; }
      return atC(key, [...plain.slice(0, idx)].length);
    };
    const sec = (id) => $(`#sc-${id}`);
    const S = (id) => parseFloat(sec(id).dataset.start);
    const D = (id) => parseFloat(sec(id).dataset.duration);
    const ends = (id) => S(id) + D(id);
    return { tl, CAP, TT, TOTAL, at, atW, atC, end, S, D, ends, plainOf };
  };
})();
// genhaha:59e457919da0
