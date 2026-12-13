import { askClaude, sanitize } from '../script.js';
export function validatePlan(raw,instrumental){
 if(!raw||typeof raw!=='object')throw Error('แผนเพลงไม่ถูกต้อง');
 const title=String(raw.title||'เพลงต้นฉบับ').trim().slice(0,120),prompt=String(raw.prompt||'').trim();
 if(prompt.length<10||prompt.length>1800)throw Error('คำอธิบายดนตรีต้องมี 10–1800 ตัวอักษร');
 const lyrics=instrumental?'':String(raw.lyrics||'').trim();if(!instrumental&&(lyrics.length<10||lyrics.length>3500))throw Error('เนื้อร้องต้องมี 10–3500 ตัวอักษร');
 if(!Array.isArray(raw.scenes)||raw.scenes.length<2||raw.scenes.length>16)throw Error('วางฉากเพลง 2–16 ฉาก');
 const scenes=raw.scenes.map((s,i)=>{const description=String(s.description||'').trim(),weight=Number(s.weight||1);if(!description||description.length>500||!Number.isFinite(weight)||weight<.1||weight>20)throw Error('รายละเอียดฉากไม่ถูกต้อง');return {id:'s'+(i+1),section:String(s.section||'ช่วงที่ '+(i+1)).slice(0,60),caption:String(s.caption||'').slice(0,140),description,weight};});
 return {title,prompt,lyrics,instrumental,scenes,timing:'proportional_scene_timing_not_lyric_alignment'};
}
export async function compose({topic,settings,user,brief,usageProject}){
 const instrumental=settings.content_type==='music_instrumental';
 const text=await askClaude(`Create an ORIGINAL ${instrumental?'instrumental composition with NO vocals, lyrics, humming or speech':'song with original Thai lyrics and musical accompaniment'} and an illustrated scene plan. Do not copy existing lyrics.\nTopic: ${topic}\nChannel: ${brief}\nMusic: ${JSON.stringify(settings.music)}\nVisual: ${settings.visual_style}. For illustrations use atmospheric editorial artwork, no stick figures, no cartoon presenter.\nReturn JSON only: {title,prompt,lyrics,scenes:[{section,description,caption,weight}]}. prompt is an English music-generation brief (10–1800 characters) describing genre, mood, instruments, tempo and desired duration, no artist impersonation. lyrics ${instrumental?'MUST be an empty string':'must be original Thai lyrics with [Verse], [Chorus] structure tags, maximum 3500 characters'}. scenes: 4–10 scenes, Thai captions, detailed illustration descriptions, weights for relative screen time. Captions are scene titles, not word-synchronized lyrics. ${instrumental?'Do not write lyrics in captions.':''}`,6000,{user,usageProject});
 return validatePlan(JSON.parse(text.slice(text.indexOf('{'),text.lastIndexOf('}')+1)),instrumental);
}
export function sceneScript(plan){return sanitize({title:plan.title,shots:plan.scenes.map(s=>({id:s.id,bg:'night',cam:'push',chip:s.section,lines:[{t:s.description.slice(0,140)}]}))}).script;}
