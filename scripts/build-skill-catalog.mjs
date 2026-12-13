// Builds web/skill-catalog.json from .claude/skills/genhaha-*/SKILL.md so the site lists every installed skill.
// Run after adding or updating a skill: node scripts/build-skill-catalog.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const skillsDir = path.join(root, '.claude', 'skills');

// Short Thai menu name, menu group and the kinds of topic each style tells best (used for "ให้ AI เลือกสไตล์").
const META = {
  'stickman': ['ก้างเล่าเรื่อง', 'explain', 'พฤติกรรม ความรู้รอบตัว เงิน นิสัย ไลฟ์สไตล์'],
  'stickman2': ['สติ๊กแมนสเก็ตช์', 'explain', 'เงิน นิสัย การออม ธุรกิจ เปรียบเทียบสองทาง'],
  'stickman-ink': ['ไม้ขีดหมึกดำ (มุกตลก)', 'story', 'มุกสั้น เรื่องตลกอบอุ่น'],
  'stickman-talk': ['ไม้ขีดคุยกัน', 'talk', 'ถามตอบ เช็กความเชื่อ fun fact'],
  'podcast': ['พอดแคสต์สองเสียง', 'talk', 'สัมภาษณ์ ถกประเด็น ถามตอบ'],
  'presenter-explainer': ['พิธีกรอธิบาย', 'talk', 'อธิบายแอป ข่าว แผนที่ ตัวเลข'],
  'kinetic-cards': ['ตัวอักษรเคลื่อนไหว', 'explain', 'คำคม สรุปประเด็น ลิสต์ ตัวเลข'],
  'variety-captions': ['ซับวาไรตี้', 'explain', 'คลิปพูด สรุปข่าว เล่าเร็ว'],
  'swiss-motion': ['โปสเตอร์สวิส', 'data', 'ตัวเลข เปรียบเทียบ เหตุและผล ไทม์ไลน์ ข่าว'],
  'line-graph': ['กราฟเส้นเล่าข้อมูล', 'data', 'ข้อมูลตามเวลา เศรษฐกิจ สภาพอากาศ สถิติ'],
  'trading-explainer': ['อธิบายเทรด/การเงิน', 'data', 'หุ้น คริปโต กราฟราคา การลงทุน'],
  'map-route': ['เส้นทางบนแผนที่ดาวเทียม', 'map', 'ทริป รถไฟ เส้นทางประวัติศาสตร์ สถานที่'],
  'route-3d': ['เส้นทางเมืองจำลอง 3D', 'map', 'การเดินทางในเมือง เวลาเดินทาง ค่าเดินทาง'],
  'cinematic-wall': ['กระดานสืบสวน', 'doc', 'ประวัติศาสตร์ คดีดัง เรื่องจริง ประวัติแบรนด์'],
  'cinematic-story': ['สารคดีภาพยนตร์ (Genhaha Cloud)', 'doc', 'ประวัติศาสตร์ ธุรกิจ เรื่องจริง'],
  'vox-collage': ['คอลลาจสารคดี', 'doc', 'ข่าวเชิงลึก ประวัติศาสตร์ สังคม'],
  'telestrator': ['วิเคราะห์แบบรายการบอล', 'doc', 'ใครทำ ช็อตเด็ด อธิบายทีละเฟรม'],
  'twist-story': ['เรื่องหักมุม', 'story', 'เรื่องสั้นหักมุม เรื่องเล่า'],
  'field-story': ['เจอเหตุนี้ทำอย่างไร', 'howto', 'เอาตัวรอด ความปลอดภัย ปฐมพยาบาล'],
  'sticker-explainer': ['สติกเกอร์สอนทีละขั้น', 'howto', 'วิธีทำ ขั้นตอน ตั้งค่า ทำอาหาร'],
  'lesson': ['การ์ดติวสอนภาษา', 'learn', 'ไวยากรณ์ ศัพท์ เคล็ดลับเรียน'],
  'chalkboard': ['กระดานดำสอนเลข', 'learn', 'คณิต วิทย์ ภาษา เคล็ดลับคิดเลข'],
  'pen-plotter': ['พล็อตเตอร์วาดสด', 'learn', 'วิทยาศาสตร์ ประวัติ ทำไม…'],
  'pixelworld': ['พิกเซลอาร์ต 8-bit', 'learn', 'วิทยาศาสตร์ อวกาศ เกม'],
  'ascii-3d': ['ASCII 3D เทอร์มินัล', 'learn', 'ไซเบอร์ อวกาศ คอมพิวเตอร์ ไซไฟ'],
  'cutout-explainer': ['ผ้าสักหลาด "ถ้าโลกนี้ไม่มี…"', 'explain', 'ถ้าโลกนี้ไม่มี… สิ่งประดิษฐ์ เทคโนโลยี'],
  'stop-motion': ['สต็อปโมชันกระดาษ', 'explain', 'ของทำงานอย่างไร กี่ชิ้น วิทยาศาสตร์'],
  'crayon-book': ['นิทานสีเทียน', 'kids', 'นิทานเด็ก นิทานก่อนนอน นับเลข'],
  'shadow-puppet': ['หนังตะลุง', 'kids', 'นิทานพื้นบ้าน คติสอนใจ'],
  'rubberhose': ['การ์ตูนยุค 1930', 'story', 'มุกสแลปสติก นิทานหักมุมสั้น'],
  'diorama-3d': ['ฉากจำลองตัวจิ๋ว 3D', 'story', 'what-if กีฬา ฉากเมือง'],
  'sketchbook': ['สมุดสเก็ตช์หมึกซีเปีย', 'story', 'นิทาน เรื่องเล่า ตำนาน'],
  'ink-wash': ['ภาพวาดหมึกจีน', 'art', 'ธรรมชาติ ท่องเที่ยว วัฒนธรรมเอเชีย ข้อคิด'],
  'ukiyoe': ['ภาพพิมพ์อุกิโยเอะ', 'art', 'ญี่ปุ่น ตำนาน ประวัติศาสตร์ ธรรมชาติ'],
  'woodcut': ['ภาพพิมพ์แกะไม้', 'art', 'ประวัติศาสตร์ ตำนาน ข้อคิด'],
  'risograph': ['ริโซกราฟตลาดไทย', 'art', 'ชีวิตเมือง ตลาด ชุมชน อาหาร'],
  'silkscreen-poster': ['โปสเตอร์ซิลค์สกรีน', 'art', 'คู่มือสถานที่ ประกาศงาน ตัวเลขเด่น'],
  'art-deco': ['อาร์ตเดโค 1930', 'art', 'ประวัติแบรนด์ หรูหรา ตึก นาฬิกา'],
  'hairline': ['มินิมอลเส้นบาง', 'art', 'คำคม นิสัย ลิสต์ N ข้อ'],
  'brand-promo': ['โปรโมทแบรนด์/สินค้า', 'brand', 'โปรโมชัน เปิดตัวสินค้า ร้านค้า อีเวนต์'],
  'free-style': ['สไตล์อิสระ (กำหนดเอง)', 'brand', 'แบรนด์ ประกาศ สรุป เคล็ดลับ'],
};
export const GROUPS = [
  ['explain', 'อธิบาย / ความรู้'], ['data', 'ตัวเลข / ข้อมูล'], ['map', 'แผนที่ / เส้นทาง'], ['doc', 'สารคดี / เรื่องจริง'],
  ['story', 'เรื่องเล่า / ตลก'], ['talk', 'คุย / พิธีกร'], ['howto', 'วิธีทำ / ความปลอดภัย'], ['learn', 'สอน / วิทย์'],
  ['kids', 'เด็ก / นิทาน'], ['art', 'ศิลปะ'], ['brand', 'แบรนด์ / อิสระ'],
];

const frontmatter = (text) => {
  const m = text.match(/^---\n([\s\S]*?)\n---/); if (!m) return {};
  const out = {}; for (const line of m[1].split('\n')) { const i = line.indexOf(':'); if (i > 0) out[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^"|"$/g, ''); }
  return out;
};

const skills = [];
for (const dir of fs.readdirSync(skillsDir).filter((d) => d.startsWith('genhaha-')).sort()) {
  const file = path.join(skillsDir, dir, 'SKILL.md'); if (!fs.existsSync(file)) continue;
  const fm = frontmatter(fs.readFileSync(file, 'utf8')), id = dir.replace(/^genhaha-/, '');
  const [name, group, best] = META[id] || [id, 'explain', ''];
  const desc = String(fm.description || '').split(/\s(?:English\s*[-:]|English:|Make a |Use when)/)[0].trim();
  const local = fs.existsSync(path.join(skillsDir, dir, 'scripts'));
  skills.push({ id, skill: dir, name, group, best_for: best, description: desc.slice(0, 600),
    landscape: /16:9/.test(fm.description || ''), runner: local ? 'local' : 'genhaha-cloud' });
}
fs.writeFileSync(path.join(root, 'web', 'skill-catalog.json'), JSON.stringify({ built: new Date().toISOString().slice(0, 10), groups: GROUPS.map(([id, name]) => ({ id, name })), skills }, null, 1));
console.log(skills.length, 'skills →', 'web/skill-catalog.json', skills.filter((s) => !META[s.id]).map((s) => s.id));
