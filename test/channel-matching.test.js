import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { classify,rankChannels,nextSlot,postingProfile } from '../src/social/matching.js';
process.env.DATA_DIR=fs.mkdtempSync(path.join(os.tmpdir(),'kang-match-'));
const profiles=await import('../src/social/profiles.js');
const social=await import('../src/social/index.js');
const suggestions=await import('../src/social/suggestions.js');
const db=await import('../src/store.js');
const user={id:'match-owner'},other={id:'other'};db.put('users',user);
let channels;
test('catalog exposes every genre and editorial style; seeding is idempotent',()=>{
 const catalog=profiles.catalog();assert.equal(catalog.templates.length,14);assert.equal(catalog.styles.length,8);
 const b={templates:catalog.templates.map(t=>t.id),platforms:['youtube','tiktok','facebook']};
 assert.equal(profiles.instantiate(user,b).created,42);assert.equal(profiles.instantiate(user,b).created,0);
 channels=social.dashboard(user).channels;assert.equal(channels.filter(c=>c.category==='horror').length,3);assert.ok(channels.every(c=>c.editorial_style&&c.keywords.length));assert.ok(channels.every(c=>!c.connected));
});
test('horror, finance and car videos match relevant channels; unknown topics stay unmatched',()=>{
 for(const [title,category] of [['หนังผีในบ้านร้าง','horror'],['การเงิน ออมเงินและลงทุนกองทุน','finance'],['แต่งรถ เปลี่ยนล้อแม็กและช่วงล่าง','automotive']]){
  const ranking=rankChannels({title},channels);assert.equal(channels.find(c=>c.id===ranking[0].channel_id).category,category);assert.ok(ranking[0].score>=70);assert.ok(ranking[0].reason.includes('หมวดตรงกัน'));
 }
 assert.ok(rankChannels({title:'abcdefghijklmnop'},channels).every(m=>m.score===0));
 assert.equal(classify('หนังผีในบ้านร้าง')[0].id,'horror');
});
test('Bangkok slots respect daily cap and gap, rollover and DST gaps',()=>{
 const cfg={timezone:'Asia/Bangkok',slots:['12:00','19:00'],daily_limit:2,gap_minutes:120};
 const now=Date.parse('2026-11-10T04:00:00Z');assert.equal(nextSlot(cfg,[],now),Date.parse('2026-11-10T05:00:00Z'));
 assert.equal(nextSlot(cfg,[Date.parse('2026-11-10T05:00:00Z')],now),Date.parse('2026-11-10T12:00:00Z'));
 assert.equal(nextSlot({...cfg,daily_limit:1},[Date.parse('2026-11-10T05:00:00Z')],now),Date.parse('2026-11-11T05:00:00Z'));
 assert.equal(nextSlot({timezone:'America/New_York',slots:['02:30'],daily_limit:1,gap_minutes:15},[],Date.parse('2026-03-08T05:00:00Z')),Date.parse('2026-03-09T06:30:00Z'));
 assert.throws(()=>postingProfile({slots:['25:90']}));assert.throws(()=>postingProfile({timezone:'not/a/zone'}));
});
let channel,job;
test('draft matching is visible but cannot publish; manual category is owner-only',()=>{
 channel=channels.find(c=>c.category==='horror'&&c.platform==='youtube');
 job=db.put('jobs',{id:'j_horror',owner:user.id,title:'หนังผีในบ้านร้าง',state:'done',created:Date.now(),finished:Date.now(),duration:10});fs.writeFileSync(path.join(db.jobDir(job.id),'video.mp4'),'media');
 const result=suggestions.list(user).items[0];assert.ok(result.matches[0].score>=70);assert.equal(result.matches[0].can_schedule,false);
 assert.equal(suggestions.list(other).items.length,0);assert.throws(()=>suggestions.setCategory(other,job.id,'finance'),/ไม่พบ/);
 assert.equal(suggestions.setCategory(user,job.id,'automotive').category,'automotive');suggestions.setCategory(user,job.id,null);
 assert.throws(()=>profiles.update(other,channel.id,{name:'stolen'}),/ไม่พบ/);
});
test('suggested scheduling refuses duplicate clip/channel even at a different time',async()=>{
 const original=globalThis.fetch;globalThis.fetch=async()=>Response.json({items:[{id:'horror-channel',snippet:{title:'Horror'}}]});
 try{await social.connect(user,channel.id,{access_token:'test'});}finally{globalThis.fetch=original;}
 const b={job:job.id,channel:channel.id,privacy:'private',consent:true};const first=suggestions.enqueue(user,b);const second=suggestions.enqueue(user,{...b,scheduled_at:new Date(Date.now()+86400000).toISOString()});assert.equal(first.id,second.id);assert.equal(second.reused,true);
 assert.ok(suggestions.list(user).items[0].matches.find(m=>m.channel_id===channel.id).already_posted);social.cancel(user,first.id);
});
test('autopost is opt-in, excludes historical clips and TikTok, queues only a strong match once',async()=>{
 const tik=channels.find(c=>c.platform==='tiktok');assert.throws(()=>profiles.update(user,tik.id,{automation:{enabled:true,consent:true}}),/TikTok/);
 profiles.update(user,channel.id,{automation:{enabled:true,privacy:'private',consent:true}});
 db.put('jobs',{...job,finished:Date.now()-86400000});await suggestions.autoTick();assert.equal(db.list('social_posts',p=>p.state==='queued').length,0);
 const fresh=db.put('jobs',{...job,id:'j_new_horror',finished:Date.now()+1});fs.writeFileSync(path.join(db.jobDir(fresh.id),'video.mp4'),'media');
 await suggestions.autoTick();await suggestions.autoTick();const queued=db.list('social_posts',p=>p.state==='queued');assert.equal(queued.length,1);assert.equal(queued[0].source_job,fresh.id);
 profiles.update(user,channel.id,{automation:{enabled:false}});
});
test.after(()=>fs.rmSync(process.env.DATA_DIR,{recursive:true,force:true}));

test('kids channel template carries story style and children audience defaults',()=>{
 const c=channels.find(c=>c.category==='kids');assert.equal(c.visual_style,'kids');assert.equal(c.content_type,'story');assert.equal(c.automation.made_for_kids,true);assert.equal(c.automation.enabled,false);assert.equal(classify('นิทานเด็ก การ์ตูนเด็ก')[0].id,'kids');
});

test('weekly slots allocate three on weekdays and five on weekends without collisions',()=>{
 const cfg=postingProfile({slots:['09:00','14:00','19:00'],daily_limit:3,weekend:{slots:['08:00','11:00','14:00','17:00','20:00'],daily_limit:5}}),now=Date.parse('2026-11-13T00:00:00Z'),occupied=[];
 for(let i=0;i<14;i++)occupied.push(nextSlot(cfg,occupied,now));
 const dates=occupied.map(t=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Bangkok',year:'numeric',month:'2-digit',day:'2-digit'}).format(t));
 assert.equal(dates.filter(d=>d==='2026-11-13').length,3);assert.equal(dates.filter(d=>d==='2026-11-14').length,5);assert.equal(dates.filter(d=>d==='2026-11-15').length,5);assert.equal(dates.at(-1),'2026-11-16');assert.equal(new Set(occupied).size,14);
 assert.throws(()=>postingProfile({...cfg,weekend:{slots:['25:00']}}),/HH:mm/);
});

test('brand grouping persists distinct platform names and protects ownership',()=>{
 const created=social.createChannels(user,{name:'เงินฉลาดวันละนิด',platform:'all',platform_names:{youtube:'เงินฉลาดวันละนิด',tiktok:'เงินฉลาด Official',facebook:'เงินฉลาด by May'}});
 assert.equal(new Set(created.map(c=>c.group_id)).size,1);assert.equal(new Set(created.map(c=>c.name)).size,3);const id=created[0].group_id;assert.equal(social.dashboard(user).groups.find(g=>g.id===id).name,'เงินฉลาดวันละนิด');
 assert.throws(()=>social.createChannels(other,{name:'other',platform:'youtube',group_id:id}),/ไม่พบข้อมูล/);assert.throws(()=>social.createChannels(user,{name:'duplicate',platform:'youtube',group_id:id}),/แล้ว/);
});
test('English template uses instructional content with Thai learner audience',()=>{const t=profiles.catalog().templates.find(t=>t.id==='english');assert.equal(t.content_type,'howto');assert.equal(t.visual_style,'illustration');assert.ok(t.audience.includes('A1'));assert.equal(classify('สอนภาษาอังกฤษ vocabulary')[0].id,'english');});
