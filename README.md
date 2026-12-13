# ก้างวิดีโอ (kang-video)

ระบบทำคลิปอธิบายแนวตั้งจากหัวข้อ แบบเดียวกับ Genhaha Video พิมพ์หัวข้อหรือให้ Claude เขียนบท ระบบจะทำเสียงพากย์ วาดการ์ตูนตัวไม้ขีดตามจังหวะเสียง เรนเดอร์ออกมาเป็น MP4 ขนาด 1080×1920 พร้อมซับ แล้วส่งลิงก์หน้าดูและดาวน์โหลดที่หมดอายุตามแพ็กเกจ

ใช้งานได้สามทาง ได้แก่ **สตูดิโอบนเว็บ** (เปิด `/`) **REST API** และ **MCP server** ที่ทำให้ Claude สั่งทำคลิปได้แบบเดียวกับที่คุณใช้ Genhaha

## เริ่มใช้งานเร็วที่สุด (Docker)

```bash
cp .env.example .env          # แก้ ADMIN_KEY และใส่คีย์ที่มี
docker compose up -d --build
```

เปิด `http://localhost:8787` ใส่ `ADMIN_KEY` ในช่องคีย์ API กด "ใช้บทตัวอย่าง" แล้วกด "สร้างเสียงพากย์" ตามด้วย "ดูสรุปก่อนเรนเดอร์" และ "ยืนยันเรนเดอร์" เมื่อเสร็จจะได้ลิงก์หน้าดูวิดีโอ

## ใช้บน Mac แบบ container (เสียงไทย Kanya + AI จากบัญชี claude ในเครื่อง ไม่ต้องใช้คีย์)

```bash
npm install          # ครั้งแรกครั้งเดียว (ใช้รัน Mac helper)
npm run up           # เปิด Docker Desktop, Mac helper (mac/helper.js) แล้ว build + start container
npm run down         # หยุดทั้งหมด
```

container ทำเว็บ เรนเดอร์ และ ffmpeg ส่วนเสียง `say -v Kanya` กับ `claude -p` เรียกผ่าน Mac helper ที่ฟังอยู่บน `127.0.0.1:8788` (ต้องมี token ใน `data/helper.token`) หัวหน้าเว็บจะแสดงเวอร์ชันและ build ถ้าแก้โค้ดแล้วยังไม่ได้ `npm run up` ใหม่ จะขึ้นเตือนสีแดง ใบรับรององค์กร (เช่น Zscaler) ใส่เป็น `certs/*.crt`

## รันบนเครื่องโดยไม่ใช้ Docker

ต้องมี Node.js 20 ขึ้นไป, ffmpeg, Chrome หรือ Chromium และ espeak-ng (ใช้เฉพาะตอนไม่มีคีย์ Google TTS)

```bash
npm install
npm run music                  # สร้างเพลงพื้นหลังที่แต่งด้วยโค้ด ไม่ติดลิขสิทธิ์
CHROME_PATH=/path/to/chrome ADMIN_KEY=dev-key npm start
npm test                       # ทดสอบครบทั้งสาย: บท → เสียง → ภาพตัวอย่าง → เรนเดอร์ → ดาวน์โหลด
```

## คีย์ที่ควรมี

`GOOGLE_TTS_API_KEY` ใช้ทำเสียงพากย์ไทยคุณภาพดี เปิดใช้ Cloud Text-to-Speech API ใน Google Cloud แล้วสร้าง API key ถ้าไม่ใส่ ระบบจะใช้ espeak-ng ซึ่งเสียงเป็นหุ่นยนต์ เหมาะไว้ทดสอบเท่านั้น

`ANTHROPIC_API_KEY` ใช้ให้เซิร์ฟเวอร์เขียนบทจากหัวข้อเอง (ปุ่ม "เขียนบทให้" และเครื่องมือ `write_script`) ถ้าสั่งผ่าน Claude ทาง MCP ไม่จำเป็นต้องมี เพราะ Claude เขียนบทแล้วส่งเข้ามาด้วย `set_script` เองได้

## ต่อกับ Claude ให้สั่งทำคลิปได้แบบ Genhaha

**Claude.ai (Custom connector)** ต้องนำเซิร์ฟเวอร์ขึ้นอินเทอร์เน็ตที่มี HTTPS ก่อน แล้วเพิ่ม connector ด้วย URL `https://โดเมนของคุณ/mcp?key=คีย์ของผู้ใช้` จากนั้นพิมพ์ใน Claude ว่า "ใช้ kang-video ทำคลิปอธิบาย..." ได้เลย

**Claude Desktop / Claude Code (stdio)** เพิ่มใน config ของ MCP:

```json
{
  "mcpServers": {
    "kang-video": {
      "command": "node",
      "args": ["/path/to/kang-video/src/mcp-stdio.js"],
      "env": { "KANG_API_KEY": "dev-key", "CHROME_PATH": "/path/to/chrome" }
    }
  }
}
```

เครื่องมือที่มี: `list_styles`, `get_style_guide`, `create_project`, `write_script`, `set_script`, `generate_voice`, `preview_frame` (ส่งภาพกลับให้ Claude ตรวจ), `confirm_plan`, `render` (ต้องมี `confirmed: true` หลังผู้ใช้ตกลงแล้ว), `job_status`, `my_videos`

## โครงสร้างระบบ

```
หัวข้อ ──► บท (JSON: ฉาก + ประโยค)          src/script.js
          │
          ▼
       เสียงพากย์ทีละประโยค + เวลา           src/tts/index.js
       (Google TTS หรือ espeak, ปรับความเร็วอัตโนมัติให้พอดีความยาว)
          │
          ▼
       วาดทุกเฟรมจากเวลา t                   kit/stickman.js  (ใช้ร่วมกันทั้งสตูดิโอและเครื่องเรนเดอร์)
       Chrome แบบไม่มีหน้าจอ → JPEG ทีละเฟรม  src/render/render.js
          │
          ▼
       ffmpeg: H.264 + เสียงพากย์ + เพลง (ลดเสียงเพลงตอนมีคนพูด) + ปรับความดัง -14 LUFS
          │
          ▼
       หน้าดู /v/:token และไฟล์ /f/:token/...  (หมดอายุตามแพ็กเกจ, ล้างอัตโนมัติทุก 15 นาที)
```

ไฟล์สำคัญ ได้แก่ `src/service.js` (ตรรกะหลัก คิวเรนเดอร์ การคืนเครดิตเมื่อเรนเดอร์ล้มเหลว) `src/accounts.js` (เครดิตฟรีรายวันกับกระเป๋าเงิน) `src/mcp.js` (เครื่องมือ MCP) และ `src/server.js` (REST API, `/mcp`, หน้าดูวิดีโอ)

เพราะภาพทุกเฟรมคำนวณจากเวลา t อย่างเดียว ภาพที่เห็นในสตูดิโอจึงตรงกับวิดีโอที่เรนเดอร์ออกมาทุกเฟรม และเรนเดอร์ซ้ำได้ผลเดิมเสมอ

## จัดการผู้ใช้และเครดิต

```bash
# สร้างผู้ใช้ใหม่ (ได้ api_key กลับมา)
curl -X POST localhost:8787/api/admin/users -H "x-api-key: $ADMIN_KEY" -H "content-type: application/json" -d '{"name":"ลูกค้า A","wallet":10}'
# เติมเครดิตกระเป๋า
curl -X POST localhost:8787/api/admin/users/<id>/credits -H "x-api-key: $ADMIN_KEY" -H "content-type: application/json" -d '{"add":20}'
```

ทุกคนได้เครดิตฟรีรายวัน (ค่าเริ่มต้น 2 เครดิต คลิปยาวไม่เกิน 75 วินาที รีเซ็ต 07:00 เวลาไทย) ส่วนเครดิตในกระเป๋าใช้กับคลิปยาวสูงสุด 10 นาทีและลิงก์อยู่ได้ 7 วัน คลิปยาวเกิน 2 นาทีคิดเครดิตเพิ่มนาทีละหนึ่งเท่า ถ้าเรนเดอร์ล้มเหลว ระบบคืนเครดิตให้อัตโนมัติ

## REST API โดยย่อ

ส่งคีย์ใน header `x-api-key` หรือ `Authorization: Bearer`

| เมธอด | เส้นทาง | ทำอะไร |
|---|---|---|
| GET | `/api/me`, `/api/styles` | ข้อมูลบัญชี เครดิต สไตล์ เพลง |
| POST | `/api/projects` | สร้างโปรเจกต์ `{title, style, language}` |
| POST | `/api/projects/:id/write-script` | ให้ Claude เขียนบท `{topic, seconds}` |
| PUT | `/api/projects/:id/script` | ตั้งบทเอง |
| POST | `/api/projects/:id/voice` | ทำเสียง `{speed, target_seconds, silent}` |
| GET | `/api/projects/:id/preview?t=3` | ภาพตัวอย่าง PNG ณ วินาทีที่กำหนด |
| POST | `/api/projects/:id/plan` | สรุปความยาวและเครดิตก่อนเรนเดอร์ |
| POST | `/api/projects/:id/render` | เรนเดอร์ `{confirmed:true, music}` |
| GET | `/api/jobs/:id?wait=1` | สถานะงาน เมื่อเสร็จจะมี `page_url` |

## เพิ่มสไตล์ใหม่

หนึ่งสไตล์คือไฟล์ kit หนึ่งไฟล์ในโฟลเดอร์ `kit/` ที่มีฟังก์ชัน `draw(data, t)` แบบไม่มีการสุ่มและไม่ใช้ timer กับรายการคำศัพท์ (พื้นหลัง ของประกอบ ท่าทาง) และคู่มือสำหรับ Claude แล้วลงทะเบียนใน `STYLES` ของ `src/script.js` ตัวอย่างที่ควรทำต่อคือกระดานดำ แผนที่ และกราฟเส้น

## ก่อนเปิดให้คนอื่นใช้จริง

เปลี่ยน `ADMIN_KEY` และตั้ง `PUBLIC_URL` เป็นโดเมนจริงหลัง HTTPS (เช่นวาง Caddy หรือ Nginx ไว้ด้านหน้า) ที่เก็บข้อมูลตอนนี้เป็นไฟล์ JSON บนดิสก์ เหมาะกับเครื่องเดียว ถ้าจะขยายหลายเครื่องให้ย้ายไป Postgres และเก็บไฟล์วิดีโอใน S3 หรือ Cloudflare R2 แทนดิสก์ แล้วแยก worker เรนเดอร์ออกเป็นเครื่องต่างหาก (เรนเดอร์คลิป 60 วินาทีใช้ CPU ประมาณ 1–2 นาทีต่อคลิป) สำหรับ connector บน claude.ai ที่เปิดให้คนทั่วไปใช้ ควรเปลี่ยนการยืนยันตัวตนจากคีย์ใน URL เป็น OAuth

เพลงที่ให้มาสร้างจากโค้ดจึงไม่ติดลิขสิทธิ์ ถ้าจะเพิ่มเพลงอื่น ใส่ไฟล์ใน `music/` แล้วเพิ่มรายการใน `music/tracks.json` และใช้เฉพาะเพลงที่มีสิทธิ์ใช้เชิงพาณิชย์เท่านั้น
# key8
