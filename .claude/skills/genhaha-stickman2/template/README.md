# Stick Man 2 — pen-doodle sketch kit (`stickman2-kit.js`, global `StickKit`)

Based on the stickman kit (everything below from the original API still works) with the **sketch skin** and the additions in the first section. Where the text below says `stickman`, the driver is `stickman2`; where it says cream/sky/night, the look here uses `bg: "paper"`.

## What is new in Stick Man 2
- **Sketch skin:** `K = StickKit("#svg", { wobble: 6, scan: false, sketch: true })` — marker-line wobble (SVG `feTurbulence`+`feDisplacementMap` on each scene's content, seed changes 6×/s, pure function of t), paper grain, floor scribble (`floor:false` to hide), optional scan-lines (`scan:true`).
- **Scenes:** `K.scene(id, { bg: "paper" })` (default look). `S.pop` content is wobbled; the camera push-in scales it.
- **Cast:** `hoodie` (red hoodie everyman) and `suit` (white shirt, black tie businessman); `sleeves` spec key (thick outlined sleeves), accessory `hoodie`.
- **Faces:** `wide confident excited flat nervous`.
- **Props:** `jar` (`api.fill(f)`), `cash` (`n`), `coin`, `piggy`, `wallcal` (`api.ticks(n)`), `yearchip` (`label`), `desk`, `coffee`, `snack`, `arrowup`, `arrowdown`, `splitline`.
- **`K.num(parent,{x,y,size,color,rot})`** → `.show(t, t0, { from, to, dur, prefix, suffix })` big green count-up number.
- **`K.chip(layer,{lines, small:true})`** neutral note chip.
- **Plates (Pro):** `K.plate(S, src)` / `K.plateOr(S, shotId, drawFallback)`; `plates.js` (`window.PLATES`) is written by `stickman2 plate`.

---
# Original stickman kit reference


Kit API reference for `stickman-kit.js` (global `StickKit`). Everything is drawn by code, so the only costs are the voice and (optionally) a music bed. `stickman new <slug>` copies the kit next to a working demo.

## Files
`stickman-kit.js` (global `StickKit`) · `stickman.css` (chips, subtitles; loaded after look.css) · `look.css` (fonts, canvas) · `motion.js` (time lookups `at/atW` + karaoke subtitles) · `gsap.min.js` · `cast.html` (cast sheet, see `stickman cast`).

## Style spec
- พื้นหลังสีเรียบเปลี่ยนทุกภาพ (ตัดแข็ง): cream `#faf4e3`, sky `#62b3e6` + เนินเขียว + ดวงอาทิตย์/เมฆ, night `#1d2253` + ดวงจันทร์/ดาว + พื้นน้ำตาล, split (ผนังเข้ม/พื้นอ่อน). ไม่มีเงา/เกรน/วิกเนต.
- เส้นขอบดำ `#141414` 5 px ทุกอย่าง, สีแบน, สีเน้น แดง `#d9202b` / ฟ้า / เหลือง.
- ก้าง: หัวกลมขาวใหญ่, ตัวเล็ก, แขนขาเส้นดำ, มือวงกลม, ผ้าพันคอแดง/แว่น/ผม (fringe, bun, bob), เสื้อ white/red/#hex.
- ชิปบนจอ (y 270–650): กล่องขาวมุมมน ขอบดำ 6 px, Kanit 700 54 px, คำเน้นแดงด้วย `[..]`, 1–3 ชิปซ้อน, แบบมีเลขวงกลมแดง.
- ซับล่าง (เริ่ม y 1488): ขาวหนา stroke ดำ 15 px ไม่มีแผ่นหลัง คำเน้นเหลือง.
- ตัวละครยืนที่ y ≈ 1410 (ก่อนซับ), props ลอยที่ y 700–1000.

## API (`const K = StickKit("#svg")`)
| Call | What |
| --- | --- |
| `K.scene(id, {bg, ground, horizon, deco})` → `S` | สร้างครั้งเดียว; ใส่เนื้อหาใน `S.pop`; `K.show(id, t)` สลับฉาก (คืน S) |
| `K.cuts([[t,"id"],…], TOTAL)(t)` | `{id,i,t0,t1,lt}` ใช้ตัดตามบรรทัด `at(key)` |
| `K.enter(S, lt)` / `K.camera(S,{x,y,z})` | เนื้อหาเด้งเข้า / push-in |
| `K.man(parent,{scarf,hair,glasses,shirt})` | `.at(x,floorY,scale,flip).face(name).pose(name,t,override)`; `.hold(prop,{dx,dy,s})` |
| poses | stand wave point shrug cheeks hold scroll sit walk jump lie (override ได้: `{R:[x,y],Rd:±1,heldAt:[x,y],dy,tilt,lf,rf}`) |
| faces | neutral happy sad worried surprised think angry tired sleep (กะพริบทุก ~3.2 s อัตโนมัติ) |
| `K.prop(parent, name, {x,y,s,rot,color,label,kind})` | `.pop(t,t0,{dur,wig,out,bob,dx,dy})` · `.static()` · `.set({x,y,s,rot})` · `.api` |
| props | clock(`api.set(h,m)`) phone(`api.scroll(px)`) calendar sofa chair table desk cup(`api.tick`) heart question excl bed moon bulb magnifier check cart doc book brain battery(`api.level(f)`) plug zzz bell card(kind:"star") tv timer thought(`api.inner`) bars |
| `K.bars(parent,{x,y,w,h,values,colors}).grow(t,t0)` | กราฟแท่ง (ความสูงเป็นภาพประกอบ) |
| `K.chip(layer,{lines,num,big,top}).show(tl, [t…], hideAt)` | ชิปป๊อปตามคำพูด; เตือนใน console ถ้าอยู่สั้นกว่า 0.6+0.08×ตัวอักษร |
| `K.sun/cloud/moon/stars(S,…)` · `K.slide(a,b,t,t0,d)` · `K.fmtTime(min)` · `K.backOut/ease/ramp/lerp` | ตัวช่วย |
| `StickKit.clock(tl, TOTAL, update)` | ขับทุกอย่างจาก t เดียว |

## Steps
1. `stickman new <slug> --title "…"` (demo) or `--blank`.
2. `captions.js`: 1 shot = 1 picture (3–5 s, 1–2 lines); numbers written the way they are spoken.
3. `index.html`: one `<section data-shot>` per shot, `LIST` cut points = `at(key)-0.12`, one `upd[id]` per scene.
4. `stickman voice` → `check` → `frames` → `cover` → `render`.

## Lessons
- ตัวละครต้องไม่ทับชิป (หัวเริ่ม ≈ y 940 ที่ scale 1.05): props แถว y ≤ 820 และ ≤ 3 ชิป.
- ท่านอน (`lie`) หมุนทั้งตัว -90°: ปรับ `M.y` ให้หลังชิดฟูก; อย่าใช้ flip กับ prop ที่มีตัวอักษร.
- ชื่อ `K.show` เรียกครั้งเดียวต่อเฟรมผ่าน `K.show(b.id,t)`; prop ที่ไม่ pop ให้ `.static()`.
- ซับ: คำที่ตัดคำไทยผิด (เช่น ซีรีส์) ใส่ `window.SUB_GLUE=[…]` ก่อน motion.js.
- ชิปท้ายบรรทัดมักอยู่สั้นเกินกฎ landing → ให้ขึ้นเร็วขึ้น/ย่อข้อความ (console เตือน).

## Cast (ตัวละครหลายคน) — `StickKit.cast`
`K.man(parent, "boss")` · `K.man(parent, { base:"boss", shirt:"#2a7" })` · `K.man(parent, { ...StickKit.cast.boss, shirt:"#2a7" })`. ใช้ preset เดียวต่อคนตลอดเรื่อง → หน้าตาเหมือนกันทุกฉาก (แต่ละคนกะพริบไม่พร้อมกันด้วย `off`).

Roster (18): hero (หัวล้านขาว+ผ้าพันคอแดง = เดิม) · heroine (bob+ผ้าพันคอ) · friend (spiky+หูฟัง) · boss (หัวล้าน+แว่น+เน็กไท, round) · grandma (ผมมวย+แว่น+ไม้เท้า, old) · grandpa (หนวด+ไม้เท้า, old) · kid · teen-girl (เปีย+โบว์) · student (กระเป๋า+เน็กไท) · doctor (หน้ากาก+เสื้อกาวน์+หูฟังแพทย์+บัตร) · chef (หมวกเชฟ+ผ้ากันเปื้อน+กระทะ) · worker (หมวกนิรภัย) · teacher (หางม้า+แว่น+หนังสือ) · angel (ฮาโล+ปีก) · devil (เขา+หาง) · cat-lady (ผมหยิก+แมว) · thief (หน้ากากโจร+beanie+ถุงเงิน) · king (มงกุฎ+ผ้าคลุม+เครา).

### Spec ของ `K.man` (ทุกคีย์ optional; ค่าเริ่มต้น = หน้าตาเดิม)
| key | ค่า |
| --- | --- |
| `hair` | none fringe bun bob long ponytail spiky curly bald-cap pigtails beard |
| `hairColor`, `skin` | `#hex` (หัวขาวเป็นค่าเริ่มต้น; skin ใช้กับมือด้วย) |
| `scarf` | true หรือ `#hex` · `glasses` true |
| `shirt` | white / red / `#hex` · `stripe:"#hex"` ลายขวาง · `coat:true|#hex` เสื้อกาวน์ · `pants`, `shoes` `#hex` |
| `body` | thin round tall short kid old (old = ก้มหน้า) |
| `accessories` | `glasses sunglasses tie[:#] hat:hardhat\|cap\|beanie\|chef\|crown\|halo[:#] horns headband[:#] mask[:thief] bag[:#] apron[:#] badge stethoscope headphones[:#] bow[:#] beard mustache cane wings[:#] cape[:#] tail[:#]` (hat สีเอง: `hat:beanie:#2b2b33`) |
| `hold` | `"book"` หรือ `{prop,s,dx,dy,rot,color}` — ถือในมือขวาตอนท่า `stand` (อัตโนมัติ), ท่าอื่นใช้ `heldAt` |
| `off`, `base` | เฟสกะพริบ · เริ่มจาก preset |
- ท่าใหม่: wave2 point-up sitchair run think facepalm clap carry bow lean arms-cross cheer fall (รวมของเดิม 12) — override `{talk:true}` ทำปากพูด.
- หน้าใหม่: smirk shout cry sleepy blush-love sweat-smile wink laugh (รวมเดิม 9).
- `man.headAt()` → `{x,y,r}` พิกัดหัวบนจอ (ไว้ชี้หางบับเบิล).

### Props เพิ่ม
stethoscope hardhat crown halo horns cane briefcase pan mic megaphone flag(`api.tick`) signboard(`label`) mug laptop umbrella balloon(`api.tick`) gift moneybag trophy key lock cat — ชื่อ alias `coffee-mug` `sign-board` `money-bag` ใช้ได้.

### Speech bubble & staging
| Call | What |
| --- | --- |
| `K.speech(parent,{text,x,y,tail:[tx,ty],kind:"say\|think\|shout",size,hl})` | บับเบิลขอบดำ Kanit 700, `\n` ขึ้นบรรทัด, `[คำ]` สีแดง; `.pop(t,t0,{out})` `.aim(tx,ty)` `.set({x,y})` — สร้างหลังตัวละครเพื่อให้อยู่บนสุด |
| `K.stage(S,[{who,x,y?,s?,to?,flip?,pose?,face?,ov?,talk?}], t)` | จัดหลายคนในฉาก: `to` = x ที่มองไป (กำหนด flip), `talk:true\|[t0,t1]` ปากขยับ; คืนค่า `headAt()` ของทุกคน |
- ขนาดแคนวาส: `StickKit("#svg",{W,H})` (ค่าเริ่มต้น 1080×1920).
- `cast.html` = แผ่นรวม preset/ท่า/หน้า/props 1920×1080 (10 วิ, 5 หน้า) ดูภาพได้ด้วย `stickman cast`.
- วางตัวละครสามคน: x = 200 / 540 / 880 ที่ scale 1.0–1.05; บับเบิลที่ y 560–840 (เหนือหัว ใต้ชิป).
<!-- genhaha:ba95890b09fd -->
