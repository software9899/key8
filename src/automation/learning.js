import * as store from './store.js';
export const HOOKS={question:'เปิดด้วยคำถามที่ตรงกับปัญหาของผู้ชม',problem:'เปิดด้วยปัญหาที่ผู้ชมพบจริง แล้วค่อยอธิบายวิธีคิด',result:'บอกสิ่งที่ผู้ชมจะเข้าใจหรือทำได้เมื่อดูจบ โดยไม่รับประกันผล',story:'เปิดด้วยเหตุการณ์สั้นเพื่อพาเข้าสู่ประเด็น ระบุเมื่อเป็นตัวอย่างสมมติ'};
export function recipe(channel,settings){
 let active=store.list('recipes',channel.owner).find(r=>r.channel===channel.id&&r.active);
 if(!active){active=store.put('recipes',{id:store.id('recipe'),owner:channel.owner,channel:channel.id,version:1,active:true,hook:'question',seconds:settings.seconds||45,created:Date.now(),reason:'สูตรเริ่มต้นตามแนวทางช่อง'});}
 return active;
}
export function createCandidate(channel,b){
 if(!HOOKS[b.hook]||![30,45,60].includes(Number(b.seconds)))throw Error('เลือก hook และความยาวที่รองรับ');
 const versions=store.list('recipes',channel.owner).filter(r=>r.channel===channel.id);
 if(versions.some(r=>r.candidate))throw Error('มีสูตรที่กำลังทดลองอยู่แล้ว');
 const active=versions.find(r=>r.active);if(!active)throw Error('ยังไม่มีสูตรเริ่มต้น');
 const changes=Number(b.hook!==active.hook)+Number(Number(b.seconds)!==active.seconds);if(changes!==1)throw Error('เปลี่ยนตัวแปรหลักครั้งละหนึ่งอย่าง');
 return store.put('recipes',{id:store.id('recipe'),owner:channel.owner,channel:channel.id,version:Math.max(...versions.map(r=>r.version))+1,active:false,candidate:true,baseline:active.id,hook:b.hook,seconds:Number(b.seconds),created:Date.now(),reason:String(b.reason||'ทดสอบรูปแบบการเล่า').slice(0,500)});
}
export function choose(channel,settings,index){const active=recipe(channel,settings),candidate=store.list('recipes',channel.owner).find(r=>r.channel===channel.id&&r.candidate);return candidate&&index%5===4?candidate:active;}
const median=arr=>{const s=[...arr].sort((a,b)=>a-b);return s.length?(s[Math.floor((s.length-1)/2)]+s[Math.ceil((s.length-1)/2)])/2:null;};
function metric(m,name){if(name==='share_rate')return m.views>=100&&m.shares!==null&&m.shares!==undefined?m.shares/m.views:null;return m[name]??null;}
export function compare(control,test){
 if(control.length<10||test.length<10)return {status:'insufficient',control_n:control.length,test_n:test.length,reason:'ต้องมีข้อมูลอายุคลิปเท่ากันอย่างน้อย 10 คลิปต่อสูตร'};
 const a=median(control),b=median(test);if(a===0)return {status:'insufficient',reason:'ค่าฐานเป็นศูนย์ ยังประเมินสัดส่วนไม่ได้',control_n:control.length,test_n:test.length};
 let seed=12345;const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};const deltas=[];
 for(let i=0;i<1000;i++){const aa=Array.from({length:control.length},()=>control[Math.floor(random()*control.length)]),bb=Array.from({length:test.length},()=>test[Math.floor(random()*test.length)]);deltas.push(median(bb)-median(aa));}deltas.sort((a,b)=>a-b);
 const lower=deltas[25],upper=deltas[974],lift=(b-a)/Math.abs(a);
 return {status:lower>0&&lift>=.1?'promote':upper<0?'reject':'inconclusive',control_n:control.length,test_n:test.length,control_median:a,test_median:b,lift,interval:[lower,upper],reason:'เทียบค่ามัธยฐานและ bootstrap 95%; เป็นหลักฐานเชิงสังเกต ไม่ยืนยันเหตุและผล'};
}
export function analysis(channel,settings){
 const recipes=store.list('recipes',channel.owner).filter(r=>r.channel===channel.id),snapshots=store.list('metrics',channel.owner).filter(s=>s.channel===channel.id&&s.bucket===72&&!s.paid&&s.comparable);
 const runs=store.list('runs',channel.owner).filter(r=>r.channel===channel.id);const byRecipe=new Map();
 const seen=new Set();for(const s of snapshots.sort((a,b)=>b.collected_at-a.collected_at)){if(seen.has(s.post))continue;const value=metric(s.metrics,settings.objective);if(!Number.isFinite(value)||(s.metrics.views??0)<100)continue;seen.add(s.post);const r=runs.find(r=>r.id===s.run);if(!r?.recipe)continue;const a=byRecipe.get(r.recipe)||[];a.push(value);byRecipe.set(r.recipe,a);}
 const groups=recipes.map(r=>({...r,sample_count:(byRecipe.get(r.id)||[]).length,median:median(byRecipe.get(r.id)||[])}));
 const candidate=recipes.find(r=>r.candidate);const decision=candidate?compare(byRecipe.get(candidate.baseline)||[],byRecipe.get(candidate.id)||[]):{status:'no_experiment',reason:'ยังไม่มีสูตรทดลอง'};
 return {objective:settings.objective,bucket_hours:72,groups,candidate:candidate?.id,decision,limitations:['เปรียบเทียบเฉพาะช่องนี้และอายุคลิปช่วง 72 ชั่วโมง','ข้อมูลขาดไม่แทนด้วยศูนย์','ไม่ใช้ยอดวิวของคลิปเดียวสรุปผู้ชนะ','ช่วงความเชื่อมั่นไม่แก้ปัญหาการเลือกกลุ่มหรือปัจจัยภายนอก'],topics:topicSummary(runs,snapshots)};
}
function topicSummary(runs,snapshots){return runs.map(r=>{const s=snapshots.filter(s=>s.run===r.id).sort((a,b)=>b.collected_at-a.collected_at)[0];return s?{topic:r.topic,metrics:s.metrics,run:r.id}:null;}).filter(Boolean).sort((a,b)=>(b.metrics.views||0)-(a.metrics.views||0)).slice(0,10);}
export function activate(channel,id){return store.transaction(()=>{const versions=store.list('recipes',channel.owner).filter(r=>r.channel===channel.id),target=versions.find(r=>r.id===id);if(!target)throw Error('ไม่พบสูตร');for(const r of versions)store.put('recipes',{...r,active:r.id===id,candidate:false});return store.put('events',{id:store.id('ev'),owner:channel.owner,channel:channel.id,type:'recipe_activated',recipe:id,previous:versions.find(r=>r.active)?.id,created:Date.now()});});}
export function learn(channel,settings){const result=analysis(channel,settings);if(!settings.auto_learn)return result;const versions=result.groups;const last=store.list('events',channel.owner).filter(e=>e.channel===channel.id&&e.type==='recipe_activated').at(-1);if(last&&Date.now()-last.created<7*864e5)return result;
 if(result.candidate&&result.decision.status==='promote')activate(channel,result.candidate);
 else if(result.candidate&&result.decision.status==='reject'){const r=store.get('recipes',result.candidate);store.put('recipes',{...r,candidate:false,rejected:Date.now()});}
 else if(!versions.some(r=>r.candidate)&&versions.some(r=>r.active&&r.sample_count>=10)){const active=versions.find(r=>r.active);const tried=new Set(versions.map(r=>r.hook));const hook=Object.keys(HOOKS).find(h=>!tried.has(h));if(hook)createCandidate(channel,{hook,seconds:active.seconds,reason:'ทดลอง hook ถัดไปโดยคงความยาวและแนวช่องเดิม'});}
 return result;
}
