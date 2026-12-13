import * as store from './store.js';
import * as db from '../store.js';
import { igApi } from '../social/providers.js';
import { credentialsFor } from '../social/index.js';
const fields=['views','likes','comments','shares','average_view_duration','average_view_percentage','followers_gained'];
async function json(url,token,options={}){const r=await fetch(url,{...options,headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json',...options.headers},signal:AbortSignal.timeout(30000),redirect:'error'});const j=await r.json();if(!r.ok||j.error&&j.error.code!=='ok')throw Error(`Analytics HTTP ${r.status}: ${String(j.error?.code||'permission_or_quota').replace(/[^a-z0-9_-]/gi,'').slice(0,50)}`);return j;}
export async function collect(channel,post){const credentials=await credentialsFor(channel),token=credentials.access_token;const out=Object.fromEntries(fields.map(f=>[f,null])),raw={},warnings=[];const id=post.remote_video_id||post.remote_id;
 if(channel.platform==='youtube'){
  const r=await json(`https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${encodeURIComponent(id)}`,token);raw.statistics=r;
  const stats=r.items?.[0]?.statistics;if(!stats)throw Error('ไม่พบสถิติวิดีโอ');for(const [a,b]of [['views','viewCount'],['likes','likeCount'],['comments','commentCount']])if(stats[b]!==undefined)out[a]=Number(stats[b]);
  const start=new Date(post.published_at||post.started||post.created).toISOString().slice(0,10),end=new Date().toISOString().slice(0,10);
  try{const r=await json('https://youtubeanalytics.googleapis.com/v2/reports?'+new URLSearchParams({ids:'channel==MINE',startDate:start,endDate:end,filters:'video=='+id,metrics:'averageViewDuration,averageViewPercentage'}),token);raw.retention=r;const row=r.rows?.[0];if(row){for(const h of r.columnHeaders||[]){const i=r.columnHeaders.indexOf(h);if(h.name==='averageViewDuration')out.average_view_duration=Number(row[i]);if(h.name==='averageViewPercentage')out.average_view_percentage=Number(row[i]);}}}catch{warnings.push('ยังไม่มี retention หรือยังไม่ได้อนุญาต yt-analytics.readonly');}
 }else if(channel.platform==='tiktok'){
  if(!post.remote_video_id)throw Error('TikTok ยังไม่มี public video ID ใช้นำเข้ารายงานแทน');
  const r=await json('https://open.tiktokapis.com/v2/video/query/?fields=id,view_count,like_count,comment_count,share_count',token,{method:'POST',body:JSON.stringify({filters:{video_ids:[id]}})});raw.statistics=r;const d=r.data?.videos?.[0];if(!d)throw Error('ไม่พบวิดีโอหรือไม่มี video.list');for(const [a,b]of [['views','view_count'],['likes','like_count'],['comments','comment_count'],['shares','share_count']])if(d[b]!==undefined)out[a]=Number(d[b]);
 }else if(['facebook','instagram'].includes(channel.platform)){
  const instagram=channel.platform==='instagram',base=`https://graph.${instagram?igApi(credentials):'facebook'}.com/v23.0/${encodeURIComponent(id)}`;
  const attempt=async(label,fn)=>{try{await fn();}catch(e){warnings.push(label+': '+e.message);}};
  await attempt('ยอดดู',async()=>{
   const r=await json(base+(instagram?'/insights?metric=views,likes,comments,shares':'/video_insights'),token);raw.insights=r;
   const mapping=instagram?{views:'views',likes:'likes',comments:'comments',shares:'shares'}:{total_video_views:'views',total_video_avg_time_watched:'average_view_duration'};
   for(const d of r.data||[]){const k=mapping[d.name],v=d.values?.at(-1)?.value??d.total_value?.value;if(k&&typeof v==='number')out[k]=k==='average_view_duration'?v/1000:v;}
   if(!instagram){
    const value=name=>r.data?.find(d=>d.name===name)?.values?.at(-1)?.value;
    // Reels use play metrics rather than total_video_views; prefer plays including replays.
    for(const name of ['fb_reels_total_plays','blue_reels_play_count','total_video_views']){const v=value(name);if(typeof v==='number'){out.views=v;break;}}
    const avg=value('post_video_avg_time_watched');if(typeof avg==='number')out.average_view_duration=avg/1000;
    const actions=value('post_video_social_actions');for(const key of ['comments','shares'])if(typeof actions?.[key]==='number')out[key]=actions[key];
   }

  });
  for(const [field,key] of (instagram?[['like_count','likes'],['comments_count','comments']]:[['likes.limit(0).summary(true)','likes'],['comments.limit(0).summary(true)','comments'],['shares','shares']])){
   if(out[key]!==null)continue;
   await attempt(key,async()=>{const r=await json(base+'?fields='+encodeURIComponent(field),token);raw[key]=r;const v=instagram?r[field]:key==='shares'?r.shares?.count:r[key]?.summary?.total_count;if(typeof v==='number')out[key]=v;});
  }
  if(fields.every(k=>out[k]===null))throw Error(warnings.join(' · ')||'แพลตฟอร์มยังไม่ส่งสถิติ');
 }else{throw Error('ยังไม่รองรับสถิติแพลตฟอร์มนี้');}

 return {metrics:out,raw,warnings};}
export function record(user,channel,post,b){
 if(channel.owner!==user.id||post.owner!==user.id||post.channel!==channel.id)throw Error('ข้อมูลไม่ใช่ของช่องนี้');
 const collected=Date.parse(b.collected_at||new Date().toISOString()),published=post.published_at||post.started||post.created;
 if(!Number.isFinite(collected)||collected> Date.now()+60000||collected<published)throw Error('เวลาสถิติไม่ถูกต้อง');
 const age=(collected-published)/36e5,buckets=[6,24,72,168],bucket=buckets.reduce((a,v)=>Math.abs(v-age)<Math.abs(a-age)?v:a,6);
 const metrics={};for(const f of fields){const v=b.metrics?.[f];if(v===null||v===undefined||v===''){metrics[f]=null;continue;}const n=Number(v);if(!Number.isFinite(n)||n<0)throw Error('สถิติต้องเป็นตัวเลขไม่ติดลบ');metrics[f]=n;}
 const id=post.id+'_'+String(collected);const previous=store.get('metrics',id);if(previous&&previous.owner!==user.id)throw Error('ข้อมูลไม่ถูกต้อง');
 return store.put('metrics',{id,owner:user.id,channel:channel.id,post:post.id,run:post.auto_run||null,collected_at:collected,published_at:published,age_hours:age,bucket,comparable:Math.abs(age-bucket)<=Math.max(2,bucket*.15)&&b.provisional!==true,paid:b.paid===true,source:b.source||'manual',metrics,raw:b.raw||null,warnings:b.warnings||[]});
}
export function parseCSV(text){
 const rows=[];let row=[],cell='',quote=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quote&&text[i+1]==='"'){cell+='"';i++;}else quote=!quote;}else if(c===','&&!quote){row.push(cell);cell='';}else if(c==='\n'&&!quote){row.push(cell.replace(/\r$/,''));rows.push(row);row=[];cell='';}else cell+=c;}if(quote)throw Error('CSV quote ไม่ครบ');if(cell||row.length){row.push(cell.replace(/\r$/,''));rows.push(row);}const headers=rows.shift()?.map(h=>h.trim());if(!headers?.includes('post_id'))throw Error('CSV ต้องมี post_id');return rows.filter(r=>r.some(Boolean)).map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]||''])));
}
export function importCSV(user,channel,text){if(text.length>1000000)throw Error('CSV ใหญ่เกิน 1 MB');const rows=parseCSV(text);if(rows.length>1000)throw Error('นำเข้าได้ครั้งละ 1000 แถว');const valid=rows.map(b=>{const p=db.get('social_posts',b.post_id);if(!p||p.owner!==user.id||p.channel!==channel.id)throw Error('post_id ไม่ใช่ของช่องนี้');if(!b.collected_at)throw Error('CSV ต้องมี collected_at');return {p,b};});return store.transaction(()=>valid.map(({p,b})=>record(user,channel,p,{...b,metrics:b,source:'csv',paid:b.paid==='true',provisional:b.provisional==='true'})));}
let busy=false;
export async function tick(){if(busy)return;busy=true;try{
 const posts=db.list('social_posts',p=>p.state==='published'),latestByOwner=new Map();let scanned=0;
 for(const p of posts){if(++scanned%25===0)await new Promise(resolve=>setImmediate(resolve));const settings=store.get('settings',p.channel);if(!settings?.analytics&&!store.get('analytics_tracking',p.owner)?.enabled)continue;if(!latestByOwner.has(p.owner)){const latest=new Map();for(const row of store.list('metrics',p.owner)){if(!latest.has(row.post)||latest.get(row.post).collected_at<row.collected_at)latest.set(row.post,row);}latestByOwner.set(p.owner,latest);}
  const last=latestByOwner.get(p.owner).get(p.id),attempt=store.get('metric_attempts',p.id);const now=Date.now(),age=(now-(p.published_at||p.started||p.created))/36e5;
  const interval=age>30*24?24*36e5:6*36e5;
  if(age<0||attempt&&now-attempt.at<interval||last&&now-last.collected_at<interval)continue;
  const channel=db.get('social_channels',p.channel),user=db.get('users',p.owner);if(!channel?.credentials||!user)continue;
  try{const result=await collect(channel,p);record(user,channel,p,{...result,source:'api'});store.put('metric_attempts',{id:p.id,owner:p.owner,channel:p.channel,at:now,ok:true});}catch(e){store.put('metric_attempts',{id:p.id,owner:p.owner,channel:p.channel,at:now,ok:false,error:e.message});}return;
 }
}finally{busy=false;}}

// Safe, owner-scoped summaries for clip cards. Raw provider responses never leave this API.
export function summaries(owner){
 const latest=new Map();for(const row of store.list('metrics',owner)){if(!latest.has(row.post)||latest.get(row.post).collected_at<row.collected_at)latest.set(row.post,row);}
 const attempts=new Map(store.list('metric_attempts',owner).map(a=>[a.id,a]));
 const analyses=new Map(store.list('post_analysis',owner).map(a=>[a.id,a]));
 return post=>{const r=latest.get(post),a=attempts.get(post);const analysis=analyses.get(post);return {analysis:analysis?{state:analysis.state==='running'&&Date.now()-analysis.updated>360000?'error':analysis.state,text:analysis.text,error:analysis.error,provider:analysis.provider,metrics_at:analysis.metrics_at,updated:analysis.updated}:null,metrics:r?.metrics||null,collected_at:r?.collected_at||null,warnings:r?.warnings||[],error:a&&!a.ok&&a.at>=(r?.collected_at||0)?a.error:null};};
}
const collecting=new Map();
export async function refreshPost(user,id){
 const post=db.get('social_posts',id),channel=post&&db.get('social_channels',post.channel);
 if(!post||post.owner!==user.id||!channel||channel.owner!==user.id||post.state!=='published')throw Object.assign(Error('ไม่พบโพสต์ที่เผยแพร่ของคุณ'),{status:404});
 const previous=store.get('metric_attempts',id);
 if(collecting.has(id))return collecting.get(id);
 if(previous&&Date.now()-previous.at<300000)return summaries(user.id)(id);
 const task=(async()=>{
  try{record(user,channel,post,{...await collect(channel,post),source:'api'});store.put('metric_attempts',{id,owner:user.id,channel:channel.id,at:Date.now(),ok:true});}
  catch(e){store.put('metric_attempts',{id,owner:user.id,channel:channel.id,at:Date.now(),ok:false,error:String(e.message).slice(0,500)});}
  return summaries(user.id)(id);
 })();collecting.set(id,task);try{return await task;}finally{collecting.delete(id);}
}
