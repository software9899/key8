// free-kit.js — small helpers for the "free" style on top of svg-kit (K) and motion (M).
//   F.icon(parent, "plane", x, y, size, color, width)  lucide icon (24×24 grid) centred on x,y, size in px
//   F.icons                                             the icon names
//   F.clear()                                           clear the #cv canvas (call first in a SCENE function that draws on X)
//   F.split(sel)                                        wrap each character of an HTML label in <span class="ch"> for per-letter animation
// Rules as everywhere: build once, animate from t only (no timers, no Math.random — use K.prng(seed)).
(function () {
  window.FreeKit = function (K, cv) {
    const X = cv.getContext("2d");
    const icon = (p, name, x = 0, y = 0, size = 96, color = "currentColor", width = 2) => {
      const parts = (window.LUCIDE || {})[name];
      const o = K.g(p);
      if (!parts) return o;
      const s = size / 24;
      o.setAttribute("transform", `translate(${x - size / 2} ${y - size / 2}) scale(${s})`);
      for (const [tag, a] of parts) K.el(tag, { ...a, fill: "none", stroke: color, "stroke-width": width / s * 1, "stroke-linecap": "round", "stroke-linejoin": "round" }, o);
      return o;
    };
    const split = (sel) => {
      document.querySelectorAll(sel).forEach((el) => {
        const text = el.textContent; el.textContent = ""; el.style.opacity = "1"; // the letters carry the reveal now
        for (const ch of text) { const s = document.createElement("span"); s.className = "ch"; s.style.display = "inline-block"; s.style.opacity = "0"; s.textContent = ch === " " ? " " : ch; el.appendChild(s); }
      });
      return document.querySelectorAll(`${sel} .ch`);
    };
    return { X, icon, icons: Object.keys(window.LUCIDE || {}), clear: () => X.clearRect(0, 0, cv.width, cv.height), split };
  };
})();
// genhaha:a1cec595132f
