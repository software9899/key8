// sp-art.js — shadow-puppet (หนังตะลุง) art: leather-puppet silhouettes with PIERCED details + pierced scenery. Pure SVG strings, no filters.
// A piece = dark silhouette (<g class="s">) + holes (<g class="h">: the lamp shows through; sp-kit recolours every .h per frame by its distance to the lamp).
// Moving parts are drawn RELATIVE to their pivot (rest pose = hanging down); body parts are absolute, origin = feet centre, y up = negative, facing +x.
(function () {
  const SIL = "#1a0e07", EDGE = "#4b2a14";
  const S = (inner) => `<g fill="${SIL}" stroke="${EDGE}" stroke-width="2.5" stroke-linejoin="round">${inner}</g>`;
  const H = (inner) => `<g class="h" fill="#ffe0a0" stroke="#ffe0a0" stroke-width="1">${inner}</g>`;
  const dia = (x, y, r) => `<path d="M${x},${y - r}L${x + r * 0.7},${y}L${x},${y + r}L${x - r * 0.7},${y}Z"/>`;
  const chain = (x0, x1, y, step, r) => { let s = ""; for (let x = x0; x <= x1; x += step) s += dia(x, y, r); return s; };
  const dots = (pts, r) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("");
  const ring = (x, y, r, w = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke-width="${w}"/>`;
  const line = (d, w = 3) => `<path d="${d}" fill="none" stroke-width="${w}" stroke-linecap="round"/>`;
  const kanok = (x, y, s, rot = 0) => `<path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="M0,0C9,-9 6,-20 0,-32C-3,-20 -10,-12 0,0Z"/>`;   // กนก flame-leaf
  const star4 = (x, y, r) => `<path d="M${x},${y - r}L${x + r * 0.28},${y - r * 0.28}L${x + r},${y}L${x + r * 0.28},${y + r * 0.28}L${x},${y + r}L${x - r * 0.28},${y + r * 0.28}L${x - r},${y}L${x - r * 0.28},${y - r * 0.28}Z"/>`;

  // ------------------------------------------------------------------ puppets ------------------------------------------------------------------
  // parts: draw order = array order · {n, px, py, svg}: pivot (px,py) in puppet space; svg is relative to the pivot (body: px=py=0, absolute)
  const clown = {
    h: 330, legA: 24, armA: 30,
    parts: [
      { n: "armB", px: -4, py: -188, svg: S(`<path d="M-8,-2L8,-2L9,70Q9,82 0,82Q-9,82 -9,70Z"/><circle cx="0" cy="90" r="12"/>`) + H(dots([[0, 20], [0, 36], [0, 52]], 2.4)) },
      { n: "legB", px: -21, py: -66, svg: S(`<path d="M-11,0L11,0L13,54L31,56Q39,58 37,66L-13,66Z"/>`) + H(dia(1, 22, 4) + dia(1, 40, 3)) },
      { n: "body", px: 0, py: 0, svg:
        S(`<ellipse cx="6" cy="-128" rx="54" ry="62"/><path d="M-46,-104L58,-104L62,-60L-50,-60Z"/><rect x="-2" y="-206" width="26" height="34"/>
           <circle cx="16" cy="-238" r="38"/><circle cx="-10" cy="-234" r="10"/>
           <path d="M44,-244Q72,-238 64,-222Q56,-216 46,-220Z"/><ellipse cx="50" cy="-207" rx="15" ry="7"/><circle cx="44" cy="-196" r="9"/>
           <circle cx="-2" cy="-274" r="11"/><circle cx="16" cy="-284" r="13"/><circle cx="34" cy="-274" r="11"/>`)
        + H(`<ellipse cx="30" cy="-248" rx="7" ry="6"/>` + line("M32,-218Q46,-206 60,-220", 3) + chain(-38, 50, -104, 14, 4.2) + ring(6, -130, 24, 3.5) + ring(6, -130, 10, 3.5)
            + dots([[-30, -78], [-8, -80], [14, -78], [36, -80]], 3.2) + dots([[-8, -266], [4, -272], [16, -276], [28, -274], [38, -268]], 2.6) + `<circle cx="-12" cy="-234" r="3.5"/>`)
        + `<circle cx="32" cy="-248" r="3" fill="${SIL}"/>` },
      { n: "legF", px: 12, py: -66, svg: S(`<path d="M-11,0L11,0L13,54L31,56Q39,58 37,66L-13,66Z"/>`) + H(dia(1, 22, 4) + dia(1, 40, 3)) },
      { n: "armF", px: 12, py: -188, svg: S(`<path d="M-8,-2L8,-2L9,70Q9,82 0,82Q-9,82 -9,70Z"/><circle cx="0" cy="90" r="12"/>`) + H(dots([[0, 20], [0, 36], [0, 52]], 2.4) + dia(0, 70, 3)) },
    ],
  };

  const giant = {
    h: 700, legA: 13, armA: 24,
    parts: [
      { n: "armB", px: -70, py: -436, svg: S(`<path d="M-24,0L24,0L18,140Q18,164 0,166Q-18,164 -18,140Z"/><path d="M-20,166L-10,206L0,168L10,208L20,166Z"/>`) + H(`<rect x="-20" y="112" width="40" height="8" rx="3"/>` + dia(0, 50, 6) + dia(0, 80, 5)) },
      { n: "legB", px: -60, py: -100, svg: S(`<path d="M-36,0L30,0L26,86L46,88Q58,90 56,100L-40,100Z"/>`) + H(dia(-4, 40, 7) + dia(-4, 66, 5)) },
      { n: "body", px: 0, py: 0, svg:
        S(`<path d="M-104,-232L108,-232L140,-92L-132,-92Z"/><path d="M-86,-232L-98,-380Q-100,-446 -44,-466L62,-466Q116,-446 108,-380L98,-232Z"/>
           <rect x="-12" y="-492" width="54" height="34"/>
           <path d="M-34,-560Q-30,-610 28,-614Q78,-612 84,-566L86,-540L114,-528L102,-516L112,-506L84,-486Q50,-464 4,-474Q-38,-490 -36,-540Z"/>
           <path d="M-28,-596L-34,-652L-10,-626L6,-704L26,-630L52,-668L58,-600Z"/>
           <path d="M-36,-600Q-76,-560 -66,-500Q-56,-468 -40,-490Z"/><ellipse cx="-30" cy="-540" rx="12" ry="22"/>
           <path d="M24,-598L78,-584" stroke="${SIL}" stroke-width="10" fill="none"/>`)
        + H(`<path d="M-124,-100L-100,-100L-112,-132Z" fill="none"/>` + chain(-120, 128, -102, 16, 5.5) + [-90, -50, -10, 30, 70, 110].map((x) => kanok(x, -112, 1.5)).join("") + chain(-100, 112, -172, 26, 6)
            + chain(-96, 104, -240, 14, 3.4) + line("M-62,-420Q4,-356 70,-420", 4.5) + dots([[-34, -396], [-12, -380], [10, -376], [32, -382], [52, -398]], 4.5)
            + ring(6, -312, 28, 4.5) + ring(6, -312, 12, 4.5) + dia(-60, -300, 7) + dia(70, -300, 7)
            + `<circle cx="50" cy="-568" r="13"/>` + `<path d="M70,-506L78,-484L86,-506Z"/><path d="M88,-504L96,-482L104,-504Z"/>` + chain(54, 108, -514, 12, 3)
            + dia(-6, -614, 6) + dia(26, -616, 6) + kanok(6, -666, 0.9) + line("M-60,-560Q-56,-520 -46,-504", 3) + ring(-30, -512, 8, 3.5) + `<circle cx="104" cy="-540" r="5"/>`)
        + `<circle cx="54" cy="-568" r="5.5" fill="${SIL}"/>` },
      { n: "legF", px: 50, py: -100, svg: S(`<path d="M-30,0L50,0L54,86L80,90Q92,92 90,100L-34,100Z"/>`) + H(dia(10, 40, 7) + dia(10, 66, 5)) },
      { n: "jaw", px: 4, py: -490, svg: S(`<path d="M0,0L100,6L94,22Q58,50 8,34Z"/>`) + H(`<path d="M70,4L76,-14L84,4Z"/><path d="M88,6L95,-12L100,8Z"/>`) },
      { n: "armF", px: 78, py: -436, svg:
        S(`<path d="M-26,0L26,0L20,150Q20,176 0,178Q-20,176 -20,150Z"/><circle cx="0" cy="184" r="27"/><path d="M-8,196L8,196L14,334L-14,334Z"/>
           <path d="M-14,330Q-36,342 -46,384L-42,478Q0,508 42,478L46,384Q36,342 14,330Z"/>`)
        + H(line("M-42,392Q0,404 42,392", 5) + line("M-44,424Q0,436 44,424", 5) + line("M-42,456Q0,468 42,456", 5) + dots([[-26, 372], [0, 366], [26, 372]], 4) + dia(0, 60, 7) + dia(0, 100, 6)) },
    ],
  };

  // พระเอก / hero: crowned prince in a short wrap, sash and garland; the front arm carries a sword along its own line (hangs lowered, points up-forward when raised)
  const arm = (len = 96) => `<path d="M-9,-2L9,-2L8,${len}Q8,${len + 12} 0,${len + 12}Q-8,${len + 12} -8,${len}Z"/><circle cx="0" cy="${len + 20}" r="11"/>`;
  const hero = {
    h: 380, legA: 22, armA: 28,
    parts: [
      { n: "armB", px: -2, py: -246, svg: S(arm(96)) + H(dia(0, 30, 3.4) + dots([[0, 54], [0, 72]], 2.4)) },
      { n: "legB", px: -12, py: -80, svg: S(`<path d="M-10,0L10,0L11,70L28,72Q35,74 34,80L-12,80Z"/>`) + H(dia(0, 30, 3.4)) },
      { n: "body", px: 0, py: 0, svg:
        S(`<path d="M-30,-250L46,-250L40,-122L-28,-122Z"/><path d="M-34,-132L50,-132L60,-80L-44,-80Z"/><rect x="2" y="-278" width="22" height="34"/>
           <circle cx="14" cy="-304" r="30"/><path d="M40,-312Q62,-306 53,-294Q47,-290 40,-294Z"/>
           <path d="M-16,-324L-14,-354L2,-342L14,-386L26,-342L42,-354L44,-324Z"/><rect x="-18" y="-328" width="64" height="10" rx="3"/>
           <path d="M-30,-300Q-44,-280 -36,-256Q-26,-268 -22,-290Z"/>`)
        + H(chain(-22, 40, -244, 12, 3.6) + line("M-26,-238L40,-130", 5) + chain(-30, 54, -88, 14, 4) + kanok(8, -104, 1.25) + `<circle cx="27" cy="-308" r="4.4"/>`
            + dots([[-4, -340], [14, -352], [32, -340]], 2.6) + dots([[-8, -323], [6, -323], [20, -323], [34, -323]], 2) + dia(8, -190, 7))
        + `<circle cx="28" cy="-308" r="2.4" fill="${SIL}"/>` },
      { n: "legF", px: 10, py: -80, svg: S(`<path d="M-10,0L10,0L11,70L28,72Q35,74 34,80L-12,80Z"/>`) + H(dia(0, 30, 3.4)) },
      { n: "armF", px: 26, py: -246, svg: S(arm(96) + `<rect x="-14" y="124" width="28" height="7" rx="2"/><path d="M-3.5,130L3.5,130L3.5,320L0,334L-3.5,320Z"/>`) + H(dia(0, 30, 3.4) + dots([[0, 54], [0, 72]], 2.4) + line("M0,150L0,300", 2.2)) },
    ],
  };

  // ฤๅษี / hermit: robe, long beard, tall hat; the staff is planted in front (part of the body) and the front arm grips it in the "hold" pose
  const hermit = {
    h: 486, legA: 5, armA: 10,
    parts: [
      { n: "armB", px: -40, py: -292, svg: S(arm(100)) + H(dots([[0, 28], [0, 50]], 2.4)) },
      { n: "legB", px: -26, py: -48, svg: S(`<path d="M-12,0L12,0L13,38L30,40Q36,42 35,48L-14,48Z"/>`) },
      { n: "body", px: 0, py: 0, svg:
        S(`<path d="M-60,-300L58,-300L88,-34L-92,-34Z"/><ellipse cx="0" cy="-298" rx="66" ry="22"/><rect x="-8" y="-334" width="26" height="40"/>
           <circle cx="12" cy="-368" r="34"/><path d="M40,-382Q64,-374 54,-360Q48,-356 40,-360Z"/>
           <path d="M2,-346Q42,-342 46,-354L38,-250Q16,-210 -6,-250Z"/>
           <path d="M-22,-398L8,-488L38,-398Z"/><rect x="-24" y="-406" width="64" height="12" rx="4"/>
           <rect x="136" y="-420" width="10" height="420" rx="3"/><circle cx="141" cy="-434" r="14"/>`)
        + H(chain(-76, 76, -46, 16, 4) + kanok(-34, -130, 1.5) + kanok(22, -130, 1.5) + chain(-42, 46, -226, 14, 3.6) + ring(10, -262, 15, 3.5) + `<circle cx="28" cy="-372" r="4.5"/>`
            + line("M10,-336Q16,-292 8,-262", 3) + dots([[-14, -400], [0, -400], [14, -400], [28, -400]], 2.4) + dia(8, -444, 6) + ring(141, -434, 6, 3))
        + `<circle cx="29" cy="-372" r="2.4" fill="${SIL}"/>` },
      { n: "legF", px: 18, py: -48, svg: S(`<path d="M-12,0L12,0L13,38L30,40Q36,42 35,48L-14,48Z"/>`) },
      { n: "armF", px: 30, py: -292, svg: S(arm(100)) + H(dots([[0, 28], [0, 50]], 2.4)) },
    ],
  };

  // ลิง / monkey: hunched, long wagging tail, small crown — comic relief
  const marm = `<path d="M-8,-2L8,-2L10,76Q10,88 0,88Q-10,88 -10,76Z"/><circle cx="0" cy="96" r="11"/>`, mleg = `<path d="M-13,0L13,0L13,46L34,50Q40,52 39,62L-15,62Z"/>`;
  const monkey = {
    h: 270, legA: 18, armA: 28,
    parts: [
      { n: "tail", px: -34, py: -70, svg: S(`<path d="M0,0Q-66,-6 -78,-76Q-86,-142 -34,-152Q-46,-132 -42,-86Q-36,-38 10,-16Z"/>`) + H(dots([[-58, -58], [-62, -98], [-48, -134]], 3)) },
      { n: "armB", px: 8, py: -150, svg: S(marm) },
      { n: "legB", px: -14, py: -62, svg: S(mleg) },
      { n: "body", px: 0, py: 0, svg:
        S(`<ellipse cx="0" cy="-112" rx="44" ry="58"/><circle cx="-2" cy="-198" r="17"/><circle cx="30" cy="-196" r="35"/><ellipse cx="60" cy="-184" rx="20" ry="15"/>
           <circle cx="12" cy="-230" r="9"/><circle cx="27" cy="-237" r="10"/><circle cx="42" cy="-230" r="9"/>`)
        + H(`<circle cx="-2" cy="-198" r="8"/>` + `<path d="M18,-212Q31,-221 43,-211Q55,-213 63,-198Q70,-184 60,-174Q40,-165 22,-177Q10,-194 18,-212Z"/>` + line("M54,-176Q64,-170 72,-178", 3)
            + ring(2, -112, 18, 3.5) + chain(-34, 34, -64, 12, 3.4) + dots([[22, -234], [36, -238], [48, -232]], 2.2) + kanok(-8, -150, 1.0))
        + `<circle cx="42" cy="-203" r="4.6" fill="${SIL}"/><circle cx="68" cy="-190" r="2.6" fill="${SIL}"/><path d="M30,-216Q42,-221 52,-214" fill="none" stroke="${SIL}" stroke-width="5" stroke-linecap="round"/>` },
      { n: "legF", px: 14, py: -62, svg: S(mleg) },
      { n: "armF", px: 20, py: -150, svg: S(marm) + H(dots([[0, 30], [0, 50]], 2.4)) },
    ],
  };
  const PUPPETS = { clown, giant, hero, hermit, monkey };

  // ------------------------------------------------------------------ scenery (origin = base centre) ------------------------------------------------------------------
  const leaf = (len, ang, slits) => `<g transform="rotate(${ang})"><path d="M0,0Q${len * 0.4},${-len * 0.26} ${len},${-len * 0.06}Q${len * 0.5},${-len * 0.1} 0,${len * 0.05}Z"/></g>`;
  const leafHoles = (len, ang) => { let s = ""; for (let i = 1; i < 7; i++) { const x = len * (0.12 + i * 0.125); s += `<path d="M${x},${-len * 0.1 - 1}L${x - 5},${-len * 0.0}" transform="rotate(${ang})" fill="none" stroke-width="3" stroke-linecap="round"/>`; } return s; };
  const SCENERY = {
    palm: (h = 380) => {
      const ang = [-168, -140, -112, -80, -52, -22, -196].map((a) => a);
      return S(`<path d="M-9,0Q-18,${-h * 0.5} 4,${-h}L16,${-h}Q-2,${-h * 0.5} 11,0Z"/><g transform="translate(10 ${-h})">${ang.map((a) => leaf(150, a)).join("")}<circle cx="-4" cy="10" r="12"/><circle cx="14" cy="12" r="11"/></g>`)
        + H(`<g transform="translate(10 ${-h})">${ang.map((a) => leafHoles(150, a)).join("")}</g>`);
    },
    banana: (h = 300) => S(`<path d="M-14,0L-10,${-h * 0.8}L12,${-h * 0.8}L16,0Z"/><g transform="translate(0 ${-h * 0.8})">${[-165, -125, -60, -20].map((a) => `<g transform="rotate(${a})"><path d="M0,0Q70,-56 190,-34Q120,6 0,12Z"/></g>`).join("")}</g>`)
      + H(`<g transform="translate(0 ${-h * 0.8})">${[-165, -125, -60, -20].map((a) => `<g transform="rotate(${a})">${[50, 80, 110, 140, 165].map((x) => `<path d="M${x},-34L${x - 6},-4" fill="none" stroke-width="3.4" stroke-linecap="round"/>`).join("")}</g>`).join("")}</g>`
        + line(`M-6,${-h * 0.2}L8,${-h * 0.2}`, 3) + line(`M-6,${-h * 0.45}L8,${-h * 0.45}`, 3)),
    bamboo: (h = 420) => {
      let s = "", hh = "";
      [[-26, 1], [0, 0.86], [24, 0.94], [46, 0.7]].forEach(([x, k]) => {
        const top = -h * k;
        s += `<rect x="${x - 6}" y="${top}" width="12" height="${-top}" rx="3"/>`;
        for (let y = top + 50; y < -20; y += 62) { s += `<path d="M${x},${y}Q${x + 30},${y - 22} ${x + 66},${y - 10}Q${x + 30},${y - 4} ${x},${y}Z"/><path d="M${x},${y + 8}Q${x - 28},${y - 12} ${x - 60},${y - 2}Q${x - 26},${y + 4} ${x},${y + 8}Z"/>`; hh += `<path d="M${x - 5},${y} L${x + 5},${y}" stroke-width="3"/>`; }
      });
      return S(s) + H(hh);
    },
    mountains: (w = 520, h = 300) => S(`<path d="M${-w / 2},0L${-w * 0.28},${-h * 0.62}L${-w * 0.14},${-h * 0.4}L0,${-h}L${w * 0.2},${-h * 0.5}L${w * 0.3},${-h * 0.62}L${w / 2},0Z"/>`),
    temple: (s = 1) => `<g transform="scale(${s})">` + S(`<rect x="-190" y="-34" width="380" height="34"/><rect x="-126" y="-150" width="252" height="118"/>
        <path d="M-210,-150L-160,-184L-116,-252L116,-252L160,-184L210,-150Q156,-162 124,-178L-124,-178Q-156,-162 -210,-150Z"/>
        <path d="M-210,-150Q-228,-168 -216,-198Q-206,-172 -196,-158Z"/><path d="M210,-150Q228,-168 216,-198Q206,-172 196,-158Z"/>
        <path d="M-134,-252L-96,-286L-62,-336L62,-336L96,-286L134,-252Q96,-260 74,-270L-74,-270Q-96,-260 -134,-252Z"/>
        <path d="M-30,-336L-16,-404L-7,-466L0,-530L7,-466L16,-404L30,-336Z"/><path d="M-62,-336Q-76,-356 -66,-380Q-58,-358 -52,-344Z"/><path d="M62,-336Q76,-356 66,-380Q58,-358 52,-344Z"/>`)
      + H(`<path d="M-84,-48Q-84,-96 -64,-110Q-44,-96 -44,-48Z"/><path d="M44,-48Q44,-96 64,-110Q84,-96 84,-48Z"/><path d="M-16,-48Q-16,-116 0,-132Q16,-116 16,-48Z"/>` + chain(-170, 170, -20, 20, 4)
        + chain(-100, 100, -206, 20, 5) + chain(-60, 60, -300, 20, 4.4) + dia(0, -380, 6) + dia(0, -430, 5) + line("M-44,-228L44,-228", 3)) + `</g>`,
    boat: (s = 1) => `<g transform="scale(${s})">` + S(`<path d="M-150,-44Q-140,0 -70,0L70,0Q130,0 168,-60Q150,-40 126,-36L-120,-36Z"/><path d="M-40,-36L-28,-82L56,-82L70,-36Z"/><path d="M-150,-44Q-170,-62 -164,-86Q-150,-66 -140,-52Z"/><path d="M168,-60Q186,-84 176,-112Q164,-84 152,-64Z"/>`)
      + H(chain(-100, 100, -18, 18, 4) + `<rect x="-14" y="-72" width="20" height="26" rx="4"/><rect x="20" y="-72" width="20" height="26" rx="4"/>`) + `</g>`,
    wave: (w = 600) => { let d = `M0,0`; for (let x = 0; x < w; x += 60) d += `Q${x + 15},-22 ${x + 30},-6T${x + 60},0`; return S(`<path d="${d}L${w},40L0,40Z"/>`) + H(line(`M20,14L${w * 0.2},14`, 3) + line(`M${w * 0.4},24L${w * 0.7},24`, 3) + line(`M${w * 0.78},12L${w * 0.95},12`, 3)); },
    fence: (w = 300) => { let s = `<rect x="0" y="-70" width="${w}" height="9"/><rect x="0" y="-36" width="${w}" height="9"/>`, hh = ""; for (let x = 10; x < w; x += 46) { s += `<path d="M${x},0L${x},-96L${x + 8},-112L${x + 16},-96L${x + 16},0Z"/>`; hh += dia(x + 8, -80, 3); } return S(s) + H(hh); },
    hut: (s = 1) => `<g transform="scale(${s})">` + S(`<path d="M-120,-120L0,-250L120,-120Z"/><rect x="-96" y="-120" width="192" height="64"/><rect x="-110" y="-56" width="12" height="56"/><rect x="98" y="-56" width="12" height="56"/><rect x="-60" y="-56" width="12" height="56"/><rect x="48" y="-56" width="12" height="56"/><path d="M-130,-116L0,-262L130,-116L120,-112L0,-246L-120,-112Z"/>`)
      + H(`<rect x="-30" y="-110" width="60" height="44" rx="4"/>` + chain(-80, 80, -140, 20, 4) + dia(0, -188, 7)) + `</g>`,
    banyan: (h = 560) => S(`<path d="M-26,0Q-18,${-h * 0.4} -10,${-h * 0.62}L16,${-h * 0.62}Q26,${-h * 0.4} 34,0Z"/><path d="M-170,${-h * 0.62}Q-190,${-h * 0.86} -80,${-h * 0.92}Q-40,${-h * 1.08} 40,${-h * 0.98}Q150,${-h * 1.02} 178,${-h * 0.86}Q214,${-h * 0.7} 120,${-h * 0.62}Z"/><path d="M-120,${-h * 0.62}L-116,${-h * 0.16}L-108,${-h * 0.16}L-104,${-h * 0.62}Z"/><path d="M96,${-h * 0.62}L92,${-h * 0.2}L100,${-h * 0.2}L104,${-h * 0.62}Z"/>`)
      + H(`<path d="M-100,${-h * 0.84}Q-60,${-h * 0.9} -20,${-h * 0.84}" fill="none" stroke-width="3"/>` + dots([[-60, -h * 0.74], [0, -h * 0.8], [60, -h * 0.74], [110, -h * 0.82], [-130, -h * 0.74]], 3.4) + line(`M-4,${-h * 0.2}L8,${-h * 0.5}`, 3)),
    moon: (r = 90) => `<g class="moon"><circle r="${r}" fill="#fff0bd" opacity="0.95"/><circle r="${r * 0.62}" cx="${r * 0.16}" cy="-${r * 0.06}" fill="#ffe1a0" opacity="0.5"/></g>`,
    cloud: (w = 260) => S(`<path d="M0,0Q-20,-30 20,-34Q30,-62 70,-50Q100,-76 130,-44Q170,-52 176,-18Q${w},-16 ${w},0Z"/>`) + H(line("M30,-18Q60,-30 90,-18", 3) + line("M110,-14Q140,-28 160,-14", 3)),
  };

  // fx pieces (drawn by sp-kit)
  const PIECES = { dia, star4, kanok, ring, line, dots, chain, S, H };
  window.SP_ART = { PUPPETS, SCENERY, PIECES, SIL, EDGE };
})();
// genhaha:e7c3f6f7c9d4
