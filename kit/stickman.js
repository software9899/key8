/* KangKit · stickman style
 * Pure, deterministic canvas renderer: draw(ctx, data, T) depends only on its inputs.
 * Used by the studio (live preview) and by the server (frame-by-frame render), so both match.
 * data = { script:{title, shots:[{bg,layout,prop,face,pose,chip,lines[], start, end}]}, timeline:[{si,li,text,start,end}], total }
 */
(function (g) {
  "use strict";
  const W = 1080, H = 1920, OUT = "#141414";
  const BGS = { lemon:"#fbe9a0", mint:"#cdeedb", peach:"#fbd2bb", lilac:"#ddd2f3", sky:"#bfe0f5", rose:"#f7c9d2", sand:"#eadbbd", night:"#252b4d", teal:"#1f5f63", ink:"#2a2f3c" };
  const DARK = { night:1, teal:1, ink:1 };
  const LAYOUTS = ["solo","duo","big-prop","crowd"];
  const PROPS = ["none","coin","moneybag","heart","bulb","phone","question","star","check","clock","bolt","book","trophy","brain","chart","warning"];
  const FACES = ["happy","neutral","sad","worried","angry","surprised","think","smirk"];
  const POSES = ["stand","wave","point","think","cheer","shrug","walk","run","jump","thumbs","facepalm","present","dance"];
  // Camera moves per shot. "auto" picks a varied sequence so no two neighbouring shots look the same.
  const CAMS = ["auto","wide","push","pull","pan-left","pan-right","dutch","low","close"];
  // The cast. "Kang" is the host: spiky fish-bone hair tuft, red scarf, fish-bone badge. Friends have their own looks.
  const CAST = [
    { id:"kang", shirt:"#2f6fb3", hair:"#1d2340", hairStyle:"kang", scarf:"#e0312b", badge:true, shoes:"#1d2340" },
    { id:"ploy", shirt:"#f4a261", hair:"#6b3e1f", hairStyle:"bob", bow:"#e0312b", shoes:"#6b3e1f" },
    { id:"tum",  shirt:"#6fae6a", hair:"#2b2f3a", hairStyle:"curly", glasses:true, shoes:"#2b2f3a" },
  ];
  const DEMON = {id:"finance-demon",skin:"#e75b50",shirt:"#211b29",hair:"#202b43",hairStyle:"demon",shoes:"#202b43"};
  const host = (data,t) => {
    if(data?.presenter!=="finance-demon")return CAST[0];
    const line=data.timeline?.find(l=>t>=l.start&&t<l.end),si=line?.si||0;
    return {...DEMON,view:t===undefined?"front":["front","three-quarter","back","three-quarter","front"][si%5]};
  };
  const FONT = "Mitr, 'Noto Sans Thai', 'TLWG Typist', sans-serif";

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const easeBack = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const plain = (s) => String(s || "").replace(/[\[\]]/g, "");
  function shade(hex, f) { const n = parseInt(hex.slice(1), 16); const c = (v) => clamp(Math.round(v * f), 0, 255); return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`; }

  // Custom shot illustrations (sh.art = SVG string), decoded once and reused by every frame.
  const ART = new Map();
  function loadArt(data) {
    if (typeof Image === "undefined" || !data || !data.script) return Promise.resolve();
    return Promise.all(data.script.shots.filter((sh) => sh.art && !ART.has(sh.art)).map((sh) => new Promise((res) => {
      const img = new Image(), key = sh.art;
      img.onload = () => { ART.set(key, img); res(); };
      img.onerror = () => { ART.set(key, null); res(); };
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(key);
    })));
  }

  function make(ctx) {
    const stroke = (w = 6) => { ctx.lineWidth = w; ctx.strokeStyle = OUT; ctx.lineJoin = "round"; ctx.lineCap = "round"; };
    const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
    const txt = (s, x, y, size, col) => { ctx.fillStyle = col; ctx.font = `600 ${size}px ${FONT}`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(s, x, y); };

    function prop(name, x, y, s, t) {
      if (!name || name === "none") return;
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s); stroke(6);
      switch (name) {
        case "coin": ctx.fillStyle = "#ffcf3a"; ctx.beginPath(); ctx.arc(0, 0, 60, 0, 7); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 44, 0, 7); ctx.stroke(); txt("฿", 0, 4, 56, "#b8860b"); break;
        case "moneybag": ctx.fillStyle = "#d2a868"; ctx.beginPath(); ctx.moveTo(-26, -58); ctx.lineTo(26, -58); ctx.lineTo(14, -36); ctx.bezierCurveTo(80, -10, 78, 64, 0, 64); ctx.bezierCurveTo(-78, 64, -80, -10, -14, -36); ctx.closePath(); ctx.fill(); ctx.stroke(); txt("฿", 0, 18, 58, OUT); break;
        case "heart": ctx.fillStyle = "#e0312b"; ctx.beginPath(); ctx.moveTo(0, 50); ctx.bezierCurveTo(-90, -10, -50, -80, 0, -30); ctx.bezierCurveTo(50, -80, 90, -10, 0, 50); ctx.fill(); ctx.stroke(); break;
        case "bulb": for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.45; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 72, Math.sin(a) * 72 - 10); ctx.lineTo(Math.cos(a) * 96, Math.sin(a) * 96 - 10); ctx.stroke(); }
          ctx.fillStyle = "#ffe14d"; ctx.beginPath(); ctx.arc(0, -14, 50, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#b9c0cf"; rr(-24, 34, 48, 30, 6); ctx.fill(); ctx.stroke(); break;
        case "phone": { ctx.fillStyle = "#2b2f3a"; rr(-52, -92, 104, 184, 18); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#fff"; rr(-40, -76, 80, 148, 8); ctx.fill();
          const off = (t * 40) % 40; ["#f4a261", "#8ab17d", "#7fb3e6", "#f28c8c"].forEach((c, i) => { const yy = -70 + i * 40 - off; if (yy > -76 && yy < 54) { ctx.fillStyle = c; rr(-32, yy, 64, 26, 6); ctx.fill(); } }); break; }
        case "question": ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(0, 0, 60, 0, 7); ctx.fill(); ctx.stroke(); txt("?", 0, 6, 86, "#e0312b"); break;
        case "star": ctx.fillStyle = "#ffd23f"; ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 28 : 64, a = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.stroke(); break;
        case "check": ctx.fillStyle = "#2fb36a"; ctx.beginPath(); ctx.arc(0, 0, 58, 0, 7); ctx.fill(); ctx.stroke(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(-26, 2); ctx.lineTo(-6, 22); ctx.lineTo(28, -18); ctx.stroke(); break;
        case "clock": ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(0, 0, 64, 0, 7); ctx.fill(); ctx.stroke();
          ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(t * 1.2 - 1.57) * 44, Math.sin(t * 1.2 - 1.57) * 44); ctx.stroke();
          ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(t * 0.1) * 28, Math.sin(t * 0.1) * 28); ctx.stroke(); break;
        case "bolt": ctx.fillStyle = "#ffd23f"; ctx.beginPath(); ctx.moveTo(14, -72); ctx.lineTo(-38, 8); ctx.lineTo(-2, 8); ctx.lineTo(-16, 72); ctx.lineTo(40, -14); ctx.lineTo(4, -14); ctx.closePath(); ctx.fill(); ctx.stroke(); break;
        case "book": ctx.fillStyle = "#4f7bd9"; rr(-60, -74, 120, 148, 10); ctx.fill(); ctx.stroke(); ctx.fillStyle = "#fff"; rr(-40, -50, 80, 20, 4); ctx.fill(); break;
        case "trophy": ctx.fillStyle = "#ffcf3a"; ctx.beginPath(); ctx.arc(-58, -30, 24, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(58, -30, 24, 0, 7); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(-50, -64); ctx.lineTo(50, -64); ctx.quadraticCurveTo(48, 20, 0, 26); ctx.quadraticCurveTo(-48, 20, -50, -64); ctx.fill(); ctx.stroke();
          ctx.fillRect(-8, 26, 16, 26); ctx.strokeRect(-8, 26, 16, 26); ctx.fillStyle = "#8a5a2b"; rr(-40, 52, 80, 22, 4); ctx.fill(); ctx.stroke(); break;
        case "brain": ctx.fillStyle = "#f6a6b9"; [[-30, -20, 40], [22, -26, 40], [-36, 20, 36], [26, 18, 40], [0, -4, 36]].forEach(([a, b, r]) => { ctx.beginPath(); ctx.arc(a, b, r, 0, 7); ctx.fill(); ctx.stroke(); });
          ctx.beginPath(); ctx.arc(0, 0, 30, 0, 7); ctx.fill(); break;
        case "chart": ctx.fillStyle = "#fff"; rr(-80, -70, 160, 140, 12); ctx.fill(); ctx.stroke();
          [["#7fb3e6", .35], ["#f4a261", .6], ["#2fb36a", .9]].forEach(([c, h], i) => { const gg = clamp(t / 1.2) * h * 100; ctx.fillStyle = c; ctx.fillRect(-56 + i * 40, 52 - gg, 30, gg); ctx.strokeRect(-56 + i * 40, 52 - gg, 30, gg); }); break;
        case "warning": ctx.fillStyle = "#ffd23f"; ctx.beginPath(); ctx.moveTo(0, -70); ctx.lineTo(74, 60); ctx.lineTo(-74, 60); ctx.closePath(); ctx.fill(); ctx.stroke(); txt("!", 0, 26, 80, OUT); break;
      }
      ctx.restore();
    }

    function man(x, feet, s, look, face, pose, t, flip, seed) {
      if (look.id === "finance-demon" && ["dance","jump","cheer","run","walk","wave"].includes(pose)) pose="present";
      ctx.save(); ctx.translate(x, feet); ctx.scale((flip ? -s : s)*(look.view==="three-quarter"?.82:1), s);
      const headY = -390, hr = 74, neck = headY + hr, hip = -170;
      const sw = pose === "walk" ? Math.sin(t * 7) : pose === "run" ? Math.sin(t * 13) : 0;
      const hop = pose === "jump" ? Math.abs(Math.sin(t * 5.5)) * 70 : pose === "cheer" ? Math.abs(Math.sin(t * 5)) * 14 : pose === "dance" ? Math.abs(Math.sin(t * 8)) * 10 : 0;
      ctx.translate(0, -hop);
      if (pose === "run") ctx.rotate(0.12);
      if (pose === "dance") ctx.rotate(Math.sin(t * 4) * 0.08);
      if (look.id === "finance-demon") {
        stroke(10); ctx.strokeStyle=look.skin; ctx.beginPath(); ctx.moveTo(30,hip+20); ctx.bezierCurveTo(145,hip+90,170,hip-40,128,hip-60); ctx.stroke();
        ctx.fillStyle=look.skin; ctx.beginPath(); ctx.moveTo(120,hip-85); ctx.lineTo(112,hip-45); ctx.lineTo(151,hip-60); ctx.closePath(); ctx.fill();
      }
      if(look.id==="finance-demon"){
        ctx.fillStyle="#591c30";stroke(5);ctx.beginPath();ctx.moveTo(-38,neck+10);ctx.lineTo(38,neck+10);ctx.lineTo(76,-55);ctx.quadraticCurveTo(0,-30,-76,-55);ctx.closePath();ctx.fill();ctx.stroke();
      }
      // legs (with knees) and shoes
      const leg = (side) => {
        const hx = side * 10; let fx = side * 30, fy = 0, kx = side * 22, ky = hip / 2;
        if (pose === "walk" || pose === "run") { const k = side * sw * (pose === "run" ? 46 : 28); fx = side * 18 + k; kx = fx * 0.5 + (pose === "run" ? 26 : 8); fy = pose === "run" ? -Math.max(0, -side * sw) * 40 : 0; }
        if (pose === "jump") { const tuck = hop / 70; fx = side * 40; fy = -tuck * 40; kx = side * 52; ky = hip / 2 + tuck * 10; }
        if (pose === "dance") { fx = side * (40 + Math.sin(t * 8 + side) * 10); }
        stroke(10); ctx.strokeStyle = "#2b2f3a"; ctx.beginPath(); ctx.moveTo(hx, hip); ctx.quadraticCurveTo(kx, ky, fx, fy); ctx.stroke();
        ctx.fillStyle = look.shoes || OUT; ctx.beginPath(); ctx.ellipse(fx + side * 8, fy + 2, 30, 14, 0, 0, 7); ctx.fill(); stroke(4); ctx.stroke();
      };
      leg(-1); leg(1);
      // arms: end points relative to the shoulder line
      const shY = neck + 34, wv = Math.sin(t * 9) * 22, dn = Math.sin(t * 8);
      const A = {
        stand: [[-50, 150], [50, 150]], wave: [[-50, 150], [90 + wv * .3, -120 + wv]], point: [[-50, 150], [178, -12]], think: [[-55, 140], [36, -60]],
        cheer: [[-100, -130], [100, -130]], shrug: [[-118, -30], [118, -30]], walk: [[-40 - sw * 40, 140], [40 + sw * 40, 140]],
        run: [[-60 - sw * 60, 80], [60 + sw * 60, 80]], jump: [[-120, -110], [120, -110]], thumbs: [[-55, 140], [120, 10]],
        facepalm: [[-55, 140], [12, -98]], present: [[-62, 96], [170, 70]], dance: [[-110, -60 + dn * 70], [110, -60 - dn * 70]],
      }[pose] || [[-50, 150], [50, 150]];
      const hand = (ex, ey, i) => {
        ctx.fillStyle = look.skin || "#fff"; ctx.beginPath(); ctx.arc(ex, ey, 14, 0, 7); ctx.fill(); stroke(5); ctx.stroke();
        if (pose === "thumbs" && i === 1) { ctx.fillStyle = look.skin || "#fff"; rr(ex - 6, ey - 34, 13, 26, 6); ctx.fill(); ctx.stroke(); }
      };
      const arms = () => A.forEach(([ax, ay], i) => {
        const ex = ax, ey = shY + ay, mx = ax * 0.5 + (i ? 26 : -26), my = shY + ay * 0.5 + 20;
        stroke(10); ctx.strokeStyle = "#2b2f3a"; ctx.beginPath(); ctx.moveTo(i ? 18 : -18, shY); ctx.quadraticCurveTo(mx, my, ex, ey); ctx.stroke();
        hand(ex, ey, i);
      });
      if (pose !== "facepalm") arms();
      // body
      ctx.fillStyle = look.shirt; rr(-46, neck + 8, 92, hip - neck + 6, 24); ctx.fill(); stroke(7); ctx.stroke();
      if (look.id === "finance-demon") {
        ctx.fillStyle="#591c30";stroke(4);
        for(const side of [-1,1]){ctx.beginPath();ctx.moveTo(side*12,neck+14);ctx.lineTo(side*48,neck-30);ctx.lineTo(side*43,neck+7);ctx.lineTo(side*70,neck-8);ctx.lineTo(side*56,neck+40);ctx.lineTo(side*25,neck+60);ctx.closePath();ctx.fill();ctx.stroke();}
        if(look.view!=="back"){
          ctx.fillStyle="#e6ded2";ctx.beginPath();ctx.ellipse(0,neck+58,14,12,0,0,7);ctx.fill();ctx.stroke();ctx.fillRect(-8,neck+62,16,12);
          ctx.fillStyle=OUT;for(const x of [-6,6]){ctx.beginPath();ctx.ellipse(x,neck+57,3.5,4.5,0,0,7);ctx.fill();}ctx.fillRect(-1,neck+65,2,3);
        }
      }
      if (look.badge) { // fish-bone badge (the brand mark)
        ctx.save(); ctx.translate(14, neck + 70); ctx.strokeStyle = "#fff"; ctx.lineWidth = 5; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(16, 0); [-8, 0, 8].forEach((rx) => { ctx.moveTo(rx, -8); ctx.lineTo(rx + 4, 0); ctx.lineTo(rx, 8); }); ctx.moveTo(16, 0); ctx.lineTo(24, -7); ctx.moveTo(16, 0); ctx.lineTo(24, 7); ctx.stroke(); ctx.restore();
      }
      if (look.scarf) { // red scarf with two fluttering tails
        const fl = Math.sin(t * 6 + seed) * 10;
        ctx.fillStyle = look.scarf; stroke(5);
        rr(-40, neck - 4, 80, 22, 10); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-30, neck + 10); ctx.quadraticCurveTo(-62, neck + 30 + fl, -84, neck + 18 + fl * 1.6); ctx.lineTo(-74, neck + 40 + fl); ctx.quadraticCurveTo(-52, neck + 40, -26, neck + 18); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      // head
      if(look.id==="finance-demon")for(const side of [-1,1]){
        ctx.fillStyle=look.skin;stroke(5);ctx.beginPath();ctx.moveTo(side*58,headY-24);ctx.lineTo(side*110,headY-66);ctx.lineTo(side*87,headY+15);ctx.closePath();ctx.fill();ctx.stroke();
      }
      ctx.fillStyle = look.skin || "#fff"; ctx.beginPath(); ctx.arc(0, headY, hr, 0, 7); ctx.fill(); stroke(7); ctx.stroke();
      ctx.fillStyle = look.hair; stroke(6);
      if (look.hairStyle === "demon") {
        ctx.fillStyle="#251923";
        for (const side of [-1,1]) { stroke(5);ctx.beginPath();ctx.moveTo(side*20,headY-67);ctx.quadraticCurveTo(side*46,headY-94,side*42,headY-142);ctx.quadraticCurveTo(side*69,headY-91,side*37,headY-59);ctx.closePath();ctx.fill();ctx.stroke();ctx.strokeStyle="#823047";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(side*33,headY-71);ctx.quadraticCurveTo(side*51,headY-94,side*44,headY-119);ctx.stroke(); }
      } else if (look.hairStyle === "kang") { // swept fringe + three spikes like a fish bone
        ctx.beginPath(); ctx.arc(0, headY, hr, Math.PI * 1.05, Math.PI * 1.95); ctx.quadraticCurveTo(10, headY - 30, -hr * 0.95, headY - 18); ctx.fill(); ctx.stroke();
        [[-26, -118, -40], [2, -128, 0], [28, -116, 40]].forEach(([bx, ty, lean]) => { ctx.beginPath(); ctx.moveTo(bx - 14, headY - 62); ctx.lineTo(bx + lean * 0.5, headY + ty + 34 + Math.sin(t * 3 + bx) * 3); ctx.lineTo(bx + 14, headY - 62); ctx.closePath(); ctx.fill(); ctx.stroke(); });
      } else if (look.hairStyle === "bob") {
        ctx.beginPath(); ctx.moveTo(-hr - 8, headY + 34); ctx.quadraticCurveTo(-hr - 14, headY - hr - 10, 0, headY - hr - 8); ctx.quadraticCurveTo(hr + 14, headY - hr - 10, hr + 8, headY + 34); ctx.lineTo(hr - 10, headY + 34); ctx.quadraticCurveTo(hr - 6, headY - 34, 10, headY - 36); ctx.quadraticCurveTo(-hr + 6, headY - 30, -hr + 10, headY + 34); ctx.closePath(); ctx.fill(); ctx.stroke();
        if (look.bow) { ctx.fillStyle = look.bow; ctx.beginPath(); ctx.moveTo(40, headY - 62); ctx.lineTo(70, headY - 82); ctx.lineTo(70, headY - 46); ctx.closePath(); ctx.moveTo(40, headY - 62); ctx.lineTo(14, headY - 86); ctx.lineTo(16, headY - 46); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      } else { // curly
        for (let i = 0; i < 7; i++) { const a = Math.PI * (1.02 + i * 0.16); ctx.beginPath(); ctx.arc(Math.cos(a) * (hr - 6), headY + Math.sin(a) * (hr - 6), 24, 0, 7); ctx.fill(); ctx.stroke(); }
      }
      // face
      if(look.view==="back"){ctx.restore();return;}
      if(look.view==="three-quarter")ctx.translate(18,0);
      const blink = ((t + seed) % 3.4) < 0.12, ey = headY + 4, up = face === "think" ? -8 : 0;
      ctx.fillStyle = OUT; stroke(6);
      if (blink) { ctx.beginPath(); ctx.moveTo(-36, ey); ctx.lineTo(-14, ey); ctx.moveTo(14, ey); ctx.lineTo(36, ey); ctx.stroke(); }
      else if (face === "smirk") { for(const ex of [-25,25]){ctx.fillStyle="#f6c657";ctx.beginPath();ctx.ellipse(ex,ey,16,9,-.15,0,7);ctx.fill();ctx.stroke();ctx.fillStyle=OUT;ctx.beginPath();ctx.ellipse(ex+3,ey,3,8,0,0,7);ctx.fill();}ctx.beginPath();ctx.moveTo(-43,ey-23);ctx.lineTo(-12,ey-15);ctx.moveTo(12,ey-28);ctx.lineTo(43,ey-38);ctx.stroke(); }
      else if (face === "surprised") { [-25, 25].forEach(ex => { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(ex, ey, 15, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = OUT; ctx.beginPath(); ctx.arc(ex, ey, 7, 0, 7); ctx.fill(); }); }
      else if (face === "happy") { [-25, 25].forEach(ex => { ctx.beginPath(); ctx.arc(ex, ey + 4, 11, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }); }
      else { [-25, 25].forEach(ex => { ctx.fillStyle = OUT; ctx.beginPath(); ctx.ellipse(ex, ey + up, 9, 11, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(ex + 3, ey + up - 4, 3.2, 0, 7); ctx.fill(); }); }
      if (look.glasses) { stroke(5); ctx.beginPath(); ctx.arc(-25, ey, 20, 0, 7); ctx.moveTo(45, ey); ctx.arc(25, ey, 20, 0, 7); ctx.moveTo(-5, ey); ctx.lineTo(5, ey); ctx.stroke(); stroke(6); }
      if (face === "angry") { ctx.beginPath(); ctx.moveTo(-42, ey - 26); ctx.lineTo(-12, ey - 14); ctx.moveTo(42, ey - 26); ctx.lineTo(12, ey - 14); ctx.stroke(); }
      if (face === "worried" || face === "sad") { ctx.beginPath(); ctx.moveTo(-40, ey - 18); ctx.lineTo(-12, ey - 26); ctx.moveTo(40, ey - 18); ctx.lineTo(12, ey - 26); ctx.stroke(); }
      const my = headY + 38; ctx.beginPath();
      if (face === "happy") { ctx.fillStyle = "#e0312b"; ctx.moveTo(-22, my - 4); ctx.quadraticCurveTo(0, my + 28, 22, my - 4); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      else if (face === "sad" || face === "angry") { ctx.moveTo(-18, my + 8); ctx.quadraticCurveTo(0, my - 10, 18, my + 8); ctx.stroke(); }
      else if (face === "surprised") { ctx.ellipse(0, my + 6, 11, 14, 0, 0, 7); ctx.fillStyle = OUT; ctx.fill(); }
      else if (face === "worried") { ctx.moveTo(-18, my + 4); ctx.quadraticCurveTo(-9, my - 4, 0, my + 4); ctx.quadraticCurveTo(9, my + 12, 18, my + 4); ctx.stroke(); }
      else if (face === "smirk") { ctx.moveTo(-22,my);ctx.quadraticCurveTo(4,my+16,29,my-12);ctx.stroke(); }
      else if (face === "think") { ctx.moveTo(-10, my + 4); ctx.lineTo(16, my); ctx.stroke(); }
      else { ctx.moveTo(-14, my + 2); ctx.quadraticCurveTo(0, my + 10, 14, my + 2); ctx.stroke(); }
      if(look.id==="finance-demon"){ctx.fillStyle="#fff8df";stroke(2);for(const x of [-10,12]){ctx.beginPath();ctx.moveTo(x-4,my+1);ctx.lineTo(x+4,my+1);ctx.lineTo(x,my+12);ctx.closePath();ctx.fill();ctx.stroke();}}
      if (face === "happy" || look.id === "ploy") { ctx.fillStyle = "rgba(240,120,130,.45)"; ctx.beginPath(); ctx.ellipse(-48, ey + 26, 14, 8, 0, 0, 7); ctx.ellipse(48, ey + 26, 14, 8, 0, 0, 7); ctx.fill(); }
      if (face === "worried") { ctx.fillStyle = "#7fc6f2"; ctx.beginPath(); ctx.moveTo(62, headY - 40); ctx.quadraticCurveTo(76, headY - 14, 62, headY - 10); ctx.quadraticCurveTo(48, headY - 14, 62, headY - 40); ctx.fill(); stroke(4); ctx.stroke(); }
      if (face === "angry") { ctx.strokeStyle = "#e0312b"; ctx.lineWidth = 6; [[-1, 1], [1, -1]].forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(70 + a * 8, headY - 70 + b * 8); ctx.lineTo(70 - a * 8, headY - 70 - b * 8); ctx.stroke(); }); }
      if (pose === "facepalm") arms(); // hand drawn over the face
      ctx.restore();
    }

    function segments(s) { const out = []; const re = /\[([^\]]+)\]|([^\[]+)/g; let m; while ((m = re.exec(s))) out.push(m[1] != null ? { t: m[1], a: 1 } : { t: m[2], a: 0 }); return out; }
    function wrap(segs, maxW, font) {
      ctx.font = font; const lines = [[]]; let w = 0; const chunks = [];
      segs.forEach(sg => sg.t.split(/(\s+)/).forEach(p => { if (!p) return; if (ctx.measureText(p).width > maxW * 0.6) Array.from(p).forEach(ch => chunks.push({ t: ch, a: sg.a })); else chunks.push({ t: p, a: sg.a }); }));
      chunks.forEach(c => { const cw = ctx.measureText(c.t).width; const ws = /^\s+$/.test(c.t); if (w + cw > maxW && w > 0 && !ws) { lines.push([]); w = 0; } if (!(w === 0 && ws)) { lines[lines.length - 1].push(c); w += cw; } });
      return lines;
    }
    function sub(text, progress) {
      const font = `600 62px ${FONT}`;
      const lines = wrap(segments(text), 900, font).slice(0, 2);
      ctx.font = font; ctx.textBaseline = "middle"; ctx.textAlign = "left"; ctx.lineJoin = "round";
      const totalChars = lines.reduce((a, l) => a + l.reduce((b, c) => b + c.t.length, 0), 0); let seen = 0;
      lines.forEach((ln, i) => {
        const full = ln.reduce((a, c) => a + ctx.measureText(c.t).width, 0);
        let x = (W - full) / 2; const y = 1470 + i * 82;
        ln.forEach(c => {
          seen += c.t.length; const spoken = seen / Math.max(1, totalChars) <= progress + 0.02;
          ctx.lineWidth = 14; ctx.strokeStyle = OUT; ctx.strokeText(c.t, x, y);
          ctx.fillStyle = c.a ? "#ffe14d" : (spoken ? "#ffffff" : "#d9dbe3"); ctx.fillText(c.t, x, y); x += ctx.measureText(c.t).width;
        });
      });
    }
    function chip(text, k) {
      if (!text || k <= 0) return;
      const segs = segments(text), font = `600 58px ${FONT}`; ctx.font = font;
      const wd = segs.reduce((a, s) => a + ctx.measureText(s.t).width, 0), pw = Math.min(940, wd + 80), ph = 104, e = easeBack(k);
      ctx.save(); ctx.translate(W / 2, 330); ctx.scale(e, e);
      ctx.fillStyle = "#fff"; rr(-pw / 2, -ph / 2, pw, ph, 26); ctx.fill(); stroke(7); ctx.stroke();
      let x = -wd / 2; ctx.textBaseline = "middle"; ctx.textAlign = "left"; ctx.font = font;
      segs.forEach(s => { ctx.fillStyle = s.a ? "#e0312b" : "#1d2340"; ctx.fillText(s.t, x, 4); x += ctx.measureText(s.t).width; });
      ctx.restore();
    }

    /* ---------- opening title card: platforms use the first frame as the cover, so the video opens on its title ---------- */
    const TITLE_END = 1.5;
    function titleLines(title, maxW, font) {
      ctx.font = font; const words = [];
      const seg = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter("th", { granularity: "word" }) : null;
      for (const part of String(title).split(/(\s+)/)) { if (!part) continue; if (/^\s+$/.test(part)) { words.push(" "); continue; }
        if (ctx.measureText(part).width <= maxW || !seg) words.push(part); else for (const w of seg.segment(part)) words.push(w.segment); }
      // balanced wrap: aim for even lines so a short word is never left alone on the last line
      const total = ctx.measureText(words.join("")).width, n = Math.max(1, Math.ceil(total / maxW)), aim = Math.min(maxW, total / n * 1.15);
      const lines = [""];
      for (const w of words) { const cur = lines[lines.length - 1];
        if (cur && ctx.measureText(cur + w).width > aim) { if (w !== " ") lines.push(w); } else lines[lines.length - 1] = cur + w; }
      return lines.map(l => l.trim()).filter(Boolean).slice(0, 4);
    }
    /* ---------- opening hero scene (also the cover: frame 0 must already be complete, so nothing pops in) ----------
       sun rays + glow in the clip's own colours, one big focal picture from the clip itself, the host reacting, a little confetti.
       Layout, palette and cast vary with the title so a channel's covers do not all look alike. */
    function hashStr(str) { let h = 2166136261; for (const c of String(str)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
    function rng(seed) { return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    const CONFETTI = ["#e0312b", "#ffd23f", "#2fb36a", "#4f7bd9", "#f4a261", "#ff7eb6"];
    function sticker(item, x, y, s, tilt, T, i) {
      const bob = Math.sin(T * 2.2 + i * 1.7) * 10, r = 104 * s;
      ctx.save(); ctx.translate(x, y + bob); ctx.rotate(tilt + Math.sin(T * 1.6 + i) * 0.04);
      ctx.fillStyle = "rgba(0,0,0,.16)"; ctx.beginPath(); ctx.arc(8, 12, r, 0, 7); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); stroke(7); ctx.stroke();
      const img = item.art ? ART.get(item.art) : null;
      if (img) { const d = r * 1.55; ctx.drawImage(img, -d / 2, -d / 2, d, d); } else prop(item.prop, 0, 0, s * 1.05, T);
      ctx.restore();
    }
    function hero(data, T) {
      const title = data.script && data.script.title; if (!title || T >= TITLE_END) return;
      const shots = data.script.shots, sh0 = shots[0], seed = hashStr(title), R = rng(seed), variant = seed % 3;
      const bgKey = sh0.bg && BGS[sh0.bg] ? sh0.bg : "lemon", base = BGS[bgKey], dark = !!DARK[bgKey];
      const a = clamp((TITLE_END - T) / 0.25);
      ctx.save(); ctx.globalAlpha = a;
      // gentle push-out so the opening feels alive (frame 0 is still a complete picture)
      const z = 1.06 - 0.06 * clamp(T / TITLE_END); ctx.translate(540, 960); ctx.scale(z, z); ctx.translate(-540, -960);
      ctx.fillStyle = base; ctx.fillRect(-60, -60, W + 120, H + 120);
      // sun rays from behind the cast
      const cx = 540, cy = 1000; ctx.save(); ctx.translate(cx, cy); ctx.rotate(R() * 6 + T * 0.22);
      ctx.fillStyle = dark ? "rgba(255,255,255,.07)" : "rgba(255,255,255,.42)";
      for (let i = 0; i < 20; i++) { const a0 = i * Math.PI / 10; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 1700, a0, a0 + Math.PI / 20); ctx.closePath(); ctx.fill(); }
      ctx.restore();
      const glow = ctx.createRadialGradient(cx, cy, 40, cx, cy, 760); glow.addColorStop(0, dark ? "rgba(255,255,255,.22)" : "rgba(255,255,255,.75)"); glow.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
      // ground
      ctx.fillStyle = shade(base, dark ? 1.25 : 0.86); ctx.beginPath(); ctx.moveTo(-60, 1318); ctx.quadraticCurveTo(540, 1262, W + 60, 1322); ctx.lineTo(W + 60, H + 60); ctx.lineTo(-60, H + 60); ctx.fill();
      // ONE focal picture (the opening scene's own illustration, i.e. what the hook is about) + at most one small supporting one:
      // a cover must say a single thing at a glance; many small icons made every cover look the same.
      const arts = []; for (const sh of shots) if (sh.art && ART.get(sh.art) && !arts.includes(sh.art)) arts.push(sh.art);
      const main = arts.length ? { art: arts[0] } : { prop: sh0.prop && sh0.prop !== "none" ? sh0.prop : "question" };
      const second = arts.length > 1 ? { art: arts[1] } : null, left = variant !== 1; // focal side alternates between clips
      const fx = left ? 330 : 750, hx = left ? 790 : 300;
      sticker(main, fx, 1010, 2.25, left ? -0.06 : 0.06, T, 0);
      if (second && variant === 2) sticker(second, left ? 930 : 150, 790, 0.8, left ? 0.12 : -0.12, T, 1);
      // the host reacting to the picture (one friend only in one variant)
      const face = ["surprised", "happy", "think"][variant], t = T;
      const shadow = (x, w) => { ctx.fillStyle = "rgba(0,0,0,.12)"; ctx.beginPath(); ctx.ellipse(x, 1336, w, 16, 0, 0, 7); ctx.fill(); };
      if (variant === 0) { shadow(hx + 130, 46); man(hx + 130, 1330, 0.72, CAST[1 + (seed >>> 4) % 2], "surprised", "jump", t + .5, !left, 1.3); }
      shadow(hx, 70); man(hx, 1330, 1.05, host(data), face, "point", t, left, 0.2);
      // hook banner where the subtitles will be: fills the cover, gone once the narration starts
      const hook = sh0.chip, subAt = data.timeline && data.timeline[0] ? data.timeline[0].start : 0;
      if (hook && T < subAt) { const segs = segments(hook), font = `600 64px ${FONT}`; ctx.font = font;
        const wd = segs.reduce((acc, sg) => acc + ctx.measureText(sg.t).width, 0), bw = Math.min(980, wd + 110), bh = 120;
        ctx.save(); ctx.translate(540, 1530); ctx.rotate(-0.03);
        ctx.fillStyle = "rgba(0,0,0,.25)"; rr(-bw / 2 + 10, -bh / 2 + 12, bw, bh, 30); ctx.fill();
        ctx.fillStyle = OUT; rr(-bw / 2, -bh / 2, bw, bh, 30); ctx.fill();
        let x = -wd / 2; ctx.textBaseline = "middle"; ctx.textAlign = "left"; segs.forEach(sg => { ctx.fillStyle = sg.a ? "#ffd23f" : "#fff"; ctx.fillText(sg.t, x, 4); x += ctx.measureText(sg.t).width; });
        ctx.restore(); }
      // confetti
      for (let i = 0; i < 16; i++) { const px = ((i * 211 + (seed % 97)) % (W + 80)) - 40, sp = 90 + (i * 37) % 120, py = ((i * 137 + T * sp) % (H + 60)) - 30, rot = T * (1 + i % 3) + i;
        ctx.save(); ctx.translate(px, py); ctx.rotate(rot); ctx.fillStyle = CONFETTI[i % CONFETTI.length]; if (i % 3) ctx.fillRect(-9, -5, 18, 10); else { ctx.beginPath(); ctx.arc(0, 0, 6, 0, 7); ctx.fill(); } ctx.restore(); }
      ctx.restore();
    }
    function titleCard(data, T) {
      const title = data.script && data.script.title; if (!title || T >= TITLE_END) return;
      const a = clamp((TITLE_END - T) / 0.25); ctx.save(); ctx.globalAlpha = a; ctx.textBaseline = "middle"; ctx.textAlign = "center";
      let y = 340; // same height as the older title covers: clear of Instagram's 3:4 grid crop (top 240 px)
      if (data.brand) { ctx.font = `600 34px ${FONT}`; const bw = ctx.measureText(data.brand).width + 56;
        ctx.fillStyle = "#ffd84d"; rr(540 - bw / 2, y - 30, bw, 60, 30); ctx.fill(); stroke(5); ctx.stroke(); ctx.fillStyle = "#1d2340"; ctx.fillText(data.brand, 540, y + 2); y += 132; }
      const font = `600 76px ${FONT}`, lines = titleLines(plain(title), 880, font); ctx.font = font;
      lines.forEach((ln, i) => { const w = Math.min(1000, ctx.measureText(ln).width + 80), h = 128;
        ctx.fillStyle = OUT; rr(540 - w / 2 + 10, y - h / 2 + 12, w, h, 24); ctx.fill();
        ctx.fillStyle = "#fff"; rr(540 - w / 2, y - h / 2, w, h, 24); ctx.fill(); stroke(7); ctx.stroke();
        ctx.fillStyle = i > 0 && i === lines.length - 1 ? "#e0312b" : "#1d2340"; ctx.fillText(ln, 540, y + 4); y += h + 22; });
      ctx.restore();
    }

    /* ---------- camera ---------- */
    const ease = (x) => x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
    const easeOut = (x) => 1 - Math.pow(1 - x, 3);
    const AUTO = ["push", "pan-right", "low", "dutch", "pull", "close", "pan-left", "push", "low", "dutch"];
    function camOf(sh, si) {
      let c = sh.cam && sh.cam !== "auto" && CAMS.includes(sh.cam) ? sh.cam : AUTO[si % AUTO.length];
      if (c === "close" && sh.layout === "crowd") c = "pull";
      if (c === "close" && sh.layout === "big-prop") c = "push"; // the prop is the star of this shot
      return c;
    }
    // Scene point F appears at screen point S, zoom z, rotation r, extra vertical stretch sy (low angle).
    function camera(cam, k, focus, head, si) {
      const v = { F: focus, S: focus, z: 1, r: 0, sy: 1, dx: 0 };
      switch (cam) {
        case "wide": v.z = 1 + 0.04 * k; break;
        case "push": v.z = 1 + 0.24 * ease(k); v.S = [540, focus[1]]; break;
        case "pull": v.z = 1.32 - 0.3 * ease(k); v.S = [540, focus[1]]; break;
        case "pan-left": v.z = 1.14; v.dx = 95 - 190 * ease(k); break;
        case "pan-right": v.z = 1.14; v.dx = -95 + 190 * ease(k); break;
        case "dutch": v.z = 1.16 + 0.05 * k; v.r = (si % 2 ? -1 : 1) * 0.075; v.S = [540, focus[1]]; break;
        case "low": v.F = [540, 1330]; v.S = [540, 1400]; v.z = 1.06 + 0.06 * k; v.sy = 1.18; break;
        case "close": v.F = head; v.S = [540, 820]; v.z = 1.6 + 0.12 * ease(k); break;
      }
      return v;
    }

    function draw(data, T, opts) {
      opts = opts || {};
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const tl = data && data.timeline;
      if (!tl || !tl.length) { ctx.fillStyle = "#eef2fb"; ctx.fillRect(0, 0, W, H); man(540, 1300, 1.1, host(data,T), "think", "think", T, false, 0); txt(opts.emptyText || "", 540, 520, 58, "#1d2340"); return; }
      let idx = tl.findIndex(l => T >= l.start && T < l.end); if (idx < 0) idx = T < tl[0].start ? 0 : tl.length - 1;
      const L = tl[idx], si = L.si, sh = data.script.shots[si], st = T - sh.start, dur = Math.max(0.1, sh.end - sh.start);
      const bg = BGS[sh.bg] || BGS.lemon, k = clamp(st / dur);
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

      // layout: who stands where (solo / big-prop alternate sides so neighbouring shots differ)
      const FEET = 1330, side = si % 2 ? -1 : 1, mirror = (x) => side > 0 ? x : W - x;
      const fc = (sh.lines.length > 1 && L.li === sh.lines.length - 1 && sh.face === "neutral") ? "surprised" : sh.face;
      let hostX = 300, hostS = 1.05, focus = [540, 980];
      if (sh.layout === "solo") { hostX = mirror(300); focus = [540, 960]; }
      else if (sh.layout === "duo") { hostX = 270; hostS = 0.95; focus = [540, 950]; }
      else if (sh.layout === "big-prop") { hostX = mirror(220); hostS = 0.72; focus = [mirror(430), 980]; } // between prop and host so zooms keep both
      else { hostX = 540; hostS = 1.0; focus = [540, 960]; }
      if(data?.presenter==="finance-demon")hostS*=[1.18,.92,.78,1.1,1.28][si%5];
      const head = [hostX, FEET - 390 * hostS];

      // camera + entrance (whip from the side or zoom punch, alternating), shake on surprised / angry lines
      const cam = data?.presenter==="finance-demon"?["wide","push","wide","pan-left","close"][si%5]:camOf(sh, si), v = camera(cam, k, focus, head, si);
      const inT = si === 0 ? 1 : clamp(st / 0.34), inK = 1 - easeOut(inT);
      const whip = si % 2 === 1, dir = si % 4 === 1 ? 1 : -1;
      const sx0 = whip ? dir * 760 * inK : 0, zPunch = whip ? 0 : 0.28 * inK;
      const shakeK = (fc === "surprised" || fc === "angry") ? clamp(1 - (T - L.start) / 0.4) : 0;
      const shx = Math.sin(T * 90) * 12 * shakeK, shy = Math.cos(T * 77) * 9 * shakeK;
      ctx.save();
      ctx.translate(v.S[0] + v.dx + sx0 + shx, v.S[1] + shy);
      ctx.rotate(v.r);
      ctx.scale(v.z + zPunch, (v.z + zPunch) * v.sy);
      ctx.translate(-v.F[0], -v.F[1]);

      // ground (drawn wide so pans, tilts and zoom-outs never show an edge)
      ctx.fillStyle = shade(bg, DARK[sh.bg] ? 1.25 : 0.88);
      ctx.beginPath(); ctx.moveTo(-900, 1316); ctx.quadraticCurveTo(540, 1270, W + 900, 1326); ctx.lineTo(W + 900, H + 900); ctx.lineTo(-900, H + 900); ctx.fill();
      if (sh.bg === "night") { ctx.fillStyle = "#fff"; for (let i = 0; i < 30; i++) { ctx.globalAlpha = .4 + .4 * Math.sin(st * 2 + i); ctx.fillRect(((i * 197) % (W + 400)) - 200, 120 + ((i * 311) % 950), 5, 5); } ctx.globalAlpha = 1; }
      // soft shadow under feet
      const shadow = (x, w) => { ctx.fillStyle = "rgba(0,0,0,.10)"; ctx.beginPath(); ctx.ellipse(x, FEET + 6, w, 16, 0, 0, 7); ctx.fill(); };

      const pk = (t0) => clamp((st - t0) / 0.42);
      const img = sh.art ? ART.get(sh.art) : null;
      const pop = (x, y, s, t0) => { const kk = pk(t0); if (kk <= 0) return; const yy = y + Math.sin(st * 2.4) * 8, e = s * easeBack(kk);
        if (img) { const d = 200 * e * (s < 1.5 ? 1.4 : 1); ctx.drawImage(img, x - d / 2, yy - d / 2, d, d); } else prop(sh.prop, x, yy, e, st); };
      if (sh.layout === "solo") { shadow(hostX, 70); man(hostX, FEET, hostS, host(data,T), fc, sh.pose, st, side < 0, 0.2); pop(mirror(770), 860, 1.7, 0.35); }
      else if (sh.layout === "duo") { const fr = CAST[1 + (si % 2)]; shadow(270, 64); shadow(810, 64); man(270, FEET, 0.95, host(data,T), fc, sh.pose, st, false, 0.2); man(810, FEET, 0.95, fr, fc === "sad" ? "worried" : "happy", sh.pose === "point" ? "shrug" : sh.pose === "present" ? "thumbs" : "stand", st, true, 1.3); pop(540, 760, 1.1, 0.4); }
      else if (sh.layout === "big-prop") { pop(mirror(610), 860, 2.5, 0.25); shadow(hostX, 50); man(hostX, FEET, 0.72, host(data,T), fc, sh.pose === "stand" ? "present" : sh.pose, st, side < 0, 0.2); }
      else { [230, 540, 850].forEach((x) => shadow(x, 60)); man(230, FEET, 0.92, CAST[2], "happy", si % 2 ? "dance" : "cheer", st + .3, false, 2.1); man(540, FEET, 1.0, host(data,T), fc, sh.pose, st, false, 0.2); man(850, FEET, 0.92, CAST[1], "happy", si % 2 ? "jump" : "wave", st + .7, true, 1.3); pop(540, 700, 1.0, 0.45); }
      ctx.restore();

      // speed lines while whipping in
      if (whip && inK > 0.05) {
        ctx.save(); ctx.globalAlpha = inK * 0.55; ctx.strokeStyle = DARK[sh.bg] ? "#fff" : OUT; ctx.lineCap = "round";
        for (let i = 0; i < 14; i++) { const y = 260 + ((i * 137) % 1100), len = 160 + ((i * 83) % 240), x = ((i * 271) % W); ctx.lineWidth = 4 + (i % 3) * 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dir * len, y); ctx.stroke(); }
        ctx.restore();
      }
      // flash on zoom-punch entrances
      if (!whip && si > 0 && inK > 0.4) { ctx.fillStyle = `rgba(255,255,255,${(inK - 0.4) * 0.9})`; ctx.fillRect(0, 0, W, H); }

      // the first shot's chip waits for the opening title card to go
      chip(sh.chip, si === 0 && data.script.title ? clamp((T - TITLE_END) / 0.42) : pk(0.25));
      hero(data, T);
      titleCard(data, T);
      if (opts.subtitles !== false && T >= L.start - 0.05) sub(L.text, clamp((T - L.start) / Math.max(0.1, L.end - L.start)));
    }
    return { draw, TITLE_END };
  }

  g.KangKit = { W, H, BGS, LAYOUTS, PROPS, FACES, POSES, CAMS, CAST, plain, make, loadArt, style: "stickman" };
})(typeof window !== "undefined" ? window : globalThis);
