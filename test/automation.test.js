import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { execFileSync } from 'node:child_process';
process.env.DATA_DIR=fs.mkdtempSync(path.join(os.tmpdir(),'kang-automation-test-'));
process.env.CLAUDE_CLI='off';
const db=await import('../src/store.js'),store=await import('../src/automation/store.js');
const engine=await import('../src/automation/engine.js'),social=await import('../src/social/index.js');
const learning=await import('../src/automation/learning.js'),metrics=await import('../src/automation/metrics.js'),quality=await import('../src/automation/quality.js');
const user={id:'owner',admin:true},other={id:'other',admin:true};db.put('users',user);db.put('users',other);
const channel=social.createChannels(user,{name:'ประวัติศาสตร์',platform:'youtube'})[0];
const script={title:'ประวัติศาสตร์',shots:[{id:'one',lines:[{t:'ทำไมคนเราจึงชอบเรียนรู้เรื่องราวในอดีต'},{t:'เพราะอดีตช่วยอธิบายสิ่งที่เราเห็นในปัจจุบัน'}]}]};
const timeline=[{start:.1,end:1,text:'หนึ่ง'},{start:1.2,end:2.5,text:'สอง'}];
let runs=[],w,lease;
test('owner authorization, settings validation and shared owner budget',()=>{
 assert.throws(()=>engine.ownerOnly({id:'unknown'}),/เจ้าของ/);engine.ownerOnly(user);
 assert.throws(()=>engine.settings(other,channel.id),/ไม่พบช่อง/);
 assert.throws(()=>engine.update(user,channel.id,{daily_budget:-1}),/ไม่ถูกต้อง/);
 engine.update(user,channel.id,{mode:'review',art:false,owner_daily_budget:150,daily_budget:100,pronunciations:[{from:'AI',to:'เอไอ'}],pillars:['ประวัติศาสตร์']});
 assert.equal(engine.settings(user,channel.id).owner_daily_budget,150);
 assert.throws(()=>engine.update(user,channel.id,{mode:'auto',consent:true}),/เชื่อมบัญชี/);
});
test('SQLite rollback, persistence and consistent backup',()=>{
 assert.throws(()=>store.transaction(()=>{store.put('test',{id:'rollback',owner:user.id});throw Error('rollback');}),/rollback/);assert.equal(store.get('test','rollback'),null);
 store.put('test',{id:'persist',owner:user.id,value:42});const backup=path.join(process.env.DATA_DIR,'backup.sqlite');store.snapshot(backup);assert.ok(fs.statSync(backup).size>0);assert.equal(store.integrity(),'ok');
 const child=execFileSync(process.execPath,['--input-type=module','-e',`import {DatabaseSync} from 'node:sqlite';const db=new DatabaseSync(process.argv[1],{readOnly:true});console.log(JSON.parse(db.prepare("SELECT data FROM records WHERE kind='test' AND id='persist'").get().data).value);`,backup],{encoding:'utf8'});assert.equal(child.trim(),'42');
});
test('prepare reserves budgets atomically, assigns slots and refuses duplicates',async()=>{
 runs=await engine.prepare(user,channel.id,{count:2,topics:['จักรวรรดิโรมันสร้างถนนอย่างไร','ทำไมชาวอียิปต์จึงสร้างพีระมิด']});assert.equal(runs.length,2);assert.notEqual(runs[0].publish_at,runs[1].publish_at);
 await assert.rejects(engine.prepare(user,channel.id,{topics:[runs[0].topic]}),/ซ้ำ/);
 const before=store.list('costs',user.id).length;
 await assert.rejects(engine.prepare(user,channel.id,{count:4,topics:['ประวัติศาสตร์สุโขทัย','ต้นกำเนิดศิลปะเรอเนซองส์','เส้นทางการค้าสายไหม','เทคโนโลยีการพิมพ์ในยุโรป']}),/งบ/);
 assert.equal(store.list('costs',user.id).length,before);assert.equal(store.list('runs',user.id).length,2);
});
test('worker tokens are hashed and leases cannot be stolen or double claimed',()=>{
 const created=engine.createWorker(user,'Mac');w=engine.workerAuth(created.token);assert.ok(!JSON.stringify(engine.workers(user)).includes(created.token));assert.notEqual(store.get('workers',w.id).token_hash,created.token);
 for(const r of runs){const pid='p_'+r.id;db.put('projects',{id:pid,owner:user.id,script,language:'th'});store.put('runs',{...r,state:'render_queued',project:pid,script_quality:{passed:true}});}
 lease=engine.claim(w);assert.ok(lease);assert.equal(engine.claim(w),null);
 const alien=engine.workerAuth(engine.createWorker(other,'alien').token);assert.throws(()=>engine.heartbeat(alien,lease.id,lease.lease),/Lease/);assert.throws(()=>engine.heartbeat(w,lease.id,'wrong'),/Lease/);
 engine.heartbeat(w,lease.id,lease.lease,{progress:.4});assert.equal(store.get('runs',lease.id).progress,.4);
});
test('metadata rejects invalid times and upload transitions once to checking',async()=>{
 assert.throws(()=>engine.completion(w,lease.id,lease.lease,{duration:NaN,timeline}),/ความยาว/);
 assert.throws(()=>engine.completion(w,lease.id,lease.lease,{duration:3,timeline:[{start:2,end:1,text:'bad'}]}),/เวลา/);
 engine.completion(w,lease.id,lease.lease,{duration:3,timeline,voice_provider:'macos'});
 const req=Readable.from(Buffer.from('not really video, quality must reject later'));req.is=t=>t==='video/mp4';req.headers={};
 await engine.receive(w,lease.id,lease.lease,req);assert.equal(store.get('runs',lease.id).state,'checking');
 assert.throws(()=>engine.completion(w,lease.id,lease.lease,{duration:3,timeline}),/Lease/);
});
test('revoked workers cannot heartbeat, and stop holds pending posts',()=>{
 const task=engine.claim(w);assert.ok(task);engine.revokeWorker(user,w.id);assert.throws(()=>engine.heartbeat(w,task.id,task.lease),/ยกเลิก/);
 db.put('social_posts',{id:'sp_hold',owner:user.id,channel:channel.id,state:'queued'});engine.stopAll(user,true);assert.equal(db.get('social_posts','sp_hold').state,'held');
 assert.equal(engine.claim(engine.workerAuth(engine.createWorker(user,'Mac2').token)),null);
 engine.stopAll(user,false);assert.equal(db.get('social_posts','sp_hold').state,'held');assert.equal(engine.settings(user,channel.id).enabled,false);
});
test('technical checks reject overlaps, silence and invalid encoding; valid portrait passes',async()=>{
 assert.equal(quality.scriptQuality(script,{forbidden:['อดีต']}).passed,false);
 assert.equal(quality.timelineQuality([{start:0,end:2,text:'a'},{start:1,end:3,text:'b'}],4).passed,false);
 const video=path.join(process.env.DATA_DIR,'valid.mp4');
 execFileSync('ffmpeg',['-y','-v','error','-f','lavfi','-i','color=c=white:s=180x320:d=4','-f','lavfi','-i','sine=frequency=440:duration=4','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac','-shortest',video]);
 assert.equal((await quality.mediaQuality(video,4)).passed,true);
 const bad=path.join(process.env.DATA_DIR,'bad.mp4');execFileSync('ffmpeg',['-y','-v','error','-f','lavfi','-i','color=c=black:s=180x320:d=4','-f','lavfi','-i','anullsrc','-t','4','-c:v','libx264','-c:a','aac',bad]);assert.equal((await quality.mediaQuality(bad,4)).passed,false);
});
test('CSV import is owner scoped, nullable, idempotent and atomic on invalid row',()=>{
 const now=Date.now(),p={id:'sp_metrics',owner:user.id,channel:channel.id,state:'published',published_at:now-72*36e5,auto_run:runs[0].id};db.put('social_posts',p);
 const csv=`post_id,collected_at,views,shares,average_view_percentage\n${p.id},${new Date(now).toISOString()},1000,,60`;
 metrics.importCSV(user,channel,csv);metrics.importCSV(user,channel,csv);const list=store.list('metrics',user.id);assert.equal(list.length,1);assert.equal(list[0].metrics.shares,null);assert.equal(list[0].comparable,true);
 assert.throws(()=>metrics.importCSV(other,channel,csv),/ช่องนี้/);
 const broken=csv+`\n${p.id},${new Date(now+1).toISOString()},-1,,70`;assert.throws(()=>metrics.importCSV(user,channel,broken),/ไม่ติดลบ/);assert.equal(store.list('metrics',user.id).length,1);
 const row=metrics.record(user,channel,p,{metrics:{views:10},provisional:true});assert.equal(row.comparable,false);
});
test('experiments need enough samples, change one variable and support rollback',()=>{
 assert.equal(learning.compare([40],[90]).status,'insufficient');assert.equal(learning.compare(Array(10).fill(40),Array(10).fill(70)).status,'promote');assert.equal(learning.compare(Array(10).fill(60),Array(10).fill(20)).status,'reject');
 const active=learning.recipe(channel,engine.settings(user,channel.id));assert.throws(()=>learning.createCandidate(channel,{hook:'story',seconds:60}),/หนึ่ง/);
 const candidate=learning.createCandidate(channel,{hook:'story',seconds:45});assert.equal(learning.choose(channel,engine.settings(user,channel.id),4).id,candidate.id);
 learning.activate(channel,candidate.id);assert.equal(learning.recipe(channel,{}).id,candidate.id);learning.activate(channel,active.id);assert.equal(learning.recipe(channel,{}).id,active.id);
});
test('publication guard prevents scheduling and retry while owner stop is active',()=>{
 social.setPublicationGuard(()=>false);assert.throws(()=>social.schedule(user,{channel:channel.id}),/หยุด/);assert.throws(()=>social.retry(user,'sp_hold',true),/หยุด/);social.setPublicationGuard(()=>true);
});
test('worker output reaches history, review and exactly one scheduled post after recovery',async()=>{
 const original=globalThis.fetch;globalThis.fetch=async()=>Response.json({items:[{id:'yt_owner',snippet:{title:'History'}}]});
 try{await social.connect(user,channel.id,{access_token:'fixture-secret'});}finally{globalThis.fetch=original;}
 // First invalid uploaded fixture becomes review, and the second worker's expired lease returns to its queue.
 const second=store.get('runs',runs[1].id);store.put('runs',{...second,lease_until:1});await engine.tick();assert.equal(store.get('runs',runs[0].id).state,'needs_review');assert.equal(store.get('runs',runs[1].id).state,'render_queued');
 const worker=engine.workerAuth(engine.createWorker(user,'Integration').token),task=engine.claim(worker);assert.equal(task.id,runs[1].id);
 engine.completion(worker,task.id,task.lease,{duration:4,timeline,voice_provider:'fixture'});
 const req=fs.createReadStream(path.join(process.env.DATA_DIR,'valid.mp4'));req.is=()=>true;req.headers={};await engine.receive(worker,task.id,task.lease,req);
 await engine.tick();const checked=store.get('runs',task.id);assert.equal(checked.state,'needs_review');assert.equal(checked.quality.passed,true);assert.equal(db.get('jobs','j_auto_'+task.id).state,'done');
 engine.action(user,task.id,'approve');await engine.tick();const scheduled=store.get('runs',task.id);assert.equal(scheduled.state,'scheduled');assert.ok(scheduled.post);
 const post=db.get('social_posts',scheduled.post);delete post.auto_run;db.put('social_posts',post);store.put('runs',{...scheduled,state:'ready',post:null,publish_at:1});
 await engine.tick();assert.equal(store.get('runs',task.id).post,scheduled.post);assert.equal(db.list('social_posts',p=>p.source_asset==='sa_'+task.id).length,1);
});
test('annual dashboard counts actual stock once and preserves production after files expire',async()=>{
 const overview=await import('../src/automation/dashboard.js');const year=new Date().getFullYear();
 const pid='p_stock';db.put('projects',{id:pid,owner:user.id,channel:channel.id});
 const jid='j_stock';fs.copyFileSync(path.join(process.env.DATA_DIR,'valid.mp4'),path.join(db.jobDir(jid),'video.mp4'));db.put('jobs',{id:jid,owner:user.id,project:pid,state:'done',created:Date.now(),finished:Date.now()});
 let row=overview.dashboard(user,year).channels.find(c=>c.id===channel.id);assert.equal(row.stock,1);assert.equal(row.scheduled,2); // held fixture and queued real post
 assert.equal(row.months.reduce((n,m)=>n+m.produced,0),2); // regular job plus one automation render, no double count
 fs.rmSync(path.join(db.jobDir(jid),'video.mp4'));row=overview.dashboard(user,year).channels[0];assert.equal(row.stock,0);assert.equal(row.months.reduce((n,m)=>n+m.produced,0),2);
});
test('annual plans validate ownership and years, handle leap years, and never schedule posts',async()=>{
 const overview=await import('../src/automation/dashboard.js');
 const defaultRow=overview.dashboard(user,2028).channels[0];assert.equal(defaultRow.months[1].target,116);
 assert.throws(()=>overview.savePlan(other,channel.id,{year:2028,targets:Array(12).fill(20)}),/ไม่พบช่อง/);
 assert.throws(()=>overview.savePlan(user,channel.id,{year:2028,targets:[1]}),/12 เดือน/);
 assert.throws(()=>overview.dashboard(user,2028.5),/เลือกปี/);
 const before=db.list('social_posts').length;overview.savePlan(user,channel.id,{year:2028,targets:Array(12).fill(10),notes:'Year plan'});const result=overview.dashboard(user,2028);assert.equal(result.channels[0].months.reduce((n,m)=>n+m.target,0),120);assert.equal(result.channels[0].plan_notes,'Year plan');assert.equal(db.list('social_posts').length,before);
 assert.equal(overview.dashboard(other,2028).channels.length,0);
});
test('daily SQLite backups are idempotent and retain seven dated snapshots',()=>{
 for(let day=1;day<=9;day++)store.dailyBackup(new Date(Date.UTC(2026,0,day)));
 const same=store.dailyBackup(new Date(Date.UTC(2026,0,9)));assert.ok(fs.existsSync(same));
 const files=fs.readdirSync(path.join(process.env.DATA_DIR,'automation-backups'));assert.equal(files.length,7);assert.ok(!files.some(f=>f.includes('2026-01-01')));
});
test.after(()=>{fs.rmSync(process.env.DATA_DIR,{recursive:true,force:true});});

test('daily cadence validates 3–5 slots, updates production capacity and preserves publication controls',()=>{
 const c=social.createChannels(user,{name:'คิวประจำวัน',platform:'youtube'})[0];
 const before=engine.settings(user,c.id);const result=engine.dailyCadence(user,c.id,{count:5});
 assert.equal(result.posting.slots.length,5);assert.equal(result.posting.daily_limit,5);assert.equal(result.daily_clips,5);assert.equal(result.buffer,10);assert.equal(result.enabled,before.enabled);assert.equal(result.mode,before.mode);assert.equal(engine.settings(user,c.id).daily_budget,before.daily_budget);
 assert.throws(()=>engine.dailyCadence(other,c.id,{count:4}),/ไม่พบช่อง/);assert.throws(()=>engine.dailyCadence(user,c.id,{count:2}),/3–5/);
 assert.throws(()=>engine.dailyCadence(user,c.id,{count:3,slots:['08:00','08:00','20:00']}),/ไม่ซ้ำ/);
 assert.throws(()=>engine.dailyCadence(user,c.id,{count:3,slots:['08:00','09:00','20:00']}),/2 ชั่วโมง/);
 assert.equal(db.get('social_channels',c.id).posting.daily_limit,5);
});

test('weekday/weekend cadence persists both daily profiles and production capacity',()=>{
 const c=social.createChannels(user,{name:'สัปดาห์',platform:'youtube'})[0];const saved=engine.dailyCadence(user,c.id,{pattern:'weekday_weekend'});
 assert.equal(saved.posting.daily_limit,3);assert.equal(saved.posting.weekend.daily_limit,5);assert.equal(saved.daily_clips,5);assert.equal(saved.posting.slots.length,3);assert.equal(saved.posting.weekend.slots.length,5);
});
