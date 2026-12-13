import {assertNewsPublish} from '../news/provenance.js';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { config } from '../config.js';
import * as db from '../store.js';
import { run } from '../render/proc.js';
import * as providers from './providers.js';
import { nextSlot } from './matching.js';
import { helper } from '../helper.js';

let publicationAllowed=()=>true;
export function setPublicationGuard(fn){publicationAllowed=fn;}
export async function credentialsFor(channel){return credentials(channel);}
const kinds=['social_groups','social_channels','social_posts','social_assets'];
kinds.forEach(k=>fs.mkdirSync(path.join(config.dataDir,k),{recursive:true}));
const files=path.join(config.dataDir,'files','social'); fs.mkdirSync(files,{recursive:true});
const keyFile=path.join(config.dataDir,'social.key');
let key;
function encryptionKey(){
  if(!key){try{fs.writeFileSync(keyFile,crypto.randomBytes(32),{flag:'wx',mode:0o600});}catch(e){if(e.code!=='EEXIST')throw e;}key=fs.readFileSync(keyFile);if(key.length!==32)throw new Error('Invalid social encryption key');}return key;
}
function seal(value){const iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',encryptionKey(),iv);const data=Buffer.concat([c.update(JSON.stringify(value)),c.final()]);return [iv,c.getAuthTag(),data].map(b=>b.toString('base64')).join('.');}
function unseal(value){const [iv,tag,data]=value.split('.').map(s=>Buffer.from(s,'base64'));const d=crypto.createDecipheriv('aes-256-gcm',encryptionKey(),iv);d.setAuthTag(tag);return JSON.parse(Buffer.concat([d.update(data),d.final()]));}
const fail=(status,message)=>Object.assign(new Error(message),{status});
const must=(ok,status,message)=>{if(!ok)throw fail(status,message);};
function own(kind,user,id){const r=db.get(kind,id);must(r&&r.owner===user.id,404,'ไม่พบข้อมูล');return r;}
const channelView=({credentials,...c})=>{
 // Only non-secret connection fields may be returned to the owning member.
 let saved={};if(credentials){try{const v=unseal(credentials);saved={
  page_id:c.platform==='facebook'?String(v.page_id||c.external_id||''):'',
  ig_user_id:c.platform==='instagram'?String(c.external_id||v.ig_user_id||''):'',
  api:c.platform==='instagram'?providers.igApi(v):null,
  client_id:['youtube','tiktok'].includes(c.platform)?String(v.client_id||''):'',
  expires_at:Number.isFinite(v.expires_at)?v.expires_at:null
 };}catch{/* Preserve the channel list if a stored credential cannot be read. */}}
 return {...c,connected:!!credentials,connection:saved};
};
const postView=({file,...p})=>p;
/** Signed, short-lived public link to a post's video: Instagram downloads it itself (video_url) instead of us pushing to rupload. */
const mediaSig=(id,exp)=>crypto.createHmac('sha256',encryptionKey()).update(`social-media:${id}:${exp}`).digest('base64url');
export function mediaLink(p,ttl=6*3600000){const exp=Date.now()+ttl;return `${config.publicUrl}/sm/${encodeURIComponent(p.id)}/${exp}/${mediaSig(p.id,exp)}.mp4`;}
export function mediaFile(id,exp,sig){
  if(!/^[\w-]{4,40}$/.test(id)||!/^\d{10,16}$/.test(exp)||+exp<Date.now())return null;
  const want=Buffer.from(mediaSig(id,exp)),got=Buffer.from(String(sig));if(want.length!==got.length||!crypto.timingSafeEqual(want,got))return null;
  const p=db.get('social_posts',id);return p&&['uploading','processing'].includes(p.state)&&p.file&&fs.existsSync(p.file)?p.file:null;
}
const assetPath=id=>path.join(files,`${id}.mp4`);
/** Facebook Page videos and Instagram Reels have no audience option: always public. */
export const publicOnly=p=>p==='facebook'||p==='instagram';
export function dashboard(user){return {groups:db.list('social_groups',g=>g.owner===user.id),channels:db.list('social_channels',c=>c.owner===user.id).map(channelView),posts:db.list('social_posts',p=>p.owner===user.id).sort((a,b)=>b.created-a.created).map(postView),assets:db.list('social_assets',a=>a.owner===user.id),render_enabled:config.renderEnabled};}
const INHERIT_SKIP=new Set(['id','owner','platform','name','credentials','external_id','connected_at','created','creator','automation','mock','library']);
export function createChannels(user,body){
  const name=String(body.name||'').trim(),niche=String(body.niche||'').trim();
  must(name&&name.length<=100,400,'ระบุชื่อช่องไม่เกิน 100 ตัวอักษร');
  const platforms=body.platform==='all'?['youtube','tiktok','facebook']:[body.platform];
  must(platforms.every(p=>['youtube','tiktok','facebook','instagram'].includes(p)),400,'แพลตฟอร์มไม่ถูกต้อง');
  must(db.list('social_channels',c=>c.owner===user.id).length+platforms.length<=1500,400,'รองรับไม่เกิน 1,500 บัญชี');
  const names=Object.fromEntries(platforms.map(p=>[p,String(body.platform_names?.[p]||body[p+'_name']||name).trim()]));
  must(Object.values(names).every(n=>n&&n.length<=100),400,'ชื่อบัญชีไม่เกิน 100 ตัวอักษร');
  const group=body.group_id?own('social_groups',user,body.group_id):{id:db.id('sg'),owner:user.id,name:String(body.group_name||name).slice(0,100),created:Date.now()};
  must(!db.list('social_channels',c=>c.owner===user.id&&c.group_id===group.id&&platforms.includes(c.platform)).length,409,'ช่องหลักนี้มีบัญชีแพลตฟอร์มนี้แล้ว');
  if(!body.group_id)db.put('social_groups',group);
  // A platform added to an existing channel inherits that channel's profile (category, style, posting times…) so it shows up in the same place.
  // Never inherited: identity, tokens, and automation (posting automatically must be switched on per account).
  const sib=body.group_id?db.list('social_channels',c=>c.owner===user.id&&c.group_id===group.id).sort((a,b)=>a.created-b.created)[0]:null;
  const inherit=sib?Object.fromEntries(Object.entries(sib).filter(([k])=>!INHERIT_SKIP.has(k))):{};
  return platforms.map(platform=>channelView(db.put('social_channels',{...inherit,id:db.id('sc'),owner:user.id,group_id:group.id,name:names[platform],niche:(niche||inherit.niche||'').slice(0,500),description:String(body.description||inherit.description||'').slice(0,2000),platform,created:Date.now()})));
}
export async function connect(user,id,body){
  let c=own('social_channels',user,id);
  const access_token=String(body.access_token||'').trim();must(access_token&&access_token.length<12000,400,'ระบุ access token');
  const credentials={access_token};
  for(const k of ['refresh_token','client_id','client_secret','page_id',...(c.platform==='instagram'?['ig_user_id']:[])]) if(body[k]) credentials[k]=String(body[k]).trim().slice(0,12000);
  if(body.api&&c.platform==='instagram'){must(['facebook','instagram'].includes(body.api),400,'วิธีเชื่อมไม่ถูกต้อง');credentials.api=body.api;}
  if(body.expires_at){credentials.expires_at=Date.parse(body.expires_at);must(Number.isFinite(credentials.expires_at)&&credentials.expires_at>Date.now(),400,'วันหมดอายุไม่ถูกต้อง');}
  // Instagram Login tokens from "Generate token" last 60 days; without a date, assume a fresh one so it gets extended in time.
  if(c.platform==='instagram'&&!credentials.expires_at&&providers.igApi(credentials)==='instagram')credentials.expires_at=Date.now()+59*864e5;
  const info=await providers.identity(c.platform,credentials);
  c=own('social_channels',user,id);
  must(c.external_id===info.external_id||!db.list('social_posts',p=>p.channel===id&&['queued','uploading','processing'].includes(p.state)).length,409,'หยุดหรือรอคิวโพสต์ของช่องนี้ให้เสร็จก่อนเปลี่ยนการเชื่อมต่อ');
  Object.assign(c,{...info,credentials:seal(credentials),connected_at:Date.now()});delete c.token;db.put('social_channels',c);
  try{await tokenStatus(user,id);}catch{}
  return channelView(db.get('social_channels',id));
}
export function disconnect(user,id){const c=own('social_channels',user,id);must(!db.list('social_posts',p=>p.channel===id&&['uploading','processing'].includes(p.state)).length,409,'มีงานกำลังส่ง รอให้เสร็จก่อน');delete c.credentials;delete c.token;db.put('social_channels',c);for(const p of db.list('social_posts',p=>p.channel===id&&p.state==='queued'))db.put('social_posts',{...p,state:'cancelled'});return channelView(c);}
async function credentials(c){must(c.credentials,409,'ช่องยังไม่เชื่อมต่อ');const box=c.credentials,old=unseal(box),fresh=await providers.refresh(c.platform,old);if(fresh!==old){const latest=db.get('social_channels',c.id);must(latest?.credentials===box,409,'การเชื่อมต่อเปลี่ยนระหว่างต่ออายุ กรุณาลองใหม่');c.credentials=seal(fresh);db.put('social_channels',{...latest,credentials:c.credentials});}return fresh;}
export async function creator(user,id){const c=own('social_channels',user,id);const info=await providers.identity(c.platform,await credentials(c));must(info.external_id===c.external_id,409,'บัญชี token ไม่ตรงกับช่อง');if(info.creator){const latest=own('social_channels',user,id);db.put('social_channels',{...latest,creator:info.creator});}return info;}
export async function upload(user,req){
  must(db.list('social_assets',a=>a.owner===user.id).length<40,409,'เก็บไฟล์ได้ไม่เกิน 40 ไฟล์ ลบไฟล์ที่ไม่ใช้ก่อน');
  const id=db.id('sa'),file=assetPath(id),tmp=file+'.part';let bytes=0;
  const MAX=200*1024*1024;
  must(Number(req.headers['content-length']||0)<=MAX,413,'ไฟล์ใหญ่เกิน 200 MB');
  try {
    await pipeline(req,new Transform({transform(chunk,enc,cb){bytes+=chunk.length;cb(bytes>MAX?fail(413,'ไฟล์ใหญ่เกิน 200 MB'):null,chunk);}}),fs.createWriteStream(tmp,{flags:'wx',mode:0o600}));
    const metadata=JSON.parse(await run(config.ffprobe,['-v','error','-protocol_whitelist','file,pipe','-show_entries','format=duration,format_name:stream=codec_type,codec_name','-of','json',tmp]));
    const duration=Number(metadata.format?.duration);
    must(duration>0&&duration<=600&&metadata.format?.format_name?.includes('mp4')&&metadata.streams?.some(s=>s.codec_type==='video'&&s.codec_name==='h264'),400,'ต้องเป็น MP4 วิดีโอ H.264 ความยาวไม่เกิน 10 นาที');
    fs.renameSync(tmp,file);
    return db.put('social_assets',{id,owner:user.id,title:String(req.query.name||'วิดีโออัปโหลด').slice(0,150),duration,bytes,created:Date.now()});
  }catch(e){fs.rmSync(tmp,{force:true});fs.rmSync(file,{force:true});throw e;}
}
export function removeAsset(user,id){own('social_assets',user,id);fs.rmSync(assetPath(id),{force:true});db.del('social_assets',id);return {ok:true};}
export function media(user,id){own('social_assets',user,id);return assetPath(id);}
export function schedule(user,b,{localManual=false}={}){
  assertNewsPublish(user.id,b);
  must(publicationAllowed(user.id),409,'เจ้าของหยุดระบบโพสต์อยู่');const c=own('social_channels',user,b.channel);must(c.credentials,409,'เชื่อมช่องก่อนตั้งเวลา');
  must(b.consent===true,400,'ยืนยันสิทธิ์และการโพสต์ก่อนตั้งเวลา');
  const title=String(b.title||'').trim(),description=String(b.description||'');
  must(title&&title.length<=100&&description.length<=5000,400,'ชื่อคลิปต้องมี 1–100 ตัวอักษร คำบรรยายไม่เกิน 5000');
  const at=Date.parse(b.scheduled_at);const campaign=b.campaign&&db.get('social_campaigns',b.campaign);const approvedCampaign=campaign?.owner===user.id&&campaign?.post_at===at&&campaign?.channels.includes(c.id);must(Number.isFinite(at)&&(at>=Date.now()-60000||approvedCampaign)&&at<Date.now()+366*864e5,400,'วันเวลาต้องอยู่ภายในหนึ่งปีข้างหน้า');
  const privacy=b.privacy;
  must(c.platform==='youtube'?['public','private','unlisted'].includes(privacy):publicOnly(c.platform)?privacy==='public':c.creator?.privacy_level_options?.includes(privacy),400,'เลือกผู้ชมที่แพลตฟอร์มรองรับ');
  if(c.platform==='instagram'){const cap=providers.igCaption({title,description});must(cap.length<=2200,400,'แคปชัน Instagram (ชื่อ + คำบรรยาย) ยาวเกิน 2200 ตัวอักษร');must((cap.match(/#[^\s#]+/g)||[]).length<=30,400,'Instagram ใส่แฮชแท็กได้ไม่เกิน 30 อัน');}
  if(c.platform==='tiktok'){must(title.length+description.length+1<=2200,400,'คำบรรยาย TikTok ยาวเกิน 2200 ตัวอักษร');must(!(b.branded&&privacy==='SELF_ONLY'),400,'เนื้อหาโฆษณาต้องไม่เป็น Only me');}
  let source,duration;
  if(b.asset){const a=own('social_assets',user,b.asset);source=assetPath(a.id);duration=a.duration;}
  else {const j=own('jobs',user,b.job);must(j.state==='done'&&!j.deleted&&!j.purged,409,'วิดีโอยังไม่พร้อม');source=path.join(db.jobDir(j.id),'video.mp4');duration=j.duration;}
  must(fs.existsSync(source),409,'ไฟล์วิดีโอหมดอายุแล้ว');
  if(c.platform==='tiktok')must(duration<=c.creator.max_video_post_duration_sec,400,'วิดีโอยาวเกินบัญชี TikTok อนุญาต');
  if(c.platform==='instagram')must(duration>=3&&duration<=900,400,'Instagram Reels ต้องยาว 3 วินาทีถึง 15 นาที');
  const active=db.list('social_posts',p=>p.owner===user.id&&['queued','uploading','processing','review'].includes(p.state));must(active.length<100,409,'คิวเต็ม (100 งาน)');
  const fingerprint=crypto.createHash('sha256').update(JSON.stringify([c.id,b.asset||b.job,at,title,description,privacy])).digest('hex');
  const previous=db.list('social_posts',p=>p.owner===user.id&&p.fingerprint===fingerprint&&!['cancelled','failed'].includes(p.state))[0];if(previous)return postView(previous);
  const id=db.id('sp'),file=assetPath(id);
  // Independent snapshot: source video expiry/deletion must not break scheduled posts.
  fs.copyFileSync(source,file,fs.constants.COPYFILE_EXCL);
  const p={id,local_manual:localManual,source_job:b.job||null,source_asset:b.asset||null,owner:user.id,channel:c.id,platform:c.platform,external_id:c.external_id,title,description,privacy,duration,scheduled_at:at,created:Date.now(),state:'queued',file,fingerprint,
    made_for_kids:b.made_for_kids===true,ai_generated:b.ai_generated===true,allow_comment:b.allow_comment===true,allow_duet:b.allow_duet===true,allow_stitch:b.allow_stitch===true,branded:b.branded===true,own_brand:b.own_brand===true,consent_at:Date.now()};
  try{return postView(db.put('social_posts',p));}catch(e){fs.rmSync(file,{force:true});throw e;}
}
export function cancel(user,id){const p=own('social_posts',user,id);must(['planned','queued','held','failed','review'].includes(p.state),409,'งานเริ่มส่งแล้ว ยกเลิกผ่านแพลตฟอร์มปลายทาง');p.state='cancelled';db.put('social_posts',p);if(p.file)fs.rmSync(p.file,{force:true});return postView(p);}
export function retry(user,id,confirmed,{localManual=false}={}){must(publicationAllowed(user.id),409,'เจ้าของหยุดระบบโพสต์อยู่');const p=own('social_posts',user,id);assertNewsPublish(user.id,p);must(['failed','review','held'].includes(p.state),409,'งานนี้ส่งใหม่ไม่ได้');must(confirmed===true,400,'ตรวจปลายทางก่อนว่าไม่มีโพสต์เดิม');must(fs.existsSync(p.file),409,'ไฟล์ถูกลบแล้ว');const c=own('social_channels',user,p.channel);must(c.credentials&&c.external_id===p.external_id,409,'ช่องไม่พร้อมหรือเปลี่ยนบัญชีแล้ว');Object.assign(p,{local_manual:localManual||p.local_manual===true,state:'queued',scheduled_at:Date.now(),remote_id:null,error:null,url:null});db.put('social_posts',p);return postView(p);}
let busy=false,timer;
export async function tick({localManualOnly=false}={}){
  if(busy)return;busy=true;
  try{
    const all=db.list('social_posts',p=>!localManualOnly||p.local_manual===true);
    const p=all.filter(p=>p.state==='queued'&&publicationAllowed(p.owner)&&p.scheduled_at<=Date.now()||p.state==='processing'&&Date.now()-(p.checked_at||0)>60000).sort((a,b)=>(a.checked_at||a.scheduled_at)-(b.checked_at||b.scheduled_at))[0];
    if(!p)return;
    if(p.state==='queued'){try{assertNewsPublish(p.owner,p);}catch(e){db.put('social_posts',{...p,state:'held',error:e.message});return;}}
    if(p.state==='queued'&&p.scheduled_at<Date.now()-30*60000){const c=db.get('social_channels',p.channel);const at=nextSlot(c?.posting,all.filter(x=>x.channel===p.channel&&x.id!==p.id&&!['failed','cancelled'].includes(x.state)).map(x=>x.scheduled_at));db.put('social_posts',{...p,state:at?'queued':'held',scheduled_at:at||p.scheduled_at,rescheduled_from:p.scheduled_at,error:'เลื่อนเวลาที่พลาดไปยังช่วงว่างถัดไป'});return;}
    const save=patch=>db.put('social_posts',Object.assign(p,patch,patch.state==='published'?{published_at:p.published_at||Date.now()}:{}));
    try{
      const c=db.get('social_channels',p.channel);must(c&&c.credentials&&c.external_id===p.external_id,409,'ช่องถูกตัดการเชื่อมต่อหรือเปลี่ยนบัญชี');
      const cred=await credentials(c);
      if(p.state==='processing'){
        const result=await providers.check(c,cred,p);save({...result,checked_at:Date.now(),error:result.error||null});
        if(p.state==='published')fs.rmSync(p.file,{force:true});
      }else{
        if(!publicationAllowed(p.owner)||db.get('social_posts',p.id)?.state!=='queued')return;
        must(fs.existsSync(p.file),409,'ไม่พบไฟล์วิดีโอ');
        let mediaUrl=c.platform==='instagram'&&config.publicUrl?mediaLink(p):null;
        if(c.platform==='instagram'&&p.local_manual===true&&config.helperUrl){
          const relay=await (await helper('/social-media',{post_id:p.id},{timeout:660000})).json();
          must(typeof relay.url==='string'&&relay.url.startsWith('https://')&&relay.expires_at>Date.now()+60000,502,'ลิงก์ไฟล์จาก Droplet ไม่พร้อม');
          mediaUrl=relay.url;
          // Relay upload can take time. Honor cancellation/stop before contacting Meta.
          if(!publicationAllowed(p.owner)||db.get('social_posts',p.id)?.state!=='queued')return;
          save({media_relay_expires_at:relay.expires_at});
        }
        save({state:'uploading',started:Date.now(),error:null});
        const result=await providers.publish(c,cred,p,p.file,remote_id=>save({remote_id}),mediaUrl);
        save({...result,checked_at:Date.now()});
      }
    }catch(e){
      save({state:p.state==='uploading'?'review':p.state==='processing'?'processing':'failed',error:String(e.message).slice(0,300),checked_at:Date.now()});
    }
  }finally{busy=false;}
}
/** Check a connected channel's token with the platform and remember the answer (no secret is stored outside the sealed box). */
export async function tokenStatus(user,id){
 const c=user?own('social_channels',user,id):db.get('social_channels',id);must(c?.credentials,409,'ช่องยังไม่เชื่อมต่อ');
 let st;try{st=await providers.tokenInfo(c.platform,unseal(c.credentials));}
 catch(e){st={valid:!['190','102'].includes(e.platformCode)&&!/หมดอายุ/.test(e.message),expires_at:null,source:'error',error:String(e.message).slice(0,200)};}
 const latest=db.get('social_channels',id);if(latest?.credentials===c.credentials)db.put('social_channels',{...latest,token:{...st,checked_at:Date.now()}});
 return {...st,checked_at:Date.now()};
}
// once a day, re-check every connected channel's token so the page can warn before it runs out
async function checkTokens(){for(const c of db.list('social_channels',c=>c.credentials&&Date.now()-(c.token?.checked_at||0)>20*3600e3)){try{await tokenStatus(null,c.id);}catch{}}}
export function start({localManualOnly=false}={}){
  if(!globalThis.__kangTokenTimer){globalThis.__kangTokenTimer=setInterval(()=>checkTokens().catch(()=>{}),3*3600e3);globalThis.__kangTokenTimer.unref();setTimeout(()=>checkTokens().catch(()=>{}),60e3).unref();}
  // Never blindly resend an upload interrupted by a restart.
  for(const p of db.list('social_posts',p=>p.state==='uploading'&&(!localManualOnly||p.local_manual===true)))db.put('social_posts',{...p,state:'review',error:'เซิร์ฟเวอร์หยุดระหว่างส่ง ตรวจปลายทางก่อนส่งซ้ำ'});
  if(!timer){timer=setInterval(()=>tick({localManualOnly}).catch(()=>console.error('Social scheduler could not persist status')),15000);timer.unref();}
}
