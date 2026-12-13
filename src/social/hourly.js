import fs from 'node:fs';
import path from 'node:path';
import * as db from '../store.js';
import {config} from '../config.js';
import {schedule} from './index.js';

export const HOUR=3600000;
const active=p=>!['failed','cancelled'].includes(p.state);
export function nextHourlySlot(posts,now=Date.now()){
 return Math.max(now,...posts.filter(active).map(p=>Number(p.scheduled_at)).filter(Number.isFinite))+HOUR;
}
const sameClip=(p,j)=>p.source_job===j.id||!!j.project&&p.source_project===j.project;
// The server invokes this synchronously: reservations and posts are durable before the next tick.
export function hourlyTick(now=Date.now()){
 for(const user of db.list('users',u=>u.hourly_posting?.enabled)){
  const since=user.hourly_posting.enabled_at;
  if(!Number.isFinite(since))continue;
  const channels=db.list('social_channels',c=>c.owner===user.id&&!c.mock&&!c.library);
  const posts=db.list('social_posts',p=>p.owner===user.id);
  const jobs=db.list('jobs',j=>j.owner===user.id&&j.state==='done'&&!j.deleted&&!j.purged&&!j.automation_run&&!j.workflow_trial&&(j.finished||j.created)>=since).sort((a,b)=>(a.finished||a.created)-(b.finished||b.created));
  for(let job of jobs){
   const source=channels.find(c=>c.id===job.channel);
   if(!source||!fs.existsSync(path.join(config.dataDir,'files','j',job.id,'video.mp4')))continue;
   const targets=channels.filter(c=>source.group_id?c.group_id===source.group_id:c.id===source.id);
   const ids=new Set(targets.map(c=>c.id));
   const oldRender=job.project&&db.list('jobs',j=>j.owner===user.id&&j.id!==job.id&&j.project===job.project&&j.hourly_slot)[0];
   if(oldRender)continue; // Re-rendering a script must not publish it a second time.
   let at=job.hourly_slot;
   if(!at){
    at=nextHourlySlot(posts.filter(p=>ids.has(p.channel)),now);
    job=db.put('jobs',{...job,hourly_slot:at});
   }
   if(at<now+60000&&posts.some(p=>sameClip(p,job)&&p.hourly_auto&&p.state==='planned')){
    at=nextHourlySlot(posts.filter(p=>ids.has(p.channel)&&!sameClip(p,job)),now);
    job=db.put('jobs',{...job,hourly_slot:at});
   }
   for(const c of targets){
    // Any past attempt, including cancellation, is intentional and must not be silently recreated.
    const existing=posts.filter(p=>p.channel===c.id&&sameClip(p,job));
    if(existing.some(p=>p.state!=='planned'||!p.hourly_auto))continue;
    let plan=existing[0];
    if(!plan){
     plan=db.put('social_posts',{id:db.id('sp'),owner:user.id,channel:c.id,platform:c.platform,source_job:job.id,source_project:job.project||null,title:job.title,created:now,scheduled_at:at,state:'planned',hourly_auto:true,reason:'รอเชื่อมบัญชีเพื่อโพสต์อัตโนมัติ'});
     posts.push(plan);
    }
    if(plan.scheduled_at!==at){plan=db.put('social_posts',{...plan,scheduled_at:at});posts[posts.findIndex(p=>p.id===plan.id)]=plan;}
    if(!c.credentials||c.platform==='tiktok'||plan.retry_after>now)continue;
    try{
     const p=schedule(user,{channel:c.id,job:job.id,title:String(job.title||'คลิป').slice(0,100),description:c.description||'',scheduled_at:new Date(at).toISOString(),privacy:c.automation?.privacy||'public',consent:true,made_for_kids:c.category==='kids'||c.automation?.made_for_kids===true,ai_generated:true});
     const saved=db.put('social_posts',{...db.get('social_posts',p.id),hourly_auto:true,source_project:job.project||null});
     posts.push(saved);
     db.del('social_posts',plan.id);
     posts.splice(posts.findIndex(p=>p.id===plan.id),1);
    }catch(e){
     db.put('social_posts',{...plan,reason:String(e.message).slice(0,200),retry_after:now+60000});
    }
   }
  }
 }
}
