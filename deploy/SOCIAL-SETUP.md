# ช่องและโพสต์

เปิด `/channels` หลัง deploy ด้วย `zsh deploy/update.sh` สคริปต์จะเพิ่ม nginx location สำหรับ MP4 200 MB พร้อมตรวจ nginx ก่อน reload (ไฟล์ config `/etc/nginx/sites-available/key8.orgpert.com`)

## สิ่งที่เจ้าของต้องตั้งค่า

1. สร้างบัญชี/ช่องจริงบน YouTube, TikTok และ Facebook Page หน้าเว็บมีลิงก์และเตรียมชื่อ/แนวเนื้อหาได้ แต่ไม่ได้สร้างบัญชีภายนอกผ่าน API
2. ลงทะเบียนแอปและขอ API permissions ตามแพลตฟอร์ม การเชื่อมในรุ่นนี้ใช้ token จากการตั้งค่า developer ของเจ้าของ ไม่ใช่ปุ่ม OAuth login ในแอป
3. YouTube: access token ที่มี `youtube.upload` และ `youtube.readonly`; เพิ่ม refresh token, OAuth client ID/secret และเวลาหมดอายุเพื่อ refresh อัตโนมัติ
4. TikTok: Content Posting API Direct Post + `video.publish`; เพิ่ม refresh token, client key/secret และเวลาหมดอายุ การเผยแพร่สาธารณะต้องผ่านการตรวจแอป รูปแบบการใช้แอปต้องผ่านเกณฑ์ของ TikTok ด้วย ไม่รับประกันว่าการใช้งานส่วนตัวจะได้รับอนุมัติ
5. Facebook: Page access token ที่มี `pages_manage_posts`, `pages_read_engagement` และ Page ID ต้องตรงกับ `/me`; ใช้ Video API ลงวิดีโอบนเพจ ไม่ใช่โปรไฟล์ส่วนตัว ไม่ใช้ Reels publishing endpoint
6. Instagram (Reels): บัญชี IG ต้องเป็นบัญชีมืออาชีพ (Creator หรือ Business) เชื่อมได้สองแบบ
   - **ผ่าน Facebook Page** (Facebook Login): ผูก IG กับ Facebook Page แล้วใช้ token ที่มี `instagram_basic`, `instagram_content_publish`, `pages_read_engagement` ใส่ Instagram account ID (ตัวเลข ดูได้จาก `GET /{page-id}?fields=instagram_business_account`) token แบบนี้ต่ออายุเองไม่ได้ ใช้ token ระยะยาว
   - **ผ่าน Instagram Login**: token ขึ้นต้นด้วย `IG` ที่มี `instagram_business_basic`, `instagram_business_content_publish` ไม่ต้องใส่ ID ใส่วันหมดอายุ (60 วัน) แล้วระบบจะต่ออายุเองเมื่อเหลือไม่ถึง 7 วัน
   - ระบบอัปโหลดไฟล์ตรงไป Meta (resumable upload ไม่ต้องเปิดไฟล์เป็นลิงก์สาธารณะ) รอ Meta ประมวลผลแล้วจึงเรียก `media_publish` ครั้งเดียว ถ้า Meta แจ้งว่าเผยแพร่แล้วจะไม่เผยแพร่ซ้ำ
   - ผู้ชมเป็นสาธารณะเสมอ แคปชัน = ชื่อ + คำบรรยาย ไม่เกิน 2200 ตัวอักษรและ 30 แฮชแท็ก ความยาว 3 วินาทีถึง 15 นาที ระบบตรวจโควตาโพสต์ผ่าน API ต่อ 24 ชั่วโมงก่อนส่ง
   - โหมด development ของแอป Meta โพสต์ได้เฉพาะบัญชีที่มี role ในแอป ถ้าจะให้สมาชิกคนอื่นเชื่อม ต้องผ่าน App Review และ Business verification
7. เลือกไฟล์ MP4 H.264 <=200 MB และ <=10 นาที หรือคลิปที่เรนเดอร์เสร็จ ตรวจ preview/ผู้ชม/เนื้อหาเด็ก/การเปิดเผย AI ก่อนตั้งเวลา

## อัตโนมัติ

- แต่ละโพสต์มีเวลาของตนเอง คิวตรวจทุก 15 วินาที ทำทีละงาน ไฟล์ถูกสำเนาแยกจากไฟล์ต้นฉบับเพื่อไม่เสียเมื่อคลิปต้นฉบับหมดอายุ
- เมื่อเซิร์ฟเวอร์ปิด คิวหยุด เมื่อเปิดจะส่งงานที่เลยเวลา หากหยุดระหว่างอัปโหลด ระบบจะให้ตรวจปลายทางก่อนส่งซ้ำ การกดส่งซ้ำต้องยืนยันว่าตรวจแล้วเพื่อหลีกเลี่ยงโพสต์ซ้ำ
- `processing` หมายถึงแพลตฟอร์มรับไฟล์แต่ยังประมวลผล ไม่ใช่เผยแพร่สำเร็จ YouTube แสดง privacy ที่แพลตฟอร์มรายงานจริง
- แผนสร้างต่อเนื่องใช้รายการหัวข้อ มีช่วงห่างขั้นต่ำหนึ่งชั่วโมง ทำผ่าน batch เดิมแล้วตั้งคิว YouTube/Facebook หลังเรนเดอร์เสร็จ แผนถูกสร้างเป็น paused; เจ้าของกดเริ่มเมื่อพร้อม
- TikTok ต้องผ่านหน้าตรวจคลิป/creator/privacy/consent รายคลิปก่อนตั้งเวลา จึงไม่ใช้การสร้างแล้วโพสต์โดยไม่มีหน้าตรวจสำหรับแผนต่อเนื่อง
- Production ปัจจุบันปิด render และไม่มี AI ที่พร้อมสำหรับสมาชิกทุกคน จึงบันทึกแผนได้ แต่เริ่มแผนไม่ได้จนตั้งค่า AI/renderer; อย่าเปิด Chromium บน shared server ที่หน่วยความจำไม่พอ อัปโหลดไฟล์จาก local แล้วตั้งเวลาโพสต์ได้โดยไม่ต้องเปิด renderer

## ข้อมูลและการสำรอง

Token เข้ารหัส AES-256-GCM ใน `data/social_channels` กุญแจ `data/social.key` สิทธิ์ 0600 ต้องสำรองพร้อมข้อมูลแต่ไม่เผยแพร่/commit กุญแจนี้ การเปลี่ยน ADMIN_KEY ไม่กระทบ token

คิว `data/social_posts`, แผน `data/social_campaigns`, ต้นฉบับ `data/social_assets`, ไฟล์ `data/files/social` งานสำเร็จ/ยกเลิกจะลบสำเนาของงาน ต้นฉบับอัปโหลดต้องลบผ่านหน้าเว็บ งาน failed/review เก็บไฟล์ไว้จนยกเลิกหรือส่งสำเร็จ

## ตรวจสอบ

`node --test test/social.test.js test/voice-queue.test.js` ทดสอบ API adapters ด้วย mock และสิทธิ์/คิว/การรีสตาร์ต ไม่ได้ยืนยันการผ่าน app review หรือการโพสต์จริง ต้องทดสอบ private/test account หลังใส่ credentials จริงก่อนเปิดใช้งานสาธารณะ

อ้างอิง: https://developers.google.com/youtube/v3/docs/videos/insert , https://developers.tiktok.com/docs/en/content-posting-api-reference-direct-post , https://developers.tiktok.com/docs/en/content-sharing-guidelines , https://developers.facebook.com/docs/video-api/guides/publishing/ , https://developers.facebook.com/docs/instagram-platform/content-publishing/

## จับคู่แนวช่องและจัดคิว

หน้า `/channels` มีคลัง 10 แนว (หนังผี, การเงิน, รถ, อาหาร, ท่องเที่ยว, เทคโนโลยี, สุขภาพ, เกม, ความรู้, ธุรกิจ) และรูปแบบการเล่า 8 แบบ เลือกผสมได้ ปุ่มเตรียมครบทุกแนวสร้างโปรไฟล์ร่าง 30 รายการ ไม่สร้างบัญชีจริง ไม่โพสต์ และกดซ้ำไม่สร้างรายการซ้ำ สไตล์ภาพที่เรนเดอร์รองรับยังเป็น stickman

แต่ละช่องแก้หมวด คำสำคัญ กลุ่มผู้ชม น้ำเสียง รูปแบบการเล่า เขตเวลา เวลาโพสต์ จำนวนต่อวัน และช่วงห่างขั้นต่ำได้ เลือกช่องก่อนสร้างคลิปที่ `/studio?channel=...` เพื่อใส่ brief ในการเขียนบท

หน้า `/my` จับคู่ชื่อและบทกับหมวด/คำสำคัญของช่องแบบกฎที่อธิบายได้ ไม่เรียก AI เพิ่ม คะแนนเป็นความตรงของเนื้อหา ไม่ใช่โอกาสทำเงินหรือยอดวิว แก้หมวดเองได้ ตั้งเวลา / ส่งทันทีได้จากคลิป พร้อมกันการส่งซ้ำคลิปเดียวกันเข้าช่องเดิมจากเมนูนี้

เวลาแนะนำใช้ตารางของช่อง (เริ่มต้น 12:00,19:00 Asia/Bangkok) และคิวที่มีอยู่ ยังไม่ได้อิง analytics ของผู้ชม รองรับ daily cap / min gap และ DST เมื่อใช้เขตเวลาอื่น

เปิดจัดคิวอัตโนมัติแยกต่อช่องได้หลังเชื่อมบัญชี ต้องเลือกผู้ชมและยืนยันอนุญาต ใช้เฉพาะคลิปที่เสร็จหลังเปิดและคะแนนตรงหมวด >=70 สูงสุดหนึ่งช่องต่อแพลตฟอร์มต่อคลิป TikTok ยังคงต้องยืนยันรายคลิป หน้า history แสดงช่องร่างที่แมตช์ได้ แต่ส่งไม่ได้จนเชื่อมบัญชีจริง

Sidebar สร้างจาก `src/app-shell.js` ทุกหน้าที่เซิร์ฟเวอร์ส่งออกใช้เมนูเดียวกัน หน้า HTML ใน filesystem เป็น template ต้องเปิดผ่านเซิร์ฟเวอร์เพื่อได้ sidebar
