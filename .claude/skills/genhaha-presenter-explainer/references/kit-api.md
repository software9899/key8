# kit.js — stage parts

All builders append into a container (`"#st-<shot>"`, the `.stage` div, 1080×720 at y 230) and schedule reveals at the absolute times
you pass (`at:`). Get times from the voice: `B("a1")` (line start), `B("a1", "word")` (when the word is spoken), `S("map")` (scene start).
Create the kit with `const K = Kit(tl)` after `Motion(tl)`. Parts share `look.css` (classes `.node .arrow .map .phone .stat .bar-row .insert`).

```js
K.flow("#st-hook", { items: [{ label: "ลูกค้า", sub: "กดสั่งในแอป", at: B("a1") }, { label: "ร้าน", at: B("a2", "ร้าน") }, …],
                     dir: "v" /* or "h" */, hot: 2 /* highlighted index */, y: 20, h: 680 });       // boxes + arrows, 2–4 items

K.map("#st-map", { at: S("map") + 0.1,                     // plain dark map; coordinates are in a 1000 × 720 map box
  pins:   [{ x: 190, y: 560, kind: "bike", label: "ไรเดอร์", at: t }, { x: 520, y: 200, kind: "shop" }, { x: 830, y: 520, kind: "person", label: "คุณ" }],  // kinds: person bike pin shop
  routes: [{ from: 0, to: 1, via: [[190, 200]], at: t, dur: 1.4, mover: "bike", color: "#f4b434" }] });  // via = corner points (streets run on a 120 × 110 grid)

K.phone("#st-app", { title: "ติดตามออเดอร์", at: t,         // app-screen mock: header, rows, button, tap ripple, toast
  rows: [{ t: "รับออเดอร์แล้ว", sub: "…", r: "✓", at: t }], cta: { label: "รับของแล้ว", at: t, pressAt: t2 }, toast: { label: "…", at: t3, until: t4 } });

K.stats("#st-n", [{ n: 30, suffix: " นาที", label: "…", at: t }] /* or { text: "฿55", label: … } */, { top: 40 });   // big count-up numbers
K.bars("#st-b",  [{ label: "A", v: 80, text: "80%", at: t }, …]);                                          // v = 0–100
K.insert("#st-i", { src: "assets/user/photo.jpg", caption: "…", at: t, until: t2 });                       // the user's own photo — alone on its scene
```

Also available: `K.add(parent, html)`, `K.show(el, t)`, `K.hideAt(el, t)`, `K.drive(t0, dur, fn)` (setter-driven tween for custom
animation — use it instead of `onUpdate`, which GSAP skips when the renderer seeks), `K.count(el, from, to, t)`, `K.ICON`.
Several parts on one stage are fine (see the stats + bars scene in the template); move them with `style.top` so they do not overlap.
Labels: `<div class="lbl" style="top:240px">…<span class="l2 acc">…</span></div>` inside the stage, tween with `M.slam("#id", t)` / `M.hide("#id", t)`.
Own pictures: put files in `assets/user/` and use them only through `K.insert` or as an `<img>` on a scene of their own.
<!-- genhaha:40b37daf5e7d -->
