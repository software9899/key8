import crypto from 'node:crypto';
import {hourlyTick} from './hourly.js';
import fs from 'node:fs';
import path from 'node:path';
import * as db from '../store.js';
import { classify, rankChannels, nextSlot, CATEGORIES } from './matching.js';
import { schedule } from './index.js';
const active=p=>!['failed','cancelled'].includes(p.state);
function previous(job,channel,posts){return posts.find(p=>p.channel===channel&&active(p)&&(p.source_job===job.id||!!p.fingerprint&&p.fingerprint===crypto.createHash('sha256').update(JSON.stringify([channel,job.id,p.scheduled_at,p.title,p.description,p.privacy])).digest('hex')));}
function source(job){const p=db.get('projects',job.project);return {title:job.title,script:(p?.script?.shots||[]).flatMap(s=>(s.lines||[]).map(l=>l.say||l.t)).join(' '),category:job.content_category};}
const cache=new Map();
db.subscribeChanges(({kind,owner})=>{if(['jobs','projects','social_posts','social_channels'].includes(kind))cache.delete(owner);});
export function list(user,jobId){
 if(!jobId){const hit=cache.get(user.id);if(hit&&Date.now()-hit.at<120000)return hit.value;const value=compute(user);cache.set(user.id,{at:Date.now(),value});return value;}
 return compute(user,jobId);
}
function compute(user,jobId){
 const channels=db.list('social_channels',c=>c.owner===user.id),byId=new Map(channels.map(c=>[c.id,c])),posts=db.list('social_posts',p=>p.owner===user.id);
 const occupied=new Map(channels.map(c=>[c.id,posts.filter(p=>p.channel===c.id&&active(p)).map(p=>p.scheduled_at)]));
 // Next free slot per channel, worked out only for channels that end up on screen.
 const slots=new Map(),nextByChannel={get:id=>{if(!slots.has(id))slots.set(id,nextSlot(byId.get(id).posting,occupied.get(id)));return slots.get(id);},set:(id,v)=>slots.set(id,v)};
 const jobs=db.list('jobs',j=>j.owner===user.id&&!j.deleted&&(!jobId||j.id===jobId)).sort((a,b)=>b.created-a.created).slice(0,200);
 return {method:'keyword-rules',categories:CATEGORIES.map(({words,...c})=>c),items:jobs.map(job=>{
  const content=source(job),available=job.state==='done'&&!job.purged&&fs.existsSync(path.join(db.jobDir(job.id),'video.mp4'));
  // The overview only needs the best few per clip (230+ channels × 200 clips was ~49 MB); one clip's dialog gets the full list.
  const top=rankChannels(content,channels,{limit:jobId?60:3}),posted=jobId?[]:channels.filter(c=>occupied.get(c.id)?.length&&!top.some(m=>m.channel_id===c.id)&&previous(job,c.id,posts)),keep=[...top,...(posted.length?rankChannels(content,posted):[])];
  const matches=keep.map(m=>{const c=byId.get(m.channel_id),old=occupied.get(c.id)?.length?previous(job,c.id,posts):null,time=nextByChannel.get(c.id);return {...m,already_posted:old?{id:old.id,state:old.state,scheduled_at:old.scheduled_at}:null,scheduled_at:time,timezone:c.posting?.timezone||'Asia/Bangkok',can_schedule:available&&m.connected&&!old&&!!time,needs_review:c.platform==='tiktok',time_reason:'ตามช่วงเวลาที่ตั้งไว้และช่องว่างในคิว ยังไม่ได้อิงสถิติผู้ชม'};});
  const best=matches.find(m=>m.score>=40&&m.can_schedule);if(best){occupied.get(best.channel_id).push(best.scheduled_at);nextByChannel.set(best.channel_id,nextSlot(byId.get(best.channel_id).posting,occupied.get(best.channel_id)));}
  return {job_id:job.id,title:job.title,available,category:job.content_category||classify(content.title,content.script)[0]?.id||null,matches,best_channel:best?.channel_id||null};
 })};
}
export function setCategory(user,jobId,category){const j=db.get('jobs',jobId);if(!j||j.owner!==user.id)throw Object.assign(Error('ไม่พบวิดีโอ'),{status:404});if(category&&!CATEGORIES.some(c=>c.id===category))throw Object.assign(Error('หมวดไม่ถูกต้อง'),{status:400});db.put('jobs',{...j,content_category:category||null});return list(user,jobId).items[0];}
export function enqueue(user,b){const j=db.get('jobs',b.job),c=db.get('social_channels',b.channel);if(!j||j.owner!==user.id||!c||c.owner!==user.id)throw Object.assign(Error('ไม่พบคลิปหรือช่อง'),{status:404});const posts=db.list('social_posts',p=>p.owner===user.id);const old=previous(j,c.id,posts);if(old)return {id:old.id,state:old.state,reused:true,scheduled_at:old.scheduled_at};const time=b.scheduled_at?Date.parse(b.scheduled_at):nextSlot(c.posting,posts.filter(p=>p.channel===c.id&&active(p)).map(p=>p.scheduled_at));if(!Number.isFinite(time))throw Object.assign(Error('ไม่พบช่วงเวลาว่างใน 30 วัน'),{status:409});return schedule(user,{...b,scheduled_at:new Date(time).toISOString(),title:b.title||j.title.slice(0,100)});}
let running=false;
export async function autoTick(){if(running)return;running=true;try{
 hourlyTick();
 const enabled=db.list('social_channels',c=>c.credentials&&c.automation?.enabled&&c.platform!=='tiktok');
 const owners=[...new Set(enabled.map(c=>c.owner))];
 for(const owner of owners){const user=db.get('users',owner);if(!user||user.hourly_posting?.enabled)continue;const channels=enabled.filter(c=>c.owner===owner),posts=db.list('social_posts',p=>p.owner===owner);
  const jobs=db.list('jobs',j=>j.owner===owner&&!j.automation_run&&!j.workflow_trial&&j.state==='done'&&!j.deleted&&!j.purged).sort((a,b)=>a.finished-b.finished);
  for(const job of jobs){
   const eligible=channels.filter(c=>(job.finished||job.created)>=c.automation.enabled_at&&!posts.some(p=>active(p)&&p.platform===c.platform&&p.source_job===job.id)&&!job.auto_attempts?.[c.id]?.post_id&&job.auto_attempts?.[c.id]?.updated!==c.updated);
   const match=rankChannels(source(job),eligible).find(m=>m.score>=70&&!previous(job,m.channel_id,posts));if(!match)continue;
   const c=eligible.find(c=>c.id===match.channel_id);let attempt;
   try{const p=enqueue(user,{job:job.id,channel:c.id,privacy:c.automation.privacy,consent:true,made_for_kids:c.automation.made_for_kids,ai_generated:true,description:c.description||''});attempt={post_id:p.id,updated:c.updated};}
   catch(e){attempt={error:String(e.message).slice(0,200),updated:c.updated};}
   const current=db.get('jobs',job.id);if(current)db.put('jobs',{...current,auto_attempts:{...current.auto_attempts,[c.id]:attempt}});
   return; // one new schedule per tick, bounded work and no burst posting
  }
 }
}finally{running=false;}}
