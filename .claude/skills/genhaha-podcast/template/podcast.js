// podcast.js — stage for a talking-heads dialogue (HyperFrames + GSAP): round avatar circles, the current speaker brightens.
// Every frame is a pure function of time. No Math.random, no Date.now.
//
//   const tl = gsap.timeline({ paused: true });  const M = Motion(tl);  const P = Podcast(tl, M);
//   P.topic("AI จะแย่งงานเราไหม", { eyebrow: "พอดแคสต์" });      small label at the top; call again with t to change topic
//   P.people();                                                   avatar circles + name tags for every speaker in video.json → speakers
//   P.talk();                                                     the circle of whoever speaks brightens/scales from their line start, others dim
//   P.note("งานซ้ำๆ เปลี่ยนก่อน", { t: B("c1"), until: B("d1"), speaker: "fon" })   optional short phrase under the people
//   M.subtitles();                                                karaoke lines (speaker name + words in the speaker's colour)
//
// Speakers come from window.SPEAKERS (written into timing.js from video.json): { id: { name, initial, role, color, deep } }.
(function () {
  // ---------- avatars: flat code-drawn busts (no photos, no emoji) ----------
  // video.json → speakers.<id>.avatar = { preset: "man|woman|neutral", hair: "short|side|curly|long|bun|buzz|none", skin: 1–5 or "#hex",
  //   shirt: "#hex", hairColor: "#hex", accessory: "none|glasses|headphones|headset|mic" }   or { photo: "assets/user/me.jpg" }   or "initial"
  const hx = (c) => { c = String(c).replace("#", ""); if (c.length === 3) c = [...c].map((x) => x + x).join(""); return [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16)); };
  const mixc = (a, b, f) => "#" + hx(a).map((v, i) => Math.round(v + (hx(b)[i] - v) * f).toString(16).padStart(2, "0")).join("");
  const SKIN = ["#f7dcc6", "#efc7a1", "#d9a577", "#a97550", "#6f4731"];
  const HAIRC = ["#25201e", "#4a3326", "#8a5a34", "#b9893f", "#6d6f78"];
  const PRESETS = ["man", "woman", "neutral"], HAIRS = ["short", "side", "curly", "long", "bun", "buzz", "none"], ACCS = ["none", "glasses", "headphones", "headset", "mic"];
  const DEFAULTS = [{ preset: "man", hair: "side", skin: 2, accessory: "headphones" }, { preset: "woman", hair: "long", skin: 3, accessory: "none" },
    { preset: "neutral", hair: "curly", skin: 4, accessory: "glasses" }, { preset: "woman", hair: "bun", skin: 1, accessory: "headset" }];
  const WOMAN = /Premwadee|Achara|Aria|Jenny|Sonia|Libby|Natasha|Emma|Ava|Michelle|Female|Kore|Coral|Nova|Shimmer/i, MAN = /Niwat|Guy|Davis|Ryan|Christopher|Eric|Roger|Male|Puck|Onyx|Echo/i;

  function resolveAvatar(s, k) {
    const a = s.avatar;
    if (a === "initial" || (a && a.preset === "initial")) return { initial: true };
    if (a && a.photo) return { photo: a.photo, focus: a.focus || "50% 35%", zoom: a.zoom || 1 };
    const d = { ...DEFAULTS[k % DEFAULTS.length] };
    const g = s.gender === "f" ? "woman" : s.gender === "m" ? "man" : WOMAN.test(s.voice || "") ? "woman" : MAN.test(s.voice || "") ? "man" : null;
    if (g && !(a && a.preset)) { d.preset = g; if (g === "woman" && d.hair === "side") d.hair = "long"; if (g === "man" && (d.hair === "long" || d.hair === "bun")) d.hair = "side"; }
    const o = { ...d, ...(typeof a === "object" && a ? a : {}) };
    o.skin = typeof o.skin === "number" ? SKIN[(o.skin - 1) % 5] : o.skin || SKIN[1];
    o.hairColor = o.hairColor || (typeof a === "object" && a && a.hairColor) || HAIRC[0];
    o.shirt = o.shirt || mixc(s.color || "#888888", s.deep || "#1a1d24", 0.3);
    o.accent = s.color || "#f0b46a";
    return o;
  }

  // draws one bust (viewBox 200×200, clipped by the round .av) and returns { svg, set({ dy, rot, blink, mouth }) }
  function drawBust(o) {
    const P = o.preset, man = P === "man", wom = P === "woman";
    const sk = o.skin, skd = mixc(sk, "#5a2f1e", 0.17), hc = o.hairColor, hcd = mixc(hc, "#000000", 0.35), sh = o.shirt, ink = "#22252b";
    const rx = man ? 37 : wom ? 33 : 35, kc = man ? 0.74 : wom ? 0.46 : 0.6, L = 100 - rx, R = 100 + rx;
    const head = `M${L} 90 C${L} 62 ${100 - rx * 0.6} 50 100 50 C${100 + rx * 0.6} 50 ${R} 62 ${R} 90 C${R} 118 ${100 + rx * kc} 134 100 134 C${100 - rx * kc} 134 ${L} 118 ${L} 90Z`;
    const bw = man ? 14 : wom ? 30 : 22;
    const body = `M${bw} 200 C${bw + 4} 166 56 152 88 148 L112 148 C144 152 ${200 - bw - 4} 166 ${200 - bw} 200Z`;
    const cl = mixc(sh, "#ffffff", 0.22);
    const neckline = man ? `<path d="M88 148 L100 172 L112 148Z" fill="${skd}"/><path d="M84 147 L100 176 L90 150Z M116 147 L100 176 L110 150Z" fill="${cl}"/>`
      : wom ? `<path d="M85 148 Q100 180 115 148Z" fill="${skd}"/>` : `<path d="M86 148 Q100 164 114 148Z" fill="${skd}"/>`;
    const fringe = {
      short: `M61 92 C56 54 78 42 100 42 C124 42 144 54 139 92 C136 76 130 68 120 64 C106 70 86 70 78 64 C70 70 64 80 61 92Z`,
      side: `M60 96 C52 52 82 39 106 42 C132 45 148 64 140 96 C138 82 133 72 124 65 C108 64 90 68 78 82 C72 86 66 90 60 96Z`,
      long: `M60 100 C52 52 82 39 106 42 C132 45 148 64 140 100 C138 84 132 72 122 66 C106 66 88 70 76 84 C70 90 66 94 60 100Z`,
      buzz: `M63 88 C60 57 80 48 100 48 C120 48 140 57 137 88 C132 72 124 63 100 63 C76 63 68 72 63 88Z`,
      curly: `<circle cx="66" cy="72" r="15"/><circle cx="77" cy="55" r="15"/><circle cx="94" cy="47" r="15"/><circle cx="111" cy="47" r="15"/><circle cx="127" cy="55" r="15"/><circle cx="136" cy="72" r="15"/><circle cx="62" cy="90" r="9"/><circle cx="138" cy="90" r="9"/>`,
      bun: `M61 92 C56 56 78 44 100 44 C124 44 144 56 139 92 C136 76 130 68 120 64 C106 70 86 70 78 64 C70 70 64 80 61 92Z`,
    }[o.hair];
    const isPath = o.hair !== "curly";
    const front = o.hair === "none" ? "" : `<g fill="${hc}" ${o.hair === "buzz" ? 'opacity="0.55"' : ""}>${isPath ? `<path d="${fringe}"/>` : fringe}</g>`;
    const back = o.hair === "long" ? `<path d="M60 92 C52 44 80 36 100 36 C122 36 148 44 140 92 L148 166 C130 176 70 176 52 166Z" fill="${hc}"/>`
      : o.hair === "bun" ? `<circle cx="100" cy="38" r="14" fill="${hc}"/>` : "";
    const locks = o.hair === "long" ? `<path d="M58 100 L52 160 C62 166 72 160 74 148 L72 104Z M142 100 L148 160 C138 166 128 160 126 148 L128 104Z" fill="${hc}"/>` : "";
    const bk = "#2c3038", acc = o.accent;
    const phones = `<path d="M60 94 C56 36 144 36 140 94" fill="none" stroke="${bk}" stroke-width="6" stroke-linecap="round"/><rect x="52" y="84" width="14" height="26" rx="6" fill="${bk}"/><rect x="134" y="84" width="14" height="26" rx="6" fill="${bk}"/><rect x="55" y="90" width="3" height="14" rx="1.5" fill="${acc}"/><rect x="142" y="90" width="3" height="14" rx="1.5" fill="${acc}"/>`;
    const A = { none: ["", ""],
      glasses: ["", `<g fill="none" stroke="${bk}" stroke-width="2.8"><rect x="69" y="84" width="25" height="19" rx="7"/><rect x="106" y="84" width="25" height="19" rx="7"/><path d="M94 92 Q100 89 106 92"/><path d="M69 90 L63 88 M131 90 L137 88"/></g>`],
      headphones: ["", phones],
      headset: ["", phones + `<path d="M58 108 C58 132 72 140 88 136" fill="none" stroke="${bk}" stroke-width="3" stroke-linecap="round"/><circle cx="90" cy="136" r="4.5" fill="${bk}"/>`],
      mic: [`<path d="M100 200 V180" stroke="${bk}" stroke-width="4"/><rect x="90" y="150" width="20" height="32" rx="10" fill="${bk}"/><path d="M93 160 H107 M93 166 H107 M93 172 H107" stroke="#ffffff" stroke-opacity=".22" stroke-width="1.6"/><rect x="88" y="176" width="24" height="4" rx="2" fill="${acc}"/>`, ""] }[o.accessory] || ["", ""];
    const brow = man ? 3.6 : wom ? 2.4 : 3;
    const lash = wom ? `<path d="M80.5 91.5 L78 90 M119.5 91.5 L122 90" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>` : "";
    const blush = wom ? `<circle cx="78" cy="110" r="7" fill="#e58a8a" opacity=".16"/><circle cx="122" cy="110" r="7" fill="#e58a8a" opacity=".16"/>` : "";
    const ear = `<ellipse cx="${L + 1}" cy="98" rx="6" ry="9" fill="${sk}"/><ellipse cx="${R - 1}" cy="98" rx="6" ry="9" fill="${sk}"/>`;
    const svg = `<svg viewBox="26 34 148 148" xmlns="http://www.w3.org/2000/svg">
<g class="bd">${back}<rect x="87" y="118" width="26" height="38" fill="${skd}"/><path d="${body}" fill="${sh}"/>${neckline}${locks}${A[0]}</g>
<g class="hd">${ear}<path d="${head}" fill="${sk}"/>${blush}${front}
<ellipse class="eL" cx="85" cy="95" rx="5.3" ry="4.5" fill="#fbf8f4"/><ellipse class="eR" cx="115" cy="95" rx="5.3" ry="4.5" fill="#fbf8f4"/><ellipse class="pL" cx="85.6" cy="95.4" rx="3.1" ry="3.5" fill="${ink}"/><ellipse class="pR" cx="115.6" cy="95.4" rx="3.1" ry="3.5" fill="${ink}"/>${lash}
<path d="M76 85 Q85 ${man ? 80 : 79} 94 ${man ? 84 : 83} M106 ${man ? 84 : 83} Q115 ${man ? 80 : 79} 124 85" fill="none" stroke="${o.hair === "none" ? hcd : hcd}" stroke-width="${brow}" stroke-linecap="round"/>
<path d="M100 99 Q95 110 101 111" fill="none" stroke="${skd}" stroke-width="2.2" stroke-linecap="round"/>
<path class="mo" d="" fill="#4a2326" stroke="#4a2326" stroke-width="2.4" stroke-linejoin="round"/>${A[1]}</g></svg>`;
    return { svg, set(el, st) {
      const bd = el.querySelector(".bd"), hd = el.querySelector(".hd");
      bd.setAttribute("transform", `translate(0 ${(st.dy * 0.4).toFixed(2)})`);
      hd.setAttribute("transform", `translate(0 ${st.dy.toFixed(2)}) rotate(${st.rot.toFixed(2)} 100 150)`);
      const k = 1 - st.blink, ry = Math.max(0.5, 4.5 * k).toFixed(2), rp = Math.max(0.4, 3.5 * k).toFixed(2);
      [["eL", ry], ["eR", ry], ["pL", rp], ["pR", rp]].forEach(([c, v]) => el.querySelector("." + c).setAttribute("ry", v));
      const y = 122, m = st.mouth;
      el.querySelector(".mo").setAttribute("d", `M91 ${y} Q100 ${(y + 3 - m).toFixed(2)} 109 ${y} Q100 ${(y + 4.4 + m * 15).toFixed(2)} 91 ${y}Z`);
    } };
  }

  window.Podcast = function (tl, M) {
    const $ = M.$, TOTAL = M.TOTAL, CAP = M.CAP;
    const SP = window.SPEAKERS || {};
    const ids = [...new Set(CAP.map((c) => c.speaker).filter(Boolean))].filter((id) => SP[id]);
    const mk = (cls, parent, tag = "div") => { const e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; };
    const txt = (cls, parent, text) => { const e = mk(cls, parent); e.textContent = text; return e; };
    const ACT = { s: 1.0, o: 1 }, IDLE = { s: 0.84, o: 0.55 };
    const people = {};

    // layout by head-count: centre x, centre y, diameter
    const layout = (n) => n <= 1 ? [[540, 760, 340]]
      : n === 2 ? [[300, 760, 300], [780, 760, 300]]
      : n === 3 ? [[220, 740, 236], [540, 740, 236], [860, 740, 236]]
      : [[300, 640, 230], [780, 640, 230], [300, 1000, 230], [780, 1000, 230]];

    const api = {
      topic(text, o = {}) {
        const box = $("#topic") || mk("topic", $("#stage")); box.id = "topic";
        const t = o.t ?? 0.05;
        const it = mk("item", box);
        if (o.eyebrow) txt("eb", it, o.eyebrow);
        txt("tt", it, text);
        if (!box.dataset.n) box.dataset.n = "0";
        const first = box.dataset.n === "0"; box.dataset.n = String(+box.dataset.n + 1);
        if (first) tl.set(it, { opacity: 1 }, 0);
        else tl.fromTo(it, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.4, ease: "power2.out", immediateRender: false }, t);
        if (o.until != null) tl.to(it, { opacity: 0, duration: 0.3, ease: "power1.in" }, o.until);
        return it;
      },

      people(o = {}) {
        const host = $("#people") || mk("", $("#stage")); host.id = "people";
        const pos = (o.layout || layout)(ids.length);
        ids.forEach((id, k) => {
          const s = SP[id], [cx, cy, d] = pos[k];
          const p = mk("person", host); p.dataset.id = id;
          p.style.cssText = `left:${cx - 210}px;top:${cy - d / 2}px;width:420px;--c:${s.color};--deep:${s.deep || "#1a1d24"};`;
          p.style.transformOrigin = `50% ${d / 2}px`;
          const box = mk("stagebox", p); box.style.cssText = `width:${d}px;height:${d}px;`;
          const halo = mk("halo", box); halo.setAttribute("data-layout-allow-overflow", ""); halo.style.cssText = `left:${-d * 0.45}px;top:${-d * 0.45}px;width:${d * 1.9}px;height:${d * 1.9}px;background:radial-gradient(circle, ${s.color}2e 0%, ${s.color}00 62%);`;
          const ring = mk("ring", box);
          const av = mk("av", box);
          const spec = resolveAvatar(s, k), life = { talk: [] };
          if (spec.photo) {          // the user's own photo: circle crop (file in assets/user/)
            const img = mk("ph", av, "img"); img.src = spec.photo; img.style.objectPosition = spec.focus; img.style.transform = `scale(${spec.zoom})`;
          } else if (spec.initial) {  // plain initial letter
            const ini = txt("ini", av, s.initial || [...s.name][0]); ini.style.fontSize = `${Math.round(d * 0.46)}px`;
          } else {
            const bust = drawBust(spec); av.insertAdjacentHTML("beforeend", bust.svg); life.bust = bust; life.svg = av.querySelector("svg");
          }
          txt("nm", p, s.name);
          if (s.role) txt("rl", p, s.role);
          people[id] = { el: p, halo, ring, d, av, spec, life };
        });
        return people;
      },

      // life: a pure function of time. Speaker: gentle bob + head tilt, mouth opens on every spoken syllable (timing.js chars), quick blink.
      // Listener: slow breathing, slow blink. Photos get breathing only.
      life() {
        const CH = (window.TTS_TIMING || {}).chars || [];
        ids.forEach((id, k) => {
          const P = people[id]; if (!P || (!P.life.bust && !P.spec.photo)) return;
          const ph = k * 1.9 + 0.7;
          const lines = CAP.map((c, i) => ({ c, i })).filter((x) => x.c.speaker === id);
          const spans = lines.map((x) => [x.c.start, x.c.said ?? x.c.end]);
          // syllable pulses: chars grouped into ≥0.17 s windows; each pulse has its own opening
          const pulses = [];
          lines.forEach(({ c, i }) => {
            const t1 = c.said ?? c.end, ch = CH[i];
            const ts = ch && ch.length ? [...new Set(ch.map((v) => +v.toFixed(2)))] : Array.from({ length: Math.max(1, Math.round((t1 - c.start) * 4.5)) }, (_, j) => c.start + j * 0.22);
            let last = -9;
            ts.forEach((t, j) => { if (t - last >= 0.17 && t < t1 - 0.05) { pulses.push({ t, a: 0.45 + 0.55 * Math.abs(Math.sin(i * 7.3 + j * 2.1)) }); last = t; } });
          });
          pulses.forEach((p, j) => { const nx = pulses[j + 1]; p.d = Math.min(0.2, nx ? nx.t - p.t : 0.2); });
          const blinks = []; for (let t = 1.2 + k * 1.1, j = 0; t < TOTAL; j++) { blinks.push(t); t += 2.6 + 2.2 * Math.abs(Math.sin(j * 1.7 + k)); }
          const speaking = (t) => { let v = 0; for (const [a, b] of spans) v = Math.max(v, Math.min(1, (t - a + 0.12) / 0.2, (b + 0.25 - t) / 0.25)); return Math.max(0, v); };
          const apply = (t) => {
            const sp = speaking(t);
            let mouth = 0; for (const p of pulses) if (t >= p.t && t < p.t + p.d) { mouth = p.a * Math.pow(Math.sin(Math.PI * (t - p.t) / p.d), 0.7); break; }
            if (sp > 0.5 && mouth < 0.12 && pulses.length) mouth = 0.08;
            let blink = 0; for (const b of blinks) { const dur = sp > 0.5 ? 0.16 : 0.34; if (t >= b && t < b + dur) { blink = Math.sin(Math.PI * (t - b) / dur); break; } }
            const breath = 0.9 * Math.sin(2 * Math.PI * 0.22 * t + ph);
            const dy = breath + sp * (-1.8 * Math.abs(Math.sin(2 * Math.PI * 0.85 * t + ph)) - 0.6 * mouth);
            const rot = sp * 1.6 * Math.sin(2 * Math.PI * 0.55 * t + ph) + breath * 0.15;
            if (P.life.bust) P.life.bust.set(P.life.svg, { dy, rot, blink, mouth: mouth * sp });
            else { const im = P.av.querySelector("img.ph"); if (im) im.style.transform = `scale(${(P.spec.zoom || 1) * (1 + 0.004 * breath + 0.012 * sp)}) translateY(${(dy * 0.6).toFixed(2)}px)`; }
          };
          const st = { t: 0 };
          tl.to(st, { t: TOTAL, duration: TOTAL, ease: "none", onUpdate: () => apply(st.t) }, 0);
          apply(0);
        });
      },

      // brighten whoever speaks, from their line's first moment; pulse ring while they talk
      talk(o = {}) {
        api.life();
        const dur = o.dur ?? 0.3;
        // merge consecutive lines of the same speaker into one speaking run
        const runs = [];
        CAP.forEach((c) => { const last = runs[runs.length - 1];
          if (last && last.id === c.speaker) last.end = c.said ?? c.end; else runs.push({ id: c.speaker, start: c.start, end: c.said ?? c.end }); });
        const first = runs.length ? runs[0].id : null;
        ids.forEach((id) => {
          const P = people[id]; if (!P) return;
          tl.set(P.el, id === first ? { scale: ACT.s, opacity: ACT.o } : { scale: IDLE.s, opacity: IDLE.o }, 0);
          tl.set(P.halo, { opacity: id === first ? 1 : 0 }, 0);
        });
        runs.forEach((r, i) => {
          const P = people[r.id]; if (!P) return;
          if (i > 0) {   // from this moment: speaker up
            tl.fromTo(P.el, { scale: IDLE.s, opacity: IDLE.o }, { scale: ACT.s, opacity: ACT.o, duration: dur, ease: "power2.out", immediateRender: false }, r.start);
            tl.fromTo(P.halo, { opacity: 0 }, { opacity: 1, duration: dur, ease: "power2.out", immediateRender: false }, r.start);
          }
          const next = runs[i + 1];
          const off = next ? next.start : r.end + 0.4;
          if (next || r.end + 0.4 < TOTAL - 0.2) {   // speaker down when the next run starts (or a moment after the last word)
            tl.fromTo(P.el, { scale: ACT.s, opacity: ACT.o }, { scale: IDLE.s, opacity: IDLE.o, duration: dur, ease: "power2.inOut", immediateRender: false }, off);
            tl.fromTo(P.halo, { opacity: 1 }, { opacity: 0, duration: dur, ease: "power2.inOut", immediateRender: false }, off);
          }
          // soft pulse rings while the voice is running, one per second
          for (let t = r.start + 0.15, k = 0; t < r.end - 0.3; t += 1.1, k++)
            tl.fromTo(P.ring, { scale: 1, opacity: 0.5 }, { scale: 1.32, opacity: 0, duration: 1.0, ease: "power1.out", immediateRender: false }, t);
        });
      },

      // one short phrase (hairline above it) between the people and the subtitles; at most one at a time
      note(text, o = {}) {
        const s = SP[o.speaker] || SP[ids[0]] || {};
        const n = mk("note", $("#stage")); n.style.setProperty("--c", s.color || "var(--accent)");
        if (o.y) n.style.top = `${o.y}px`;
        mk("ln", n); txt("tx", n, text);
        const t = o.t ?? 0.5;
        tl.fromTo(n, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.4, ease: "power3.out" }, t);
        tl.to(n, { opacity: 0, duration: 0.3, ease: "power1.in" }, o.until ?? t + 3);
        return n;
      },
    };
    api.avatar = { resolve: resolveAvatar, PRESETS, HAIRS, ACCS, SKIN, HAIRC };
    return api;
  };
})();
// genhaha:2358b87b825f
