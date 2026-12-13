import * as db from './store.js';
import * as store from './automation/store.js';
const KEYS=['views','likes','comments','shares'],DAY=86400000,OFFSET=7*3600000;
const stamp=(year,month)=>Date.UTC(year,month,1)-OFFSET;
const published=p=>Number(p.published_at||p.started||p.created);
const fail=message=>Object.assign(Error(message),{status:400});
export function growth(current,previous){if(current===null||previous===null)return {percent:null,reason:'ข้อมูลไม่พอเปรียบเทียบ'};if(previous===0)return {percent:null,reason:current===0?'ทั้งสองช่วงเป็น 0':'ฐานเดิมเป็น 0 คำนวณเปอร์เซ็นต์ไม่ได้'};return {percent:(current-previous)/previous*100,reason:null};}
// Snapshots are cumulative. Never sum snapshots as period totals or replace missing values with zero.
export function periodTotals(posts,snapshots,start,end,now=Date.now()){
 const cutoff=Math.min(end,now),eligible=posts.filter(p=>published(p)<cutoff),metrics={};
 for(const key of KEYS){let known=0,total=0,negative=0;
  for(const p of eligible){const rows=snapshots.get(p.id)||[],valueAt=time=>rows.filter(r=>r.collected_at<=time&&Number.isFinite(r.metrics?.[key])).at(-1);
   const last=valueAt(cutoff);if(!last||cutoff-last.collected_at>26*3600000||last.collected_at<start)continue;
   const isNew=published(p)>=start,base=isNew?null:valueAt(start);
   if(!isNew&&(!base||start-base.collected_at>26*3600000))continue;
   const delta=last.metrics[key]-(isNew?0:base.metrics[key]);if(delta<0){negative++;continue;}total+=delta;known++;
  }
  metrics[key]={value:known?total:null,known,expected:eligible.length,complete:eligible.length>0&&known===eligible.length,corrections:negative};
 }
 return {start,end,as_of:cutoff,in_progress:now<end,published:posts.filter(p=>published(p)>=start&&published(p)<cutoff).length,metrics};
}
export function report(user,q={},now=Date.now()){
 const year=Number(q.year||new Date(now+OFFSET).getUTCFullYear()),mode=q.mode==='month'?'month':'quarter';if(!Number.isInteger(year)||year<2000||year>2100)throw fail('ปีไม่ถูกต้อง');
 const allChannels=db.list('social_channels',c=>c.owner===user.id&&!c.mock),channels=allChannels.filter(c=>(!q.channel||c.id===q.channel)&&(!q.platform||q.platform==='all'||c.platform===q.platform)),ids=new Set(channels.map(c=>c.id));
 const posts=db.list('social_posts',p=>p.owner===user.id&&ids.has(p.channel)&&p.state==='published'),postIds=new Set(posts.map(p=>p.id));
 const rows=store.list('metrics',user.id).filter(r=>postIds.has(r.post)).sort((a,b)=>a.collected_at-b.collected_at),snapshots=new Map();for(const r of rows){const a=snapshots.get(r.post)||[];a.push(r);snapshots.set(r.post,a);}
 const step=mode==='month'?1:3,count=12/step,periods=[];
 for(let i=0;i<count;i++){const start=stamp(year,i*step),end=stamp(year,(i+1)*step),current=periodTotals(posts,snapshots,start,end,now),prior=periodTotals(posts,snapshots,stamp(year,(i-1)*step),start,now),yoy=periodTotals(posts,snapshots,stamp(year-1,i*step),stamp(year-1,(i+1)*step),now);
  const compare=b=>current.in_progress?{percent:null,reason:'ช่วงปัจจุบันยังไม่จบ'}:!current.metrics.views.complete||!b.metrics.views.complete?{percent:null,reason:'ข้อมูลขอบช่วงไม่ครบ'}:growth(current.metrics.views.value,b.metrics.views.value);
  periods.push({...current,label:mode==='month'?String(i+1):'Q'+(i+1),previous:compare(prior),yoy:compare(yoy),previous_views:prior.metrics.views.value,yoy_views:yoy.metrics.views.value});
 }
 const latest={};for(const key of KEYS){const values=posts.map(p=>snapshots.get(p.id)?.at(-1)?.metrics?.[key]).filter(Number.isFinite);latest[key]={value:values.length?values.reduce((a,b)=>a+b,0):null,known:values.length,expected:posts.length};}
 const analyses=store.list('post_analysis',user.id).filter(a=>postIds.has(a.id)).sort((a,b)=>b.updated-a.updated).map(a=>{const p=posts.find(p=>p.id===a.id),c=channels.find(c=>c.id===p.channel),j=db.get('jobs',p.source_job);return {post:p.id,title:j?.owner===user.id?j.title:p.title||'คลิป',channel:c.name,platform:p.platform,url:p.url||null,state:a.state,text:a.text,error:a.error,provider:a.provider,updated:a.updated,metrics_at:a.metrics_at,stale:a.metrics_at!==snapshots.get(p.id)?.at(-1)?.collected_at};});
 const first=rows[0]?.collected_at||null,last=rows.at(-1)?.collected_at||null;
 return {year,mode,timezone:'Asia/Bangkok',generated_at:now,latest,periods,analyses,posts:posts.length,coverage:{first,last,snapshots:rows.length},tracking:store.get('analytics_tracking',user.id)?.enabled===true,method:'ผลต่างยอดสะสมจาก snapshot ใกล้ขอบช่วง (แต่ละขอบช่วงคลาดเคลื่อนได้ไม่เกิน 26 ชั่วโมง) เฉพาะโพสต์ที่ระบบติดตาม ไม่ใช่ยอดทั้งเพจจาก Insights รายวัน; ไม่รวมค่าที่ลดลงจากการแก้ไขของแพลตฟอร์ม; ยอดรวมข้ามแพลตฟอร์มไม่ใช่ผู้ชมไม่ซ้ำ',channels:allChannels.map(c=>({id:c.id,name:c.name,platform:c.platform}))};
}
