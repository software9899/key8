// Durable topic campaigns. Each generated clip becomes a scheduled post.
// TikTok clips require the per-clip creator/visibility/consent screen before scheduling.
import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';
import * as db from '../store.js';
import * as batch from '../batch.js';
import * as social from './index.js';
import { canAskClaude } from '../script.js';
fs.mkdirSync(path.join(config.dataDir,'social_campaigns'),{recursive:true});
const fail=(status,message)=>Object.assign(new Error(message),{status});
const must=(ok,status,message)=>{if(!ok)throw fail(status,message);};
function mine(user,id){const c=db.get('social_campaigns',id);must(c&&c.owner===user.id,404,'ไม่พบแผน');return c;}
export const list=user=>db.list('social_campaigns',c=>c.owner===user.id).sort((a,b)=>b.created-a.created);
export function create(user,b){
 const channels=[...new Set(b.channels||[])];must(channels.length&&channels.length<=10,400,'เลือกช่อง 1–10 ช่อง');
 for(const id of channels){const c=db.get('social_channels',id);must(c?.owner===user.id&&c.credentials,400,'ช่องยังไม่เชื่อมต่อ');must(c.platform!=='tiktok',400,'TikTok ต้องตรวจคลิปและเลือกผู้ชมก่อนตั้งเวลาแต่ละโพสต์');}
 const topics=String(b.topics||'').split('\n').map(s=>s.trim()).filter(Boolean);must(topics.length&&topics.length<=100&&topics.every(t=>t.length<=200),400,'ระบุ 1–100 หัวข้อ หัวข้อละไม่เกิน 200 ตัวอักษร');
 const interval=Number(b.interval_hours);must(Number.isFinite(interval)&&interval>=1&&interval<=720,400,'ช่วงห่างต้องอยู่ที่ 1–720 ชั่วโมง');
 const next=Date.parse(b.start_at);must(Number.isFinite(next)&&next>=Date.now()-60000,400,'ระบุเวลาเริ่ม');
 must(b.consent===true,400,'อนุญาตการสร้างและโพสต์อัตโนมัติก่อน');
 must(['public','private','unlisted'].includes(b.privacy),400,'เลือกผู้ชม YouTube');
 must(db.list('social_campaigns',c=>c.owner===user.id&&c.state!=='done').length<10,409,'มีแผนได้ไม่เกิน 10 แผน');
 const c={id:db.id('cp'),owner:user.id,title:String(b.title||'แผนสร้างคลิป').slice(0,100),channels,topics,cursor:0,interval_hours:interval,next_at:next,seconds:Math.max(15,Math.min(75,Number(b.seconds)||45)),privacy:b.privacy,description:String(b.description||'').slice(0,5000),made_for_kids:b.made_for_kids===true,ai_generated:true,created:Date.now(),state:'paused',history:[],consent_at:Date.now()};
 c.reason='ตั้งค่าแล้ว กดเริ่มเมื่อระบบ AI และเรนเดอร์พร้อม';db.put('social_campaigns',c);return c;
}
export function action(user,id,command){const c=mine(user,id);must(['pause','resume'].includes(command),400,'คำสั่งไม่ถูกต้อง');if(command==='pause'){c.state='paused';c.reason='หยุดโดยผู้ใช้ งานที่เริ่มสร้างแล้วจะเก็บไว้';}else{must(c.cursor<c.topics.length,409,'ครบหัวข้อแล้ว');must(config.renderEnabled,409,'ต้องเปิดระบบเรนเดอร์ก่อน หรืออัปโหลด MP4 แล้วตั้งเวลาโพสต์');must(canAskClaude(user),409,'ต้องตั้งค่าระบบเขียนบทก่อน');c.state='active';c.reason=null;}db.put('social_campaigns',c);return c;}
let busy=false;
export async function tick(){if(busy)return;busy=true;try{
 const c=db.list('social_campaigns',c=>c.state==='active'&&(c.batch_id||c.next_at<=Date.now())).sort((a,b)=>(a.last_checked||0)-(b.last_checked||0))[0];if(!c)return;c.last_checked=Date.now();db.put('social_campaigns',c);
 const save=p=>db.put('social_campaigns',Object.assign(c,p));const user=db.get('users',c.owner);
 try{
  must(user,404,'บัญชีถูกลบ');
  if(!c.batch_id){
   must(config.renderEnabled&&canAskClaude(user),409,'ระบบ AI หรือเรนเดอร์ยังไม่พร้อม');
   save({state:'launching'});
   const b=batch.start(user,{topics:[c.topics[c.cursor]],seconds:c.seconds,render:true,channel:c.channels[0]});
   save({state:'active',batch_id:b.batch_id});return;
  }
  const b=batch.get(user,c.batch_id),item=b.items[0];
  if(b.state==='paused'||item.state==='error'||item.state==='cancelled')throw Error(item.error||b.paused_reason||'งานสร้างคลิปหยุด');
  if(!item.job_id){if(item.state==='ready')throw Error(item.note||'คลิปยังไม่ได้เรนเดอร์');return;}
  const j=db.get('jobs',item.job_id);if(j?.state==='error')throw Error(j.error);if(j?.state!=='done')return;
  // Use one persisted timestamp so retry after a crash returns the same post IDs.
  if(!c.post_at)save({post_at:Date.now()});
  const postIds=[];
  for(const id of c.channels){const channel=db.get('social_channels',id);const p=social.schedule(user,{channel:id,job:j.id,title:j.title.slice(0,100),description:c.description,privacy:social.publicOnly(channel?.platform)?'public':c.privacy,scheduled_at:new Date(c.post_at).toISOString(),consent:true,made_for_kids:c.made_for_kids,ai_generated:true,campaign:c.id});postIds.push(p.id);}
  c.history.push({topic:c.topics[c.cursor],job:j.id,posts:postIds});
  save({cursor:c.cursor+1,batch_id:null,post_at:null,next_at:Math.max(Date.now(),c.next_at)+c.interval_hours*3600e3,state:c.cursor+1>=c.topics.length?'done':'active'});
 }catch(e){save({state:'paused',reason:String(e.message).slice(0,300)});}
}finally{busy=false;}}
export function recover(){for(const c of db.list('social_campaigns',c=>c.state==='launching'))db.put('social_campaigns',{...c,state:'paused',reason:'ระบบหยุดระหว่างเริ่มสร้าง ตรวจประวัติการสร้างก่อนเริ่มใหม่'});}
