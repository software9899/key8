import {assertNewsPublish} from '../news/provenance.js';
import {publicationTargets,queueNewsTargets,newsPublicationState} from './news-publication.js';
import {projectUsage} from '../usage.js';
import {dashboard as stockOverview} from './dashboard.js';
import {CONTENT_TYPES,isMusic,channelContent,validateContent} from '../content.js';
import {compose as composeMusic,sceneScript,validatePlan} from '../music/plan.js';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pipeline } from 'node:stream/promises';
import { Transform } from 'node:stream';
import { config } from '../config.js';
import * as db from '../store.js';
import * as store from './store.js';
import * as svc from '../service.js';
import * as profiles from '../social/profiles.js';
import * as social from '../social/index.js';
import { suggestTopics, writeScript, canAskClaude } from '../script.js';
import { nextSlot, postingProfile } from '../social/matching.js';
import { scriptQuality, mediaQuality, timelineQuality } from './quality.js';
import * as learning from './learning.js';
import { run as processRun } from '../render/proc.js';
const error=(message,status=400)=>Object.assign(Error(message),{status});
const must=(v,message,status=400)=>{if(!v)throw error(message,status);};
export function ownerOnly(user){must(user?.admin||config.claudeOwnerEmail&&user?.email===config.claudeOwnerEmail||process.env.AUTOMATION_OWNER_ID&&user?.id===process.env.AUTOMATION_OWNER_ID,'ส่วนนี้สำหรับเจ้าของ ตั้ง AUTOMATION_OWNER_ID หรือใช้บัญชีผู้ดูแล',403);}
function channelOf(user,id){const c=db.get('social_channels',id);must(c&&c.owner===user.id,'ไม่พบช่อง',404);return c;}
function runOf(user,id){const r=store.get('runs',id);must(r&&r.owner===user.id,'ไม่พบงาน',404);return r;}
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
export const defaults={content_type:'narration',visual_style:'stickman',captions:true,music:{genre:'ambient',mood:'calm',instruments:'piano, soft strings',seconds:90,bpm:80},enabled:false,mode:'review',seconds:45,buffer:8,daily_clips:4,daily_budget:100,reserve_per_clip:20,owner_daily_budget:200,privacy:'private',made_for_kids:false,art:true,objective:'average_view_percentage',analytics:false,auto_learn:false,forbidden:[],pillars:[],pronunciations:[],source_notes:'',goal:'สร้างเนื้อหาที่ตรงกลุ่มเป้าหมายและมีประโยชน์'};
export function settings(user,id){const c=channelOf(user,id),saved=store.get('settings',id);return {...defaults,made_for_kids:c.category==='kids',...saved,content_type:c.content_type||saved?.content_type||channelContent(c),visual_style:c.visual_style||saved?.visual_style||(['music','instrumental'].includes(c.category)?'illustration':'stickman'),owner_daily_budget:globalState(user).daily_budget||defaults.owner_daily_budget,id,owner:user.id};}
export function dailyCadence(user,id,b){
 const c=channelOf(user,id),weekly=b.pattern==='weekday_weekend',count=weekly?5:Number(b.count),s=settings(user,id);
 must([3,4,5].includes(count),'เลือกวันละ 3–5 เวลา');
 const preset={3:['09:00','14:00','19:00'],4:['09:00','12:00','16:00','20:00'],5:['08:00','11:00','14:00','17:00','20:00']};
 let posting;try{posting=postingProfile({timezone:b.timezone||c.posting?.timezone||'Asia/Bangkok',slots:weekly?preset[3]:b.slots||preset[count],daily_limit:weekly?3:count,gap_minutes:120,...(weekly?{weekend:{slots:preset[5],daily_limit:5}}:{})});}catch(e){throw Object.assign(e,{status:400});}
 must(posting.slots.length===(weekly?3:count),'จำนวนเวลาต้องตรงกับจำนวนโพสต์ต่อวันและไม่ซ้ำ');
 const minutes=posting.slots.map(t=>Number(t.slice(0,2))*60+Number(t.slice(3)));
 must(minutes.every((m,i)=>!i||m-minutes[i-1]>=120)&&minutes[0]+1440-minutes.at(-1)>=120,'แต่ละเวลาต้องห่างกันอย่างน้อย 2 ชั่วโมง');
 db.put('social_channels',{...c,posting,updated:Date.now()});
 store.put('settings',{...s,daily_clips:count,buffer:Math.max(s.buffer,count*2),updated:Date.now()});
 event(user,id,'daily_cadence',{posting,daily_clips:count});
 return {posting,daily_clips:count,buffer:Math.max(s.buffer,count*2),enabled:s.enabled,mode:s.mode};
}
export function update(user,id,b){const c=channelOf(user,id),s=settings(user,id);const out={...s};
 if(b.content_type!==undefined)out.content_type=String(b.content_type);if(b.visual_style!==undefined)out.visual_style=String(b.visual_style);validateContent(out.content_type,out.visual_style);if(b.captions!==undefined)out.captions=b.captions===true;
 if(b.music!==undefined){must(b.music&&typeof b.music==='object','รายละเอียดเพลงไม่ถูกต้อง');out.music={...s.music};for(const k of ['genre','mood','instruments'])if(b.music[k]!==undefined)out.music[k]=String(b.music[k]).slice(0,200);for(const k of ['seconds','bpm'])if(b.music[k]!==undefined){const n=Number(b.music[k]);must(Number.isFinite(n)&&n>=(k==='seconds'?30:30)&&n<=(k==='seconds'?300:240),'ความยาวเพลง 30–300 วินาที / BPM 30–240');out.music[k]=n;}}
 for(const k of ['seconds','buffer','daily_clips','daily_budget','reserve_per_clip','owner_daily_budget'])if(b[k]!==undefined){const n=Number(b[k]),limits={seconds:[15,75],buffer:[1,14],daily_clips:[1,12],daily_budget:[1,100000],reserve_per_clip:[1,10000],owner_daily_budget:[1,100000]};must(Number.isFinite(n)&&n>=limits[k][0]&&n<=limits[k][1],`ค่า ${k} ไม่ถูกต้อง`);if(['buffer','daily_clips'].includes(k))must(Number.isInteger(n),'จำนวนต้องเป็นจำนวนเต็ม');out[k]=n;}
 for(const k of ['enabled','art','analytics','auto_learn','made_for_kids'])if(b[k]!==undefined)out[k]=b[k]===true;
 if(b.mode!==undefined){must(['prepare','review','auto'].includes(b.mode),'โหมดไม่ถูกต้อง');out.mode=b.mode;}
 if(b.privacy!==undefined){must(['private','unlisted','public'].includes(b.privacy),'ผู้ชมไม่ถูกต้อง');out.privacy=b.privacy;}
 if(b.objective!==undefined){must(['average_view_percentage','average_view_duration','share_rate'].includes(b.objective),'เป้าหมายสถิติไม่ถูกต้อง');out.objective=b.objective;}
 for(const k of ['goal','source_notes'])if(b[k]!==undefined)out[k]=String(b[k]).slice(0,5000);
 if(b.forbidden!==undefined){must(Array.isArray(b.forbidden)&&b.forbidden.length<=30,'คำที่ห้ามต้องเป็นรายการไม่เกิน 30 คำ');out.forbidden=b.forbidden.map(x=>String(x).trim().slice(0,100)).filter(Boolean);}
 for(const k of ['pillars'])if(b[k]!==undefined){must(Array.isArray(b[k])&&b[k].length<=20,'หัวข้อหลักไม่เกิน 20 หัวข้อ');out[k]=b[k].map(x=>String(x).trim().slice(0,200)).filter(Boolean);}
 if(b.pronunciations!==undefined){must(Array.isArray(b.pronunciations)&&b.pronunciations.length<=100,'คำอ่านไม่เกิน 100 คู่');out.pronunciations=b.pronunciations.map(x=>{must(typeof x.from==='string'&&x.from.trim()&&typeof x.to==='string'&&x.to.trim()&&x.from.length<=100&&x.to.length<=100,'คำอ่านไม่ถูกต้อง');return {from:x.from.trim(),to:x.to.trim()};});}
 if(isMusic(out.content_type)){must(out.visual_style==='illustration','เพลงใช้ภาพประกอบ + Caption');must(!out.auto_learn,'เพลงยังไม่รองรับการทดลอง hook ของบทพากย์');}
 if(out.enabled||out.mode==='auto'){must(b.consent===true,'ยืนยันขอบเขตการทำงานและงบประมาณ');if(out.mode==='auto'){must(c.credentials,'เชื่อมบัญชีก่อนเปิดโพสต์อัตโนมัติ');must(c.platform!=='tiktok','TikTok ส่วนตัวใช้โหมดเตรียมหรือตรวจรายคลิป');must(c.platform!=='facebook'||out.privacy==='public','Facebook Page เผยแพร่สาธารณะ');}}
 if(out.enabled)must(!globalState(user).stopped,'ปลดหยุดระบบก่อน');store.put('owner_settings',{...globalState(user),daily_budget:out.owner_daily_budget});
 out.updated=Date.now();store.put('settings',out);db.put('social_channels',{...c,content_type:out.content_type,visual_style:out.visual_style});learning.recipe(c,out);event(user,id,'settings_changed',{mode:out.mode,enabled:out.enabled});return out;
}
function event(user,channel,type,detail={}){return store.put('events',{id:store.id('event'),owner:user.id,channel,type,detail,created:Date.now()});}
export function globalState(user){return store.get('owner_settings',user.id)||{id:user.id,owner:user.id,stopped:false};}
export function stopAll(user,stopped){store.put('owner_settings',{...globalState(user),stopped:!!stopped,updated:Date.now()});if(stopped){for(const s of store.list('settings',user.id))store.put('settings',{...s,enabled:false});for(const p of db.list('social_posts',p=>p.owner===user.id&&p.state==='queued'))db.put('social_posts',{...p,state:'held',hold_reason:'เจ้าของกดหยุดทั้งหมด'});for(const c of db.list('social_channels',c=>c.owner===user.id&&c.automation?.enabled))db.put('social_channels',{...c,automation:{...c.automation,enabled:false}});for(const c of db.list('social_campaigns',c=>c.owner===user.id&&c.state==='active'))db.put('social_campaigns',{...c,state:'paused',reason:'เจ้าของกดหยุดทั้งหมด'});}event(user,null,stopped?'emergency_stop':'stop_released');return globalState(user);}
function dayKey(t=Date.now()){return new Date(t+7*3600e3).toISOString().slice(0,10);}
function reserve(user,c,s,amount,kind,run){const entries=store.list('costs',user.id).filter(e=>e.day===dayKey());const value=e=>e.actual??e.reserved;must(entries.filter(e=>e.channel===c.id).reduce((n,e)=>n+value(e),0)+amount<=s.daily_budget,'ถึงงบสำรองรายวันของช่อง');must(entries.reduce((n,e)=>n+value(e),0)+amount<=Math.min(globalState(user).daily_budget||s.owner_daily_budget,s.optimizer_owner_limit??Infinity),'ถึงงบสำรองรวมรายวัน');return store.put('costs',{id:store.id('cost'),owner:user.id,channel:c.id,run,day:dayKey(),reserved:amount,actual:null,kind,created:Date.now()});}
export function cost(user,id,amount){const c=store.get('costs',id);must(c?.owner===user.id,'ไม่พบต้นทุน',404);must(Number.isFinite(Number(amount))&&Number(amount)>=0,'ต้นทุนไม่ถูกต้อง');return store.put('costs',{...c,actual:Number(amount)});}
const normalize=s=>String(s).normalize('NFC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'');
function similar(a,b){a=normalize(a);b=normalize(b);if(a===b)return true;const grams=s=>new Set(Array.from({length:Math.max(0,s.length-2)},(_,i)=>s.slice(i,i+3)));const x=grams(a),y=grams(b);return x.size&&y.size?[...x].filter(v=>y.has(v)).length/new Set([...x,...y]).size>.7:false;}
function assertStockCapacity(user,id,count){
 const s=settings(user,id);must(s.enabled&&['prepare','review'].includes(s.mode),'ช่องต้องเปิดใช้และอยู่ในโหมดเตรียมหรือตรวจ',409);
 must(!isMusic(s.content_type),'โหมดประหยัดสต็อกยังไม่รองรับเพลง',409);
 const runs=store.list('runs',user.id).filter(r=>r.channel===id),today=runs.filter(r=>dayKey(r.created)===dayKey()).length;
 must(today+count<=s.daily_clips,'ถึงจำนวนคลิปรายวัน',409);
 const c=stockOverview(user,Number(dayKey().slice(0,4))).channels.find(c=>c.id===id);
 const open=runs.filter(r=>!['published','cancelled','failed'].includes(r.state)).length;
 must(Math.max(c.stock+c.in_production,open)+count<=s.buffer,'สต็อกและงานที่กำลังผลิตเต็ม buffer แล้ว',409);
 return s;
}
export async function prepareStock(user,id,b){
 ownerOnly(user);channelOf(user,id);must(Number.isInteger(b.count)&&b.count>=1&&b.count<=14,'สร้างได้ 1–14 คลิปต่อชุด');
 must(b.optimizerDay===dayKey(),'วันงบไม่ตรงกับรอบผลิต',409);
 must(['kit','reuse'].includes(b.visualMode),'โหมดภาพสต็อกไม่ถูกต้อง');
 must(Number.isFinite(b.maxReservation)&&b.maxReservation>0&&Number.isFinite(b.ownerCostCeiling),'ต้องกำหนดเพดานงบ');
 const key=user.id+'_'+id+'_'+b.optimizerDay;
 const completed=store.get('optimizer_channel_requests',key);if(completed?.state==='completed')return completed.runs.map(id=>store.get('runs',id)).filter(Boolean);
 assertStockCapacity(user,id,b.count);
 const prior=store.transaction(()=>{const old=store.get('optimizer_channel_requests',key);if(old)return old;store.put('optimizer_channel_requests',{id:key,owner:user.id,state:'started',created:Date.now()});return null;});
 if(prior){must(prior.state==='completed','รอบนี้เคยเริ่มผลิตแล้ว ตรวจผลก่อน ห้ามส่งซ้ำอัตโนมัติ',409);return prior.runs.map(id=>store.get('runs',id)).filter(Boolean);}
 try{const runs=await prepare(user,id,b,{stockOnly:true});store.put('optimizer_channel_requests',{id:key,owner:user.id,state:'completed',runs:runs.map(r=>r.id),created:Date.now()});return runs;}
 catch(e){store.put('optimizer_channel_requests',{id:key,owner:user.id,state:'needs_attention',created:Date.now()});throw e;}
}
export async function prepare(user,id,b={}, {stockOnly=false}={}){if(store.get('business_channel_policy',user.id)?.pause_unready){const channel=channelOf(user,id);must(channel.credentials&&channel.token?.valid===true&&channel.token?.source==='platform'&&(!channel.token.expires_at||channel.token.expires_at>Date.now()),'พักผลิตอัตโนมัติ: ช่องยังไม่พร้อมเผยแพร่',409);}
 const c=channelOf(user,id),s={...settings(user,id)};
 if(stockOnly){const used=store.list('costs',user.id).filter(e=>e.day===dayKey()&&e.channel===id).reduce((n,e)=>n+(e.actual??e.reserved),0);Object.assign(s,{mode:'prepare',art:false,visual_style:s.content_type==='chat'?'chat':'stickman',daily_budget:Math.min(s.daily_budget,used+b.maxReservation),optimizer_owner_limit:b.ownerCostCeiling});}
 must(!globalState(user).stopped,'ระบบถูกหยุดทั้งหมด');const count=Number(b.count||1);must(Number.isInteger(count)&&count>=1&&count<=14,'สร้างได้ 1–14 คลิปต่อชุด');
 const open=store.list('runs',user.id).filter(r=>r.channel===id&&!['published','cancelled','failed'].includes(r.state));must(open.length+count<=14,'คิวช่องนี้เต็ม 14 คลิป');
 let topics=Array.isArray(b.topics)?b.topics.map(t=>String(t).trim()).filter(Boolean).slice(0,count):[];
 const existing=store.list('runs',user.id).filter(r=>r.channel===id).map(r=>r.topic);
 if(!topics.length){must(canAskClaude(user),'ตั้งค่า AI สำหรับเขียนบทก่อน');store.transaction(()=>reserve(user,c,s,Math.max(1,s.reserve_per_clip*.1),'topic_planning',null));const r=await suggestTopics({count,theme:[c.niche,c.audience,s.goal,...s.pillars].filter(Boolean).join(' ').slice(0,500),avoid:existing.slice(-40),format:s.content_type,context:JSON.stringify({goal:s.goal,pillars:s.pillars,audience:c.audience,forbidden:s.forbidden,recent_observations:learning.analysis(c,s).topics.slice(0,5),instruction:'Explore adjacent questions that fit the same audience; do not repeat topics or treat views as proof of causation.'}),seconds:s.seconds,user});topics=r.topics.map(t=>t.topic);}
 must(topics.length,'ไม่มีหัวข้อ');const unique=[];for(const t of topics){must(t.length<=200,'หัวข้อยาวเกิน 200 ตัวอักษร');if(![...existing,...unique].some(e=>similar(t,e)))unique.push(t);}must(unique.length,'หัวข้อซ้ำหรือใกล้เคียงกับงานเดิมทั้งหมด');
 return store.transaction(()=>{
  must(!globalState(user).stopped,'ระบบถูกหยุดระหว่างคิดหัวข้อ');if(stockOnly){if(b.optimizerConfigVersion!==undefined){const cfg=store.get('optimizer_settings',user.id);must(cfg&&!cfg.dryRun&&cfg.updated===b.optimizerConfigVersion,'เจ้าของเปลี่ยนค่าหรือหยุดเติมคิวระหว่างคิดหัวข้อ',409);}
  const latest=assertStockCapacity(user,id,unique.length);s.daily_budget=Math.min(s.daily_budget,latest.daily_budget);must(b.optimizerDay===dayKey()&&latest.reserve_per_clip===s.reserve_per_clip,'งบหรือวันผลิตเปลี่ยนระหว่างคิดหัวข้อ',409);}
  const runs=store.list('runs',user.id).filter(r=>r.channel===id);must(runs.filter(r=>!['published','cancelled','failed'].includes(r.state)).length+unique.length<=14,'คิวเต็ม');
  const occupied=db.list('social_posts',p=>p.channel===id&&!['failed','cancelled'].includes(p.state)).map(p=>p.scheduled_at).concat(runs.filter(r=>r.state!=='cancelled').map(r=>r.publish_at));
  // News clips (b.news) use their own posting profile (audience peak times) and must go out before b.window_end; extra topics are dropped.
  const out=[];for(const topic of unique.filter(t=>!runs.some(r=>similar(t,r.topic)))){const publish_at=nextSlot(b.posting||c.posting,occupied);if(b.window_end&&(!publish_at||publish_at>b.window_end))break;must(publish_at,'ไม่มีเวลาว่างในตาราง');const runId=store.id('run'),recipe=learning.choose(c,s,runs.length+out.length);occupied.push(publish_at);reserve(user,c,s,s.reserve_per_clip,b.news?'news_clip':'clip',runId);
   out.push(store.put('runs',{id:runId,owner:user.id,channel:id,topic,content_type:s.content_type,visual_style:s.visual_style,recipe:recipe.id,recipe_snapshot:recipe,settings_snapshot:{...s},...(stockOnly?{stock_only:true,optimizer_day:b.optimizerDay,economy_visual_mode:b.visualMode}:{}),state:'queued',created:Date.now(),publish_at,attempts:0,art_attempted:false,quality:null,...(b.news?{news:{...b.news,angle:String(b.angles?.[topic]||'').slice(0,500)},news_posting:b.posting||null,window_end:b.window_end||null}:{})}));}
  return out;
 });
}
export function workers(user){return store.list('workers',user.id).map(({token_hash,...w})=>({...w,online:Date.now()-(w.seen||0)<90000}));}
export function createWorker(user,name){const token='kw_'+crypto.randomBytes(32).toString('base64url'),w={id:store.id('worker'),owner:user.id,name:String(name||'เครื่องผลิต').slice(0,80),token_hash:sha(token),created:Date.now(),seen:0};store.put('workers',w);return {id:w.id,token};}
export function revokeWorker(user,id){const w=store.get('workers',id);must(w?.owner===user.id,'ไม่พบ worker',404);store.put('workers',{...w,revoked:true});return {ok:true};}
export function workerAuth(token){must(typeof token==='string'&&token.length<200,'Worker token ไม่ถูกต้อง',401);const digest=sha(token),w=store.list('workers').find(w=>!w.revoked&&w.token_hash===digest);must(w,'Worker token ไม่ถูกต้อง',401);return w;}
export function claim(w,capabilities={}){return store.transaction(()=>{
 const fresh=store.get('workers',w.id);must(fresh&&!fresh.revoked,'Worker ถูกยกเลิก',401);store.put('workers',{...fresh,seen:Date.now(),music_ready:capabilities.music===true});if(globalState({id:w.owner}).stopped)return null;
 const live=store.list('runs',w.owner).find(r=>r.worker===w.id&&['rendering','uploading'].includes(r.state)&&r.lease_until>Date.now());if(live)return null;
 const r=store.list('runs',w.owner).filter(r=>r.state==='render_queued'&&(!isMusic(r.content_type)||capabilities.music===true)).sort((a,b)=>a.publish_at-b.publish_at)[0];if(!r)return null;
 const lease=crypto.randomBytes(24).toString('base64url');store.put('runs',{...r,state:'rendering',worker:w.id,lease_hash:sha(lease),lease_until:Date.now()+120000,render_attempts:(r.render_attempts||0)+1});
 const p=db.get('projects',r.project);must(p?.owner===w.owner&&p.script,'ไม่มีบทของงานนี้');const script=p.script;return {id:r.id,lease,script,content_type:r.content_type||'narration',visual_style:r.visual_style||'stickman',captions:r.settings_snapshot.captions!==false,music_plan:r.music_plan||null,seconds:r.recipe_snapshot.seconds,language:p.language,provider_preference:'worker-config',pronunciations:r.settings_snapshot.pronunciations||[]};
 });}
function leased(w,id,lease){must(!store.get('workers',w.id)?.revoked,'Worker ถูกยกเลิก',401);const r=store.get('runs',id);must(r&&r.owner===w.owner&&r.worker===w.id&&r.lease_hash===sha(String(lease||''))&&r.lease_until>Date.now()&&['rendering','uploading'].includes(r.state),'Lease หมดอายุหรือไม่ใช่งานของ worker',409);must(!globalState({id:w.owner}).stopped,'เจ้าของหยุดระบบ',409);return r;}
export function heartbeat(w,id,lease,b={}){return store.transaction(()=>{const r=leased(w,id,lease);const progress=Number(b.progress);store.put('runs',{...r,lease_until:Date.now()+120000,progress:Number.isFinite(progress)?Math.min(.99,Math.max(0,progress)):r.progress,step:String(b.step||r.step||'render').slice(0,80)});const current=store.get('workers',w.id);store.put('workers',{...current,seen:Date.now()});return {ok:true};});}
export function workerFail(w,id,lease,message,permanent=false){const r=leased(w,id,lease);store.put('runs',{...r,state:!permanent&&!isMusic(r.content_type)&&(r.render_attempts||0)<3?'render_queued':'needs_review',error:String(message||'worker failed').slice(0,500),lease_until:0,worker:null});return {ok:true};}
const filesDir=()=>{const p=path.join(config.dataDir,'files','automation');fs.mkdirSync(p,{recursive:true});return p;};
const uploads=new Set();
export async function receive(w,id,lease,req){must(!uploads.has(id),'งานนี้กำลังรับไฟล์อยู่',409);let r=leased(w,id,lease);must((r.timeline?.length||isMusic(r.content_type))&&Number.isFinite(r.duration),'ส่งข้อมูลเสียงและซับก่อนอัปโหลด');must(req.is('video/mp4'),'ต้องส่ง Content-Type video/mp4');const file=path.join(filesDir(),id+'-'+r.render_attempts+'.mp4'),tmp=file+'.part';let size=0;must(Number(req.headers['content-length']||0)<=200*1024*1024,'ไฟล์เกิน 200 MB',413);
 uploads.add(id);store.put('runs',{...r,state:'uploading',lease_until:Date.now()+120000});try{
 await pipeline(req,new Transform({transform(chunk,enc,cb){size+=chunk.length;cb(size>200*1024*1024?error('ไฟล์เกิน 200 MB',413):null,chunk);}}),fs.createWriteStream(tmp,{flags:'w',mode:0o600}));
 r=leased(w,id,lease);fs.renameSync(tmp,file);store.put('runs',{...r,state:'checking',file,lease_until:0,worker:null,uploaded:Date.now(),progress:1});return {ok:true};
 }catch(e){fs.rmSync(tmp,{force:true});const live=store.get('runs',id);if(live?.state==='uploading'&&live.lease_hash===r.lease_hash)store.put('runs',{...live,state:'rendering'});throw e;}finally{uploads.delete(id);}}
export function completion(w,id,lease,b){const r=leased(w,id,lease);const quality=timelineQuality(b.timeline,Number(b.duration),{allowEmpty:isMusic(r.content_type)});must(quality.passed,quality.issues.join('; '));must(b.timeline.length<=300,'ซับมากเกินไป');store.put('runs',{...r,timeline:b.timeline.map(l=>({start:l.start,end:l.end,text:String(l.text).slice(0,300)})),duration:Number(b.duration),voice_provider:String(b.voice_provider||'unknown').slice(0,50)});return {ok:true};}
export function dashboard(user,id){const c=channelOf(user,id),s=settings(user,id),runs=store.list('runs',user.id).filter(r=>r.channel===id).sort((a,b)=>b.created-a.created).map(({lease_hash,file,...r})=>r);
 return {channel:(({credentials,...v})=>({...v,connected:!!credentials}))(c),settings:s,global:globalState(user),runs,workers:workers(user),costs:store.list('costs',user.id).filter(c=>c.channel===id),events:store.list('events',user.id).filter(e=>e.channel===id).slice(-50),metrics:store.list('metrics',user.id).filter(m=>m.channel===id).slice(-500),metric_attempts:store.list('metric_attempts',user.id).filter(m=>m.channel===id),learning:learning.analysis(c,s),writer_ready:canAskClaude(user)};
}
export function action(user,id,command,b={}){let r=runOf(user,id);if(command==='cancel'){must(!['published','scheduled'].includes(r.state),'ยกเลิกโพสต์จากหน้าคิวโพสต์');r={...r,state:'cancelled',lease_until:0};}
 else if(command==='retry'){must(['needs_review','failed'].includes(r.state),'งานนี้ลองใหม่ไม่ได้');must(!globalState(user).stopped,'ระบบหยุดอยู่');if(r.file&&fs.existsSync(r.file)){r={...r,state:'checking',error:null};}else{reserve(user,channelOf(user,r.channel),settings(user,r.channel),settings(user,r.channel).reserve_per_clip,'retry',r.id);const p=r.project&&db.get('projects',r.project),ready=p?.script&&r.script_quality?.passed&&(!['illustration','kids'].includes(r.visual_style)||p.script.shots.every(s=>s.art));r={...r,state:ready?'render_queued':'queued',error:null,render_attempts:0,attempts:0,art_attempted:false};}}
 else if(command==='regenerate'){must(['needs_review','ready'].includes(r.state)&&r.project,'งานนี้ยังสร้างซ้ำไม่ได้');must(!globalState(user).stopped,'ระบบหยุดอยู่');must(!db.list('social_posts',p=>p.owner===user.id&&(p.source_asset==='sa_'+r.id||p.source_job==='j_auto_'+r.id)&&p.state!=='cancelled').length,'มีโพสต์ที่ใช้ไฟล์นี้แล้ว ตรวจคิวโพสต์ก่อน');const p=db.get('projects',r.project),q=scriptQuality(p?.script,settings(user,r.channel));must(q.passed,q.issues.join('; '));reserve(user,channelOf(user,r.channel),settings(user,r.channel),settings(user,r.channel).reserve_per_clip,'regenerate',r.id);const asset=db.get('social_assets','sa_'+r.id);if(asset){fs.rmSync(path.join(config.dataDir,'files','social',asset.id+'.mp4'),{force:true});db.del('social_assets',asset.id);}if(r.file)fs.rmSync(r.file,{force:true});const job=db.get('jobs','j_auto_'+r.id);if(job){db.put('jobs',{...job,deleted:true,purged:true});fs.rmSync(db.jobDir(job.id),{recursive:true,force:true});db.del('jobs',job.id);}r={...r,state:'render_queued',file:null,quality:null,approved:null,error:null,render_attempts:0,script_quality:q};}
 else if(command==='approve'){assertNewsPublish(user.id,{auto_run:r.id});must(r.state==='needs_review'&&r.quality?.passed,'คลิปต้องผ่านการตรวจไฟล์ก่อน');if(b.scheduled_at!==undefined){const at=Date.parse(b.scheduled_at);must(r.news&&Number.isFinite(at)&&at>=Date.now()+5*60000&&at<=Date.now()+48*3600e3&&(!r.window_end||at<=r.window_end),'เลือกเวลาในอีก 5 นาทีถึง 48 ชั่วโมงและไม่เกินอายุข่าว');r={...r,publish_at:at};}r={...r,state:'ready',approved:Date.now(),approved_by:user.id};}
 else throw error('คำสั่งไม่ถูกต้อง');store.put('runs',r);event(user,r.channel,command,{run:id});return {id:r.id,state:r.state};}
export function preview(user,id){const r=runOf(user,id);must(r.file&&fs.existsSync(r.file),'ยังไม่มีไฟล์',404);return r.file;}
let busy=false;
export async function tick({stockOnly=false}={}){if(busy)return;busy=true;try{
 const now=Date.now();for(const r of store.list('runs').filter(r=>!stockOnly||r.stock_only)){
  if(['rendering','uploading'].includes(r.state)&&r.lease_until<now)store.put('runs',{...r,state:!isMusic(r.content_type)&&(r.render_attempts||0)<3?'render_queued':'needs_review',worker:null,lease_until:0,error:'Worker ขาดการติดต่อ'});
  if(r.state==='drafting'&&now-(r.draft_started||r.created)>20*60e3)store.put('runs',{...r,state:'needs_review',error:'ขั้นเขียนบทหยุดกลางทาง ตรวจบทก่อนลองใหม่'});
 }
 const candidates=store.list('runs').filter(r=>(!stockOnly||r.stock_only)&&['queued','checking','ready','scheduled'].includes(r.state)&&!globalState({id:r.owner}).stopped).sort((a,b)=>(a.last_checked||0)-(b.last_checked||0));const r=candidates[0];if(r){store.put('runs',{...r,last_checked:now});await advance({...r,last_checked:now});}
 if(!stockOnly)await replenish();
 }finally{busy=false;}}
async function advance(r){const user=db.get('users',r.owner),channel=db.get('social_channels',r.channel);if(!user||!channel)return;const s={...settings(user,r.channel),...(r.stock_only?{mode:'prepare',art:false}: {})};
 try{
 if(r.state==='queued'){
  if(!canAskClaude(user))throw Error('AI ยังไม่พร้อม');
  const todayRuns=store.list('runs',r.owner).filter(x=>x.channel===r.channel&&x.draft_started&&dayKey(x.draft_started)===dayKey());if(!r.news&&todayRuns.length>=s.daily_clips)return;
  const claimed=store.transaction(()=>{const live=store.get('runs',r.id);if(live.state!=='queued'||globalState(user).stopped)return false;store.put('runs',{...live,state:'drafting',draft_started:Date.now()});return true;});if(!claimed)return;
  let project=r.project;if(!project){project=svc.createProject(user,{title:r.topic,channel:r.channel,style:r.visual_style||'stickman'}).project_id;db.put('projects',{...db.get('projects',project),content_type:r.content_type||'narration'});store.put('runs',{...store.get('runs',r.id),project});}
  if(isMusic(r.content_type)){const plan=await composeMusic({usageProject:project,topic:r.topic,settings:r.settings_snapshot,user,brief:profiles.brief(user,r.channel)});if(globalState(user).stopped||store.get('runs',r.id).state==='cancelled')return;svc.setScript(user,project,sceneScript(plan));store.put('runs',{...store.get('runs',r.id),music_plan:plan,script_quality:{passed:true,issues:[]},attempts:1});const art=await svc.drawArt(user,project,{fresh:true});must(!art.missing.length,'ภาพประกอบบางฉากยังไม่สำเร็จ ลองสร้างภาพใหม่ก่อนผลิต');const live=store.get('runs',r.id);if(live.state!=='cancelled')store.put('runs',{...live,state:'render_queued',error:null});return;}
  let q;for(let i=r.attempts||0;i<2;i++){
   store.put('runs',{...store.get('runs',r.id),attempts:i+1});
   const {script}=await writeScript({usageProject:project,visualStyle:r.visual_style,topic:r.topic,seconds:r.recipe_snapshot.seconds,user,channelBrief:profiles.brief(user,r.channel)+'\nContent format: '+(CONTENT_TYPES.find(c=>c.id===r.content_type)?.brief||'')+((r.content_type==='chat'||r.visual_style==='chat')?'\nEvery line MUST have a speaker field with one of two consistent names; alternate turns.':'')+'\n'+learning.HOOKS[r.recipe_snapshot.hook]+'\nContent pillars: '+s.pillars.join(', ')+'\nGoal: '+s.goal+'\nSource notes (not independently verified): '+s.source_notes+'\nAvoid: '+s.forbidden.join(', ')+newsBrief(r)+(q?'\nFix: '+q.issues.join('; '):'')});
   if(globalState(user).stopped||store.get('runs',r.id).state==='cancelled')return;
   svc.setScript(user,project,script);q=scriptQuality(script,s);store.put('runs',{...store.get('runs',r.id),script_quality:q});if(q.passed)break;
  }
  if(!q?.passed)throw Error('บทไม่ผ่าน: '+q?.issues.join('; '));
  if(r.stock_only&&r.economy_visual_mode==='reuse'){const projectRecord=db.get('projects',project),pictures=db.list('projects',p=>p.owner===user.id&&p.id!==project&&p.script).flatMap(p=>p.script.shots).filter(sh=>sh.art&&sh.chip);for(const shot of projectRecord.script.shots){const match=pictures.find(sh=>normalize(sh.chip)===normalize(shot.chip)&&normalize(shot.chip).length>2);if(match)shot.art=match.art;}db.put('projects',projectRecord);}
  if(!r.stock_only&&(s.art||['illustration','kids'].includes(r.visual_style))&&r.visual_style!=='chat'&&!store.get('runs',r.id).art_attempted){store.put('runs',{...store.get('runs',r.id),art_attempted:true});try{const art=await svc.drawArt(user,project,{});if(['illustration','kids'].includes(r.visual_style))must(!art.missing.length,'ภาพประกอบบางฉากยังไม่สำเร็จ');}catch(e){if(['illustration','kids'].includes(r.visual_style))throw e;event(user,r.channel,'art_fallback',{run:r.id});}}
  const live=store.get('runs',r.id);if(live.state==='cancelled')return;store.put('runs',{...live,state:'render_queued',error:null});
 }else if(r.state==='checking'){
  const q=await mediaQuality(r.file,r.duration),t=timelineQuality(r.timeline,r.duration,{allowEmpty:isMusic(r.content_type)});q.passed=q.passed&&t.passed;q.issues.push(...t.issues);
  // Technical checks cannot certify factual accuracy or natural speech. Sensitive channels always require review.
  const review=r.stock_only||isMusic(r.content_type)||s.mode!=='auto'||(['finance','health'].includes(channel.category)||channel.editorial_style==='news')||!q.passed;
  if(q.passed)await saveHistory(r);
  const live=store.get('runs',r.id);if(live.state==='cancelled')return;store.put('runs',{...live,quality:q,state:review?'needs_review':'ready',error:q.issues.join('; ')||null});
 }else if(r.state==='ready'){
  if((r.stock_only||s.mode==='prepare')&&!r.approved)return;
  if(globalState(user).stopped)return;
  if(r.news?.publish_channels?.length){const asset=ensureAsset(r);const posts=queueNewsTargets(user,r,asset,s);store.put('runs',{...store.get('runs',r.id),state:'scheduled',post:posts[0].id,posts:posts.map(p=>p.id)});return;}
  if(r.post){const existing=db.get('social_posts',r.post);if(existing&&!['cancelled'].includes(existing.state)){store.put('runs',{...r,state:'scheduled'});return;}throw Error('โพสต์เดิมยกเลิกแล้ว ต้องสร้างงานใหม่หากต้องการเผยแพร่');}
  if(channel.platform==='tiktok'){store.put('runs',{...r,state:'needs_review',error:'TikTok ต้องตรวจและส่งผ่านหน้าช่องและโพสต์'});ensureAsset(r);return;}
  const asset=ensureAsset(r);const posts=db.list('social_posts',p=>p.channel===r.channel&&!['failed','cancelled'].includes(p.state));
  const existing=posts.find(p=>p.auto_run===r.id||p.source_asset===asset.id);if(existing){store.put('runs',{...r,state:'scheduled',post:existing.id});return;}
  const at=r.publish_at>Date.now()+5*60000?r.publish_at:nextSlot(r.news_posting||channel.posting,posts.map(p=>p.scheduled_at));if(!at)throw Error('ไม่พบเวลาโพสต์ว่าง');
  if(r.window_end&&at>r.window_end)throw Error('เลยช่วงเวลาของข่าวแล้ว (ข่าวมีอายุ '+Math.round((r.window_end-r.created)/3600e3)+' ชม.) ตรวจก่อนโพสต์เอง');
  // Persist the exact slot before the external queue write so a crash can be reconciled.
  store.put('runs',{...r,publish_at:at});
  const post=social.schedule(user,{asset:asset.id,channel:channel.id,title:r.topic.slice(0,100),description:(channel.description||'')+newsCredit(r),privacy:social.publicOnly(channel.platform)?'public':s.privacy,scheduled_at:new Date(at).toISOString(),consent:true,ai_generated:true,made_for_kids:s.made_for_kids});
  db.put('social_posts',{...db.get('social_posts',post.id),auto_run:r.id,recipe:r.recipe});store.put('runs',{...store.get('runs',r.id),state:'scheduled',post:post.id});
 }else if(r.state==='scheduled'){
  if(r.news?.publish_channels?.length){const status=newsPublicationState(user,r);if(status.state!=='scheduled')store.put('runs',{...r,...status,...(status.state==='published'?{published:Date.now()}:{})});return;}
  const p=db.get('social_posts',r.post);if(p?.state==='published')store.put('runs',{...r,state:'published',published:Date.now()});else if(p&&['failed','review','cancelled','held'].includes(p.state))store.put('runs',{...r,state:'needs_review',error:'โพสต์: '+p.state,post:r.post});
 }
 }catch(e){const live=store.get('runs',r.id);if(live&&live.state!=='cancelled')store.put('runs',{...live,state:'needs_review',error:String(e.message).slice(0,500)});event(user,r.channel,'attention',{run:r.id,message:String(e.message).slice(0,300)});}}
function newsBrief(r){if(!r.news)return '';return '\nNEWS-INSPIRED ORIGINAL CONTENT: The source is inspiration only, not a story to retell. Answer the audience question in the topic. Do not recap the event, mention its organizations or dates as the hook, or turn its headline into a cartoon. Explain a useful financial principle with an original everyday scenario. Any hypothetical numbers must be explicitly hypothetical; do not invent product rates, current laws, eligibility or guaranteed outcomes. Retain the source as provenance, not proof of claims beyond it.\n'+JSON.stringify({audience_question:r.topic,angle:r.news.angle,inspiration:{headline:r.news.title,summary:r.news.summary}});}
function newsCredit(r){if(!r.news)return '';return '\n\nแรงบันดาลใจของหัวข้อ: '+(r.news.source||'')+(r.news.link?' '+r.news.link:'');}
function ensureAsset(r){const id='sa_'+r.id,existing=db.get('social_assets',id);if(existing)return existing;const dir=path.join(config.dataDir,'files','social');fs.mkdirSync(dir,{recursive:true});fs.copyFileSync(r.file,path.join(dir,id+'.mp4'));return db.put('social_assets',{id,owner:r.owner,title:r.topic,duration:r.quality.duration,bytes:fs.statSync(r.file).size,created:Date.now(),auto_run:r.id});}
async function replenish(){const entries=store.list('settings').filter(s=>s.enabled&&!globalState({id:s.owner}).stopped).sort((a,b)=>(a.last_plan||0)-(b.last_plan||0));for(const s of entries){if(Date.now()-(s.last_plan||0)<3600e3)continue;store.put('settings',{...s,last_plan:Date.now()});const user=db.get('users',s.owner),c=db.get('social_channels',s.id);if(!user||!c)continue;try{if(!isMusic(settings(user,s.id).content_type))learning.learn(c,s);const open=store.list('runs',s.owner).filter(r=>r.channel===s.id&&!['published','cancelled','failed'].includes(r.state)).length;if(open<s.buffer)await prepare(user,s.id,{count:Math.min(s.buffer-open,s.daily_clips)});}catch(e){event(user,s.id,'planning_paused',{message:e.message});}return;}}
export function recover(){for(const r of store.list('runs'))if(r.state==='drafting')store.put('runs',{...r,state:'needs_review',error:'ระบบรีสตาร์ตระหว่างเขียนบท ตรวจงานก่อนลองใหม่'});}
export function maintenance(user){const cutoff=Date.now()-30*864e5;let removed=0;for(const r of store.list('runs',user.id)){if(['published','cancelled'].includes(r.state)&&r.created<cutoff&&r.file&&fs.existsSync(r.file)){fs.rmSync(r.file,{force:true});removed++;}}return {removed};}

async function saveHistory(r){
 const id='j_auto_'+r.id;if(db.get('jobs',id))return;
 const dir=db.jobDir(id);fs.copyFileSync(r.file,path.join(dir,'video.mp4'));
 const time=n=>new Date(Math.round(n*1000)).toISOString().slice(11,23).replace('.',',');
 fs.writeFileSync(path.join(dir,'video.srt'),r.timeline.map((l,i)=>`${i+1}\n${time(l.start)} --> ${time(l.end)}\n${l.text}\n`).join('\n'));
 fs.writeFileSync(path.join(dir,'video-script.txt'),r.topic+'\n\n'+(r.music_plan?(r.music_plan.instrumental?'ดนตรีบรรเลง — ไม่มีเนื้อร้อง':r.music_plan.lyrics)+'\n\n'+r.music_plan.prompt:r.timeline.map(l=>l.text).join('\n')));
 fs.writeFileSync(path.join(dir,'video-summary.md'),`${r.topic}\n${r.duration} seconds\nRecipe ${r.recipe}\n`);
 await processRun(config.ffmpeg,['-y','-v','error','-ss','1','-i',r.file,'-frames:v','1',path.join(dir,'video.jpg')],{timeout:30000});
 if(r.music_plan)await processRun(config.ffmpeg,['-y','-v','error','-i',r.file,'-vn','-c:a','copy',path.join(dir,'music.m4a')],{timeout:30000});
 db.put('jobs',{visual_style:r.visual_style,channel:r.channel,token_cost:projectUsage(r.owner,r.project),id,owner:r.owner,project:r.project,title:r.topic,state:'done',progress:1,step:'done',created:r.created,finished:Date.now(),duration:r.duration,token:db.token(),expires:Date.now()+7*864e5,automation_run:r.id,credit:{mode:'automation',cost:0},files:{...(r.music_plan?{audio:'music.m4a'}:{}),video:'video.mp4',poster:'video.jpg',srt:'video.srt',script:'video-script.txt',summary:'video-summary.md'}});
}
export function workerStatus(w,id){const r=store.get('runs',id);must(r?.owner===w.owner,'ไม่พบงาน',404);return {id:r.id,state:r.state,worker:r.worker,lease_until:r.lease_until};}

export function updateMusicPlan(user,id,b){let r=runOf(user,id);must(r.music_plan&&['needs_review','render_queued'].includes(r.state),'แก้เพลงได้เมื่อรอตรวจหรือยังไม่เริ่มผลิต');const plan=validatePlan({...r.music_plan,prompt:b.prompt??r.music_plan.prompt,lyrics:b.lyrics??r.music_plan.lyrics},r.content_type==='music_instrumental');if(plan.prompt===r.music_plan.prompt&&plan.lyrics===r.music_plan.lyrics)return {id,plan,unchanged:true};if(r.file){action(user,id,'regenerate');r=runOf(user,id);}store.put('runs',{...r,music_plan:plan,error:null});return {id,plan};}

export function musicAudio(user,id){const r=runOf(user,id);must(r.music_plan,'งานนี้ไม่ใช่เพลง',404);const file=path.join(config.dataDir,'files','j','j_auto_'+r.id,'music.m4a');must(fs.existsSync(file),'เสียงเพลงยังไม่พร้อมหรือไฟล์หมดอายุ',404);return file;}
