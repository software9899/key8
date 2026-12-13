// kit.js — code-drawn scene parts for the stage (y 230–950): flow diagram, plain dark map with person / bike icons, phone mock,
// big numbers, bars, one photo insert. Every builder appends into a container (a section's `.stage`) and schedules its own
// reveals on the timeline at the times you pass in (`at:` seconds — use B("a1") / B("a1","word") from captions).
//
//   const K = Kit(tl);
//   K.flow(".stage#st-idea", { items: [{ label: "ลูกค้าสั่ง", sub: "แอป", at: B("b1") }, { label: "ร้านทำ", at: B("b2") }], dir: "v" });
//   K.map("#st-map",   { pins: [{ x: 200, y: 520, kind: "person", label: "คุณ", at: 0.5 }, { x: 820, y: 180, kind: "pin", at: 1 }],
//                        routes: [{ from: 0, to: 1, via: [[200, 180]], at: 2, dur: 2, mover: "bike" }] });
//   K.phone("#st-app", { title: "สั่งอาหาร", rows: [{ t: "ข้าวมันไก่", sub: "ร้านป้าแดง", r: "฿55", at: 1 }], cta: { label: "สั่งเลย", at: 2, pressAt: 3.2 }, toast: { label: "ได้รับออเดอร์", at: 3.6 } });
//   K.stats("#st-n",  [{ n: 284, dec: 0, suffix: "%", label: "เพิ่มขึ้น", at: 1 }]);
//   K.bars("#st-b",   [{ label: "A", v: 80, text: "80%", at: 1 }, { label: "B", v: 35, text: "35%", at: 1.4 }]);
//   K.insert("#st-i", { src: "assets/user/photo.jpg", caption: "…", at: 1, until: 4 });   // only on a scene WITHOUT a diagram
// Pure functions of time: no Math.random / Date.now. Positions are in stage pixels (1080 × 720).
(function () {
  const NS = "http://www.w3.org/2000/svg";
  window.Kit = function (tl) {
    const $ = (s) => (typeof s === "string" ? document.querySelector(s) : s);
    const add = (parent, html) => { const t = document.createElement("template"); t.innerHTML = html.trim(); const n = t.content.firstElementChild; $(parent).appendChild(n); return n; };
    const esc = (s) => String(s ?? "").replace(/[<&]/g, (c) => (c === "<" ? "&lt;" : "&amp;"));
    const show = (el, t, o = {}) => tl.fromTo(el, { opacity: 0, y: o.y ?? 26, scale: o.scale ?? 0.94 }, { opacity: 1, y: 0, scale: 1, duration: o.d ?? 0.45, ease: "back.out(1.6)" }, t);
    const hideAt = (el, t, d = 0.3) => tl.to(el, { opacity: 0, duration: d, ease: "power1.inOut" }, t);
    // setter-driven tween: runs on every seek (GSAP suppresses onUpdate callbacks when seeking, setters always fire)
    const drive = (t0, dur, fn, ease = "none") => { let v = 0; const o = {}; Object.defineProperty(o, "v", { get: () => v, set: (x) => { v = x; fn(x); } }); return tl.fromTo(o, { v: 0 }, { v: 1, duration: dur, ease }, t0); };
    const count = (el, from, to, t, d = 1.1, dec = 0, suffix = "") => drive(t, d, (u) => { el.textContent = (from + (to - from) * u).toFixed(dec) + suffix; }, "power2.out");
    const ICON = {
      person: `<circle cx="0" cy="-22" r="11" fill="#f4f1ea"/><path d="M-16 20 Q-16 -8 0 -8 Q16 -8 16 20 Z" fill="#f4f1ea"/>`,
      bike: `<circle cx="-18" cy="10" r="12" fill="none" stroke="#f4b434" stroke-width="5"/><circle cx="18" cy="10" r="12" fill="none" stroke="#f4b434" stroke-width="5"/><path d="M-18 10 L-4 -10 L10 -10 L18 10 M-4 -10 L4 10 L-18 10" fill="none" stroke="#f4b434" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><path d="M8 -18 L14 -18" stroke="#f4b434" stroke-width="5" stroke-linecap="round"/>`,
      pin: `<path d="M0 22 C-22 -4 -20 -30 0 -30 C20 -30 22 -4 0 22 Z" fill="#ff7a6b"/><circle cx="0" cy="-12" r="7" fill="#0b1020"/>`,
      shop: `<path d="M-20 -6 L-16 -24 L16 -24 L20 -6 Z" fill="#7aa2ff"/><rect x="-16" y="-6" width="32" height="26" fill="#f4f1ea"/><rect x="-5" y="4" width="10" height="16" fill="#0b1020"/>`,
    };

    // ---------- flow: boxes joined by arrows, each appears at its `at` ----------
    const flow = (parent, { items, dir = "v", hot = -1, x = 90, y = 0, w = 900, h = 720 }) => {
      const root = add(parent, `<div style="position:absolute;inset:0"></div>`), n = items.length, els = [];
      const gap = 56;
      items.forEach((it, i) => {
        let bx, by, bw, bh;
        if (dir === "v") { bh = Math.min(170, (h - (n - 1) * gap) / n); bw = w; bx = x; by = y + i * (bh + gap); }
        else { bw = (w + 0 - (n - 1) * gap) / n; bh = Math.min(300, h); bx = x + i * (bw + gap); by = y + (h - bh) / 2; }
        const el = add(root, `<div class="node${i === hot ? " hot" : ""}" style="left:${bx}px;top:${by}px;width:${bw}px;height:${bh}px"><b>${esc(it.label)}</b>${it.sub ? `<small>${esc(it.sub)}</small>` : ""}</div>`);
        show(el, it.at ?? 0); els.push(el);
        if (i > 0) {
          const a = dir === "v" ? add(root, `<div class="arrow" style="left:${bx + bw / 2 - 4}px;top:${by - gap + 6}px;height:${gap - 26}px"></div>`)
                                : add(root, `<div class="arrow h" style="left:${bx - gap + 6}px;top:${by + bh / 2 - 4}px;width:${gap - 26}px"></div>`);
          tl.fromTo(a, dir === "v" ? { opacity: 0, scaleY: 0 } : { opacity: 0, scaleX: 0 }, dir === "v" ? { opacity: 1, scaleY: 1, duration: 0.3 } : { opacity: 1, scaleX: 1, duration: 0.3 }, (it.at ?? 0) - 0.25);
        }
        if (it.until != null) hideAt(el, it.until);
      });
      return { root, els };
    };

    // ---------- map: plain dark map, roads on a seeded grid, pins with person / bike / pin / shop icons, animated routes ----------
    const map = (parent, { pins = [], routes = [], at = 0, seed = 3 }) => {
      const box = add(parent, `<div class="map"></div>`);
      const svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", "0 0 1000 720"); box.appendChild(svg);
      let s = seed; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      let g = `<rect width="1000" height="720" fill="#0e1528"/>`;
      for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) if (rnd() > 0.15) g += `<rect x="${i * 120 + 14}" y="${j * 110 + 12}" width="${92 + rnd() * 10}" height="${80 + rnd() * 10}" rx="8" fill="#141d36"/>`;
      for (let i = 0; i < 10; i++) g += `<rect x="${i * 120 - 6}" y="0" width="12" height="720" fill="#1d2a4d"/>`;
      for (let j = 0; j < 8; j++) g += `<rect x="0" y="${j * 110 - 5}" width="1000" height="10" fill="#1d2a4d"/>`;
      g += `<path d="M-20 640 C200 560 380 700 600 600 S900 520 1020 580" fill="none" stroke="#17335e" stroke-width="46" stroke-linecap="round"/>`;
      svg.innerHTML = g;
      const mk = (html) => { const e = document.createElementNS(NS, "g"); e.innerHTML = html; svg.appendChild(e); return e; };
      show(box, at, { y: 0, scale: 0.98, d: 0.5 });
      const pe = pins.map((p) => {
        const outer = mk(""); outer.setAttribute("transform", `translate(${p.x} ${p.y})`);
        const inner = document.createElementNS(NS, "g"); outer.appendChild(inner);
        inner.innerHTML = `${ICON[p.kind || "pin"]}${p.label ? `<text x="0" y="${p.kind === "pin" ? 58 : 52}" text-anchor="middle">${esc(p.label)}</text>` : ""}`;
        tl.fromTo(inner, { opacity: 0, scale: 0.4, svgOrigin: "0 0" }, { opacity: 1, scale: 1.25, svgOrigin: "0 0", duration: 0.4, ease: "back.out(2)" }, p.at ?? at + 0.3);
        return inner;
      });
      routes.forEach((r) => {
        const A = pins[r.from], B = pins[r.to], pts = [[A.x, A.y], ...(r.via || []), [B.x, B.y]];
        const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), len = seg.reduce((a, b) => a + b, 0) || 1;
        const path = document.createElementNS(NS, "path");
        path.setAttribute("d", "M" + pts.map((p) => p.join(" ")).join(" L")); path.setAttribute("fill", "none"); path.setAttribute("stroke", r.color || "#f4b434");
        path.setAttribute("stroke-width", "10"); path.setAttribute("stroke-linecap", "round"); path.setAttribute("stroke-linejoin", "round");
        path.setAttribute("stroke-dasharray", len); path.setAttribute("stroke-dashoffset", len); path.setAttribute("opacity", "0.9");
        svg.insertBefore(path, svg.querySelector("g"));
        const at0 = r.at ?? at + 1, dur = r.dur ?? 2;
        let mv = null;
        if (r.mover) { mv = mk(ICON[r.mover]); mv.setAttribute("opacity", "0"); }
        drive(at0, dur, (u) => {
          path.setAttribute("stroke-dashoffset", len * (1 - u));
          if (mv) { let d = u * len, i = 0; while (i < seg.length - 1 && d > seg[i]) { d -= seg[i]; i++; } const f = Math.min(1, d / (seg[i] || 1)), a = pts[i], b = pts[i + 1];
            mv.setAttribute("transform", `translate(${(a[0] + (b[0] - a[0]) * f).toFixed(1)} ${(a[1] + (b[1] - a[1]) * f).toFixed(1)}) scale(1.4)`); mv.setAttribute("opacity", u > 0 ? "1" : "0"); }
        }, "power1.inOut");
      });
      return { box, pins: pe };
    };

    // ---------- phone mock: header, list rows, call-to-action button, tap ripple, toast ----------
    const phone = (parent, { title = "App", rows = [], cta = null, toast = null, at = 0 }) => {
      const ph = add(parent, `<div class="phone"><div class="scr"><div class="bar">${esc(title)}</div></div></div>`), scr = ph.querySelector(".scr");
      show(ph, at, { y: 40, scale: 0.96, d: 0.55 });
      rows.forEach((r) => { const e = add(scr, `<div class="row"><div><b>${esc(r.t)}</b>${r.sub ? `<small>${esc(r.sub)}</small>` : ""}</div>${r.r ? `<span class="r">${esc(r.r)}</span>` : ""}</div>`); show(e, r.at ?? at + 0.6, { y: 18, scale: 1, d: 0.4 }); });
      if (cta) {
        const b = add(scr, `<div class="cta">${esc(cta.label)}</div>`); show(b, cta.at ?? at + 1, { y: 20, scale: 1, d: 0.4 });
        if (cta.pressAt != null) {
          const tp = add(scr, `<div class="tap" style="left:50%;bottom:67px;top:auto;margin-top:0"></div>`);
          tl.fromTo(tp, { opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1.1, duration: 0.18, ease: "power2.out" }, cta.pressAt);
          tl.to(tp, { opacity: 0, duration: 0.3 }, cta.pressAt + 0.25);
          tl.to(b, { backgroundColor: "#1c8f6e", scale: 0.97, duration: 0.15 }, cta.pressAt);
        }
      }
      if (toast) { const t = add(scr, `<div class="toast">${esc(toast.label)}</div>`); show(t, toast.at, { y: -20, scale: 1, d: 0.35 }); if (toast.until) hideAt(t, toast.until); }
      return { ph, scr };
    };

    // ---------- big numbers (count up) ----------
    const stats = (parent, list, { top = 40 } = {}) => {
      const box = add(parent, `<div class="stats" style="top:${top}px"></div>`);
      list.forEach((s) => {
        const e = add(box, `<div class="stat"><div class="n">${s.suffix ? "0" + s.suffix : esc(s.text ?? s.n)}</div><div class="d">${esc(s.label)}</div></div>`);
        show(e, s.at ?? 0);
        if (typeof s.n === "number" && !s.text) count(e.querySelector(".n"), s.from ?? 0, s.n, s.at ?? 0, s.dur ?? 1.1, s.dec ?? 0, s.suffix ?? "");
      });
      return box;
    };

    // ---------- bars (v = 0–100) ----------
    const bars = (parent, list) => {
      const box = add(parent, `<div class="bars"></div>`);
      list.forEach((b) => {
        const e = add(box, `<div class="bar-row"><div class="lab"><span>${esc(b.label)}</span><span class="v">${esc(b.text ?? b.v + "%")}</span></div><div class="track"><div class="fill"></div></div></div>`);
        show(e, b.at ?? 0, { y: 18, scale: 1, d: 0.35 });
        tl.fromTo(e.querySelector(".fill"), { scaleX: 0 }, { scaleX: Math.max(0.02, b.v / 100), duration: 0.9, ease: "power2.out" }, (b.at ?? 0) + 0.2);
      });
      return box;
    };

    // ---------- one photo insert (the user's own file). Put it on its own scene — never over a diagram, map or phone. ----------
    const insert = (parent, { src, caption = "", at = 0, until = null }) => {
      const e = add(parent, `<div class="insert"><img src="${esc(src)}" alt=""/>${caption ? `<div class="cap2">${esc(caption)}</div>` : ""}</div>`);
      show(e, at, { y: 30, scale: 0.97, d: 0.5 }); if (until != null) hideAt(e, until);
      tl.fromTo(e.querySelector("img"), { scale: 1.0 }, { scale: 1.08, duration: Math.max(1, (until ?? at + 4) - at), ease: "none" }, at);
      return e;
    };

    return { add, show, hideAt, drive, count, flow, map, phone, stats, bars, insert, ICON };
  };
})();
// genhaha:40b37daf5e7d
