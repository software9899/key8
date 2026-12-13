// Import completed local renders and attach legacy finance clips without deleting history.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import * as db from '../store.js';
import {config} from '../config.js';
import {createChannels} from './index.js';
import {nextSlot} from './matching.js';
const names={finance:'เงินฉลาดวันละนิด',stickman:'เรื่องเล่าไม้ขีด',kids:'นิทานเพื่อนตัวน้อย',chat:'บับเบิลคุยกัน',illustration:'มุมเล็กของวัน',english:'อังกฤษวันละนิด',music:'มุมสงบ'};
const profile={timezone:'Asia/Bangkok',slots:['09:00','14:00','19:00'],daily_limit:3,gap_minutes:120,weekend:{slots:['08:00','11:00','14:00','17:00','20:00'],daily_limit:5}};
function channelsFor(user,kind){
 let channels=db.list('social_channels',c=>c.owner===user.id&&(c.category===kind||c.name===names[kind]));
 if(!channels.length)channels=createChannels(user,{name:names[kind],platform:'all',niche:kind});
 channels.sort((a,b)=>['youtube','tiktok','facebook','instagram'].indexOf(a.platform)-['youtube','tiktok','facebook','instagram'].indexOf(b.platform)||a.id.localeCompare(b.id));
 return channels.map(c=>{const full=db.get('social_channels',c.id);return db.put('social_channels',{...full,category:kind,visual_style:kind==='finance'?'stickman':kind,posting:full.posting||profile,...(kind==='music'?{content_type:'music_instrumental'}:{})});});
}
export function isFinance(record){const title=(record.script?.title||record.title||'').replaceAll('ผัดวันประกันพรุ่ง','');return record.content_category==='finance'||/การเงิน|ออมเงิน|ลงทุน|หุ้น|ดอกเบี้ย|กองทุน|ภาษี|งบประมาณ|เงินเดือน|ประกัน|ปลดหนี้|หนี้สิน|เด็กจบใหม่|จ่ายตัวเองก่อน|เช่าคอนโด|ผ่อนคอนโด|เครดิตบูโร|เงินฝาก|เงินสำรอง|ผ่อน 0%|กาแฟวันละแก้ว 1 ปี|จ่ายบัตรเครดิต|เริ่มออมตอน/.test(title);}
function attach(user,j,channels){const existing=db.get('social_channels',j.channel);if(existing&&existing.owner===user.id&&!channels.some(c=>c.id===existing.id))return false;db.put('jobs',{...j,channel:channels[0].id});const project=db.get('projects',j.project);if(project?.owner===user.id)db.put('projects',{...project,channel:channels[0].id});return true;}
function plan(user,j,channels,reset,postCache){let count=0;for(const c of channels){const posts=(postCache||db.list('social_posts',p=>p.owner===user.id)).filter(p=>p.channel===c.id);const existing=posts.find(p=>(j.id?p.source_job===j.id||p.source_project===j.project:p.source_project===j.project)&&!['cancelled','failed'].includes(p.state));if(existing&&!(reset&&existing.state==='planned'))continue;
 const at=nextSlot(c.posting,posts.filter(p=>p.id!==existing?.id&&!['cancelled','failed'].includes(p.state)).map(p=>p.scheduled_at));if(!at)continue;
 const available=j.state==='done'&&!j.purged&&fs.existsSync(path.join(db.jobDir(j.id),'video.mp4'));
 const saved=db.put('social_posts',{id:existing?.id||db.id('sp'),owner:user.id,channel:c.id,platform:c.platform,source_job:j.id||null,source_project:j.project,title:j.title,created:existing?.created||Date.now(),scheduled_at:at,state:'planned',library_plan:true,reason:!available?'ต้องเรนเดอร์ไฟล์วิดีโอใหม่':!c.credentials?'รอเชื่อมต่อบัญชี':'รอตรวจคลิปและเลือกผู้ชมก่อนเปิดโพสต์อัตโนมัติ'});if(postCache){const index=postCache.findIndex(p=>p.id===saved.id);if(index<0)postCache.push(saved);else postCache[index]=saved;}count++;}return count;}
export function importFinance(user,{reset=true}={}){const jobs=db.list('jobs',j=>j.owner===user.id&&!j.deleted&&(isFinance(j)||isFinance(db.get('projects',j.project)||{})));const projects=db.list('projects',p=>p.owner===user.id&&isFinance(p));if(!jobs.length&&!projects.length)return {attached:0,projects:0,planned:0,message:'ยังไม่พบคลิปหรือโปรเจกต์การเงินในบัญชีนี้'};
 const channels=channelsFor(user,'finance'),postCache=db.list('social_posts',p=>p.owner===user.id);let attached=0,planned=0;for(const j of jobs){if(attach(user,j,channels)){attached++;planned+=plan(user,j,channels,reset,postCache);}}
 for(const p of projects)if(!p.channel||channels.some(c=>c.id===p.channel)){db.put('projects',{...p,channel:channels[0].id,content_category:'finance',target_audience:'new_graduates'});if(!jobs.some(j=>j.project===p.id))planned+=plan(user,{project:p.id,title:p.script?.title||p.title,state:'draft'},channels,reset,postCache);}return {attached,projects:projects.length,planned,channel:channels[0].id};}
export function importProduction(user,{force=false}={}){const dir=path.join(config.root,'web','production');const file=path.join(dir,'catalog.json');if(!fs.existsSync(file))return {imported:0,planned:0};const raw=fs.readFileSync(file),fingerprint=crypto.createHash('sha256').update(raw).digest('hex'),markerId='production_'+crypto.createHash('sha256').update(user.id).digest('hex');if(!force&&db.get('library_imports',markerId)?.fingerprint===fingerprint)return {imported:0,planned:0,unchanged:true};const catalog=JSON.parse(raw);let imported=0,planned=0;const groups=new Map(),postCache=db.list('social_posts',p=>p.owner===user.id);
 for(const item of catalog){if(!names[item.type]||!/^[a-z]+-\d+$/.test(item.id))continue;const folder=path.join(dir,item.id);if(!fs.existsSync(path.join(folder,'video.mp4')))continue;
 const key=crypto.createHash('sha256').update(user.id+':'+item.id).digest('hex').slice(0,24),jid='j_stock_'+key,pid='p_stock_'+key;
 if(!groups.has(item.type))groups.set(item.type,channelsFor(user,item.type));const channels=groups.get(item.type);let j=db.get('jobs',jid);
 if(!j){const target=db.jobDir(jid);for(const name of ['video.mp4','poster.jpg','captions.srt','script.txt'])fs.copyFileSync(path.join(folder,name),path.join(target,name==='poster.jpg'?'video.jpg':name==='captions.srt'?'video.srt':name==='script.txt'?'video-script.txt':name));
 const created=Date.now();db.put('projects',{id:pid,owner:user.id,title:item.title,style:item.type,channel:channels[0].id,created,updated:created,language:item.type==='english'?'en':'th',script:{title:item.title,shots:[]},imported_render:true});
 j=db.put('jobs',{id:jid,project:pid,owner:user.id,title:item.title,visual_style:item.type,channel:channels[0].id,state:'done',progress:100,created,finished:created,expires:created+3650*864e5,token:db.token(),duration:item.duration_s,files:{video:'video.mp4',poster:'video.jpg',subtitles:'video.srt',script:'video-script.txt'},production_source:item.id,local_cost:item.cost,token_cost:{scope:"local_production",total_tokens:0,thb:0,entries:[]}});imported++;}
 planned+=plan(user,j,channels,false,postCache);
 }fs.mkdirSync(path.join(config.dataDir,'library_imports'),{recursive:true});db.put('library_imports',{id:markerId,owner:user.id,fingerprint,completed:Date.now()});return {imported,planned};}

export function ensureFinance(user){const channels=channelsFor(user,'finance');return {...importFinance(user,{reset:false}),channel:channels[0].id};}
