export const CONTENT_TYPES=[
 {id:'narration',name:'คลิปเล่า / อธิบาย',brief:'อธิบายประเด็นเดียวให้ชัดเจน'},
 {id:'story',name:'เรื่องเล่า / นิยาย',brief:'เล่าเป็นเหตุการณ์ มีจุดเปลี่ยน ระบุเมื่อเป็นเรื่องแต่ง'},
 {id:'howto',name:'สอน / เคล็ดลับ',brief:'สอนทีละขั้นที่ทำตามได้'},
 {id:'review',name:'รีวิว / เปรียบเทียบ',brief:'แยกข้อเท็จจริงจากความเห็น ไม่แต่งประสบการณ์ใช้งาน'},
 {id:'chat',name:'แชต / บทสนทนา',brief:'บทสนทนาระหว่างสองคน ใส่ speaker ทุกบรรทัด สลับผู้พูดอย่างเป็นธรรมชาติ'},
 {id:'music_vocal',name:'เพลงร้อง',brief:'เพลงต้นฉบับพร้อมเนื้อร้องและดนตรี'},
 {id:'music_instrumental',name:'ดนตรีบรรเลง',brief:'ดนตรีล้วน ไม่มีเนื้อร้อง เสียงร้อง หรือเสียงพากย์'},
];
export const VISUAL_STYLES=[{id:'kids',name:'การ์ตูนเด็ก'},{id:'stickman',name:'การ์ตูนตัวไม้ขีด'},{id:'illustration',name:'ภาพประกอบ + Caption'},{id:'chat',name:'บับเบิลแชตซ้าย–ขวา'}];
export const isMusic=type=>['music_vocal','music_instrumental'].includes(type);
export const channelContent=c=>c?.content_type||(c?.category==='english'?'howto':c?.category==='kids'?'story':c?.category==='instrumental'?'music_instrumental':c?.category==='music'?'music_vocal':'narration');
export function validateContent(type,visual){if(!CONTENT_TYPES.some(t=>t.id===type)||!VISUAL_STYLES.some(v=>v.id===visual))throw Object.assign(Error('ประเภทเนื้อหาหรือรูปแบบภาพไม่ถูกต้อง'),{status:400});}
