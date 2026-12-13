import {CONTENT_TYPES,VISUAL_STYLES,channelContent} from '../content.js';
import fs from 'node:fs';
import path from 'node:path';
import * as db from '../store.js';
import * as store from './store.js';
import { config } from '../config.js';
import { postingProfile } from '../social/matching.js';
const fail=message=>Object.assign(Error(message),{status:400});
function yearOf(value){const year=Number(value);if(!Number.isInteger(year)||year<2000||year>2100)throw fail('เลือกปี ค.ศ. 2000–2100');return year;}
function monthOf(timestamp,timezone,year){if(!Number.isFinite(timestamp))return -1;const parts=Object.fromEntries(new Intl.DateTimeFormat('en',{timeZone:timezone,year:'numeric',month:'numeric'}).formatToParts(timestamp).map(x=>[x.type,x.value]));return Number(parts.year)===year?Number(parts.month)-1:-1;}
const exists=file=>!!file&&fs.existsSync(file);
export function savePlan(user,id,body){const c=db.get('social_channels',id);if(c?.owner!==user.id)throw Object.assign(Error('ไม่พบช่อง'),{status:404});const year=yearOf(body.year),targets=body.targets;if(!Array.isArray(targets)||targets.length!==12||targets.some(n=>!Number.isInteger(n)||n<0||n>1000))throw fail('ใส่เป้าหมาย 12 เดือน เดือนละ 0–1000 คลิป');return store.put('annual_plans',{id:id+'_'+year,owner:user.id,channel:id,year,targets,notes:String(body.notes||'').slice(0,2000),updated:Date.now()});}
export function dashboard(user,value,now=Date.now()){
 const year=yearOf(value),channels=db.list('social_channels',c=>c.owner===user.id),jobs=db.list('jobs',j=>j.owner===user.id&&!j.deleted),posts=db.list('social_posts',p=>p.owner===user.id),runs=store.list('runs',user.id),assets=db.list('social_assets',a=>a.owner===user.id);
 const reserved=posts.filter(p=>p.state!=='cancelled'),usedJobs=new Set(reserved.map(p=>p.source_job)),usedAssets=new Set(reserved.map(p=>p.source_asset));
 const availableJobs=jobs.filter(j=>j.state==='done'&&!j.purged&&exists(path.join(config.dataDir,'files','j',j.id,'video.mp4')));
 const projectChannels=new Map(jobs.map(j=>[j.id,j.channel||db.get('projects',j.project)?.channel]));
 const rows=channels.map(c=>{
  const posting=postingProfile(c.posting),plan=store.get('annual_plans',c.id+'_'+year),months=Array.from({length:12},(_,i)=>({month:i+1,target:plan?.targets[i]??Array.from({length:new Date(Date.UTC(year,i+1,0)).getUTCDate()},(_,day)=>{const weekend=[0,6].includes(new Date(Date.UTC(year,i,day+1)).getUTCDay()),cfg=weekend&&posting.weekend?posting.weekend:posting;return Math.min(cfg.daily_limit,cfg.slots.length);}).reduce((a,b)=>a+b,0),produced:0,scheduled:0,published:0}));
  const ownRuns=runs.filter(r=>r.channel===c.id),ownPosts=posts.filter(p=>p.channel===c.id),ownJobs=availableJobs.filter(j=>!j.automation_run&&projectChannels.get(j.id)===c.id);
  const producedRuns=ownRuns.filter(r=>r.quality?.passed&&r.uploaded);
  for(const r of producedRuns){const m=monthOf(r.uploaded,posting.timezone,year);if(m>=0)months[m].produced++;}
  // Keep production counts after original video files expire; stock only includes files that exist.
  for(const j of jobs.filter(j=>!j.automation_run&&projectChannels.get(j.id)===c.id&&j.state==='done')){const m=monthOf(j.finished||j.created,posting.timezone,year);if(m>=0)months[m].produced++;}
  for(const p of ownPosts){const published=p.state==='published',queued=['queued','held','uploading','processing'].includes(p.state);const m=monthOf(published?(p.published_at||p.checked_at||p.started||p.created):p.scheduled_at,posting.timezone,year);if(m>=0){if(published)months[m].published++;else if(queued)months[m].scheduled++;}}
  const stockRuns=producedRuns.filter(r=>!['cancelled','published','scheduled'].includes(r.state)&&exists(r.file)&&!usedAssets.has('sa_'+r.id)&&!usedJobs.has('j_auto_'+r.id)&&!r.post);
  const stockJobs=ownJobs.filter(j=>!usedJobs.has(j.id));
  const stock=stockRuns.length+stockJobs.length,review=stockRuns.filter(r=>r.state==='needs_review').length;
  const inProduction=ownRuns.filter(r=>['queued','drafting','render_queued','rendering','uploading','checking'].includes(r.state)).length;
  const localNow=new Intl.DateTimeFormat('en',{timeZone:posting.timezone,year:'numeric',month:'numeric'}).formatToParts(now),thisYear=Number(localNow.find(p=>p.type==='year').value),thisMonth=Number(localNow.find(p=>p.type==='month').value)-1;
  let remaining=stock;
  for(let i=0;i<12;i++){const m=months[i];m.gap=Math.max(0,m.target-m.published-m.scheduled);m.future=year>thisYear||year===thisYear&&i>=thisMonth;const used=m.future?Math.min(remaining,m.gap):0;remaining-=used;m.stock_allocated=used;m.to_produce=m.future?m.gap-used:0;}
  const activeMonth=year===thisYear?thisMonth:0,pace=months[activeMonth].target/new Date(Date.UTC(year,activeMonth+1,0)).getUTCDate();
  return {content_type:channelContent(c),visual_style:c.visual_style||'stickman',content_label:CONTENT_TYPES.find(t=>t.id===channelContent(c))?.name,visual_label:VISUAL_STYLES.find(v=>v.id===(c.visual_style||'stickman'))?.name,id:c.id,name:c.name,platform:c.platform,category:c.category||'',style:c.editorial_style||'',niche:c.niche||'',connected:!!c.credentials,timezone:posting.timezone,stock,stock_ready:stock-review,stock_review:review,in_production:inProduction,scheduled:ownPosts.filter(p=>['queued','held','uploading','processing'].includes(p.state)).length,attention:ownPosts.filter(p=>['failed','review','held'].includes(p.state)).length,coverage_days:pace?Math.floor(stock/pace):null,to_produce:months.reduce((n,m)=>n+m.to_produce,0),months,plan_notes:plan?.notes||'',plan_saved:!!plan,plan_updated:plan?.updated||null};
 });
 const unassignedJobs=availableJobs.filter(j=>!j.automation_run&&!projectChannels.get(j.id)&&!usedJobs.has(j.id)).length;
 const unassignedAssets=assets.filter(a=>!a.auto_run&&!usedAssets.has(a.id)&&exists(path.join(config.dataDir,'files','social',a.id+'.mp4'))).length;
 return {year,generated_at:now,channels:rows,unassigned_stock:unassignedJobs+unassignedAssets,totals:{stock:rows.reduce((n,c)=>n+c.stock,0),scheduled:rows.reduce((n,c)=>n+c.scheduled,0),in_production:rows.reduce((n,c)=>n+c.in_production,0),to_produce:rows.reduce((n,c)=>n+c.to_produce,0)},note:'Stock คือคลิปที่มีไฟล์จริงและยังไม่ผูกกับโพสต์ รวมคลิปที่ต้องตรวจ แผนรายปีเป็นเป้าหมาย ไม่ได้สั่งผลิตหรือเผยแพร่เอง'};
}
