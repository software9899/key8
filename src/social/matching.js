// Explainable local matching. Scores measure keyword evidence, not probability of success.
export const CATEGORIES = [
 {id:'english',name:'สอนภาษาอังกฤษ',words:['สอนภาษาอังกฤษ','คำศัพท์อังกฤษ','บทสนทนาภาษาอังกฤษ','ไวยากรณ์','english','vocabulary','grammar']},
 {id:'kids',name:'การ์ตูนเด็ก / นิทาน',words:['การ์ตูนเด็ก','นิทานเด็ก','นิทานก่อนนอน','อนุบาล','kids cartoon','children story']},
  {id:'horror',name:'หนังผี / เรื่องลี้ลับ',words:['หนังผี','เรื่องผี','สยองขวัญ','หลอน','วิญญาณ','ลี้ลับ','บ้านร้าง','ผี','horror','ghost']},
  {id:'finance',name:'การเงิน',words:['การเงิน','ออมเงิน','ลงทุน','หุ้น','หนี้','ดอกเบี้ย','กองทุน','ภาษี','งบประมาณ','เงินเดือน','ประกัน','finance','investing']},
  {id:'automotive',name:'รถยนต์ / แต่งรถ',words:['แต่งรถ','รถยนต์','เครื่องยนต์','รถซิ่ง','ช่วงล่าง','ยางรถ','เทอร์โบ','ล้อแม็ก','เบรก','มอเตอร์ไซค์','รถแข่ง','automotive','tuning']},
  {id:'food',name:'อาหาร',words:['ทำอาหาร','สูตรอาหาร','ร้านอาหาร','ทำขนม','เมนู','ทำกับข้าว','วัตถุดิบ','food','cooking']},
  {id:'travel',name:'ท่องเที่ยว',words:['ท่องเที่ยว','ที่เที่ยว','โรงแรม','ทริป','เดินทาง','ทะเล','ภูเขา','travel']},
  {id:'technology',name:'เทคโนโลยี',words:['เทคโนโลยี','ซอฟต์แวร์','คอมพิวเตอร์','ปัญญาประดิษฐ์','เขียนโปรแกรม','สมาร์ทโฟน','technology','software']},
  {id:'health',name:'สุขภาพ',words:['สุขภาพ','ออกกำลังกาย','โภชนาการ','นอนหลับ','โรค','สุขภาพจิต','health','fitness']},
  {id:'gaming',name:'เกม',words:['เกม','เกมเมอร์','อีสปอร์ต','gaming','gameplay']},
  {id:'education',name:'ความรู้ / การศึกษา',words:['การศึกษา','วิทยาศาสตร์','ประวัติศาสตร์','เรียนรู้','ความรู้','การเรียน','education']},
  {id:'music',name:'เพลงร้อง / เพลงต้นฉบับ',words:['เพลงร้อง','เนื้อร้อง','แต่งเพลง','เพลงรัก','music','song']},
  {id:'instrumental',name:'ดนตรีบรรเลง',words:['ดนตรีบรรเลง','ไม่มีเสียงร้อง','เปียโน','lofi','ambient','instrumental']},
  {id:'business',name:'ธุรกิจ / การตลาด',words:['ธุรกิจ','การตลาด','ขายของ','ลูกค้า','ผู้ประกอบการ','แบรนด์','business','marketing']},
];
const normal=s=>String(s||'').normalize('NFC').toLowerCase();
const found=(text,word)=>/^[a-z ]+$/.test(word)?new RegExp(`\\b${word}\\b`,'i').test(text):text.includes(word);
export function classify(title,script=''){
 const t=normal(title),s=normal(script);
 return CATEGORIES.map(c=>{const hits=c.words.filter(w=>found(t,w)||found(s,w));const score=c.words.reduce((n,w)=>n+(found(t,w)?5:found(s,w)?1:0),0);return {id:c.id,name:c.name,score,keywords:hits};}).filter(c=>c.score>0).sort((a,b)=>b.score-a.score);
}
// A channel's profile does not change between clips: normalise and classify it once per request, not once per clip.
const profiles=new WeakMap();
function channelProfile(c){let p=profiles.get(c);if(!p){const profile=normal([c.name,c.niche,c.description,...(c.keywords||[])].join(' '));p={channelCategories:c.category?[{id:c.category}]:classify(profile),keywords:(c.keywords||[]).map(normal).filter(w=>w.length>=2)};profiles.set(c,p);}return p;}
export function rankChannels({title,script='',category},channels,{limit=Infinity}={}){
 const inferred=classify(title,script),categories=category?[{id:category,name:CATEGORIES.find(c=>c.id===category)?.name||category,score:100,keywords:[]}]:inferred;
 const content=normal(title+' '+script),first=categories[0]?.id;
 // Score every channel cheaply, then build the readable result only for the ones that will be shown.
 const scored=channels.map(c=>{
  const {channelCategories,keywords:words}=channelProfile(c);
  const shared=categories.filter(x=>channelCategories.some(y=>y.id===x.id));
  const keywords=words.filter(w=>found(content,w));
  const primary=shared.some(s=>s.id===first);
  const score=Math.min(100,(primary?60:shared.length?30:0)+Math.min(20,shared.reduce((n,x)=>n+Math.min(x.score,10),0))+Math.min(30,keywords.length*10));
  return {c,shared,keywords,score};
 }).sort((a,b)=>b.score-a.score||Number(!!b.c.credentials)-Number(!!a.c.credentials)||a.c.id.localeCompare(b.c.id));
 return scored.slice(0,limit).map(({c,shared,keywords,score})=>({channel_id:c.id,name:c.name,platform:c.platform,connected:!!c.credentials,score,level:score>=70?'strong':score>=40?'medium':score>0?'weak':'none',categories:shared.map(x=>x.name),evidence:[...new Set([...shared.flatMap(x=>x.keywords),...keywords])],
   reason:shared.length?`หมวดตรงกัน: ${shared.map(x=>x.name).join(', ')}${keywords.length?' · คำสำคัญตรง: '+keywords.join(', '):''}`:keywords.length?'คำสำคัญตรง: '+keywords.join(', '):'ยังไม่พบหมวดหรือคำสำคัญที่ตรงกัน'}));
}
const formatterCache=new Map();
function formatter(zone){if(!formatterCache.has(zone))formatterCache.set(zone,new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}));return formatterCache.get(zone);}
function parts(time,zone){return Object.fromEntries(formatter(zone).formatToParts(new Date(time)).filter(x=>x.type!=='literal').map(x=>[x.type,Number(x.value)]));}
const dateKey=(time,zone)=>{const p=parts(time,zone);return `${p.year}-${p.month}-${p.day}`;};
function localTime(year,month,day,hour,minute,zone){
 const wanted=Date.UTC(year,month-1,day,hour,minute);let guess=wanted;
 for(let i=0;i<4;i++){const p=parts(guess,zone);const offset=Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)-guess;guess=wanted-offset;}
 const p=parts(guess,zone);return p.year===year&&p.month===month&&p.day===day&&p.hour===hour&&p.minute===minute?guess:null;
}
export function postingProfile(raw={}){
 const timezone=String(raw.timezone||'Asia/Bangkok');formatter(timezone).format(new Date());
 const slots=raw.slots||['09:00','12:00','16:00','20:00'];
 if(!Array.isArray(slots)||!slots.length||slots.length>12||slots.some(s=>!/^([01]\d|2[0-3]):[0-5]\d$/.test(s)))throw Error('เวลาโพสต์ต้องเป็น HH:mm จำนวน 1–12 ช่วง');
 const daily_limit=Number(raw.daily_limit??4),gap_minutes=Number(raw.gap_minutes??120);
 if(!Number.isInteger(daily_limit)||daily_limit<1||daily_limit>12||!Number.isInteger(gap_minutes)||gap_minutes<15||gap_minutes>1440)throw Error('จำนวนโพสต์ต่อวัน 1–12 และช่วงห่าง 15–1440 นาที');
 const weekend=raw.weekend?postingProfile({...raw.weekend,timezone,gap_minutes,weekend:undefined}):null;
 return {timezone,slots:[...new Set(slots)].sort(),daily_limit,gap_minutes,...(weekend?{weekend:{slots:weekend.slots,daily_limit:weekend.daily_limit}}:{})};
}
export function nextSlot(profile,occupied=[],now=Date.now()){
 const cfg=postingProfile(profile),local=parts(now,cfg.timezone),events=occupied.filter(Number.isFinite);
 for(let offset=0;offset<31;offset++){
  const d=new Date(Date.UTC(local.year,local.month-1,local.day+offset));
  const daily=(d.getUTCDay()===0||d.getUTCDay()===6)&&cfg.weekend?cfg.weekend:cfg;
  for(const slot of daily.slots){const [h,m]=slot.split(':').map(Number),t=localTime(d.getUTCFullYear(),d.getUTCMonth()+1,d.getUTCDate(),h,m,cfg.timezone);
   if(t===null||t<now+5*60000)continue;
   if(events.filter(x=>dateKey(x,cfg.timezone)===dateKey(t,cfg.timezone)).length>=daily.daily_limit)continue;
   if(events.some(x=>Math.abs(x-t)<cfg.gap_minutes*60000))continue;
   return t;
  }
 }
 return null;
}
