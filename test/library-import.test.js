import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
process.env.DATA_DIR=fs.mkdtempSync(path.join(os.tmpdir(),'kang-library-'));
const db=await import('../src/store.js');
const library=await import('../src/social/library.js');
const {postingTimeline,postingStrip}=await import('../web/posting-strip.js');
test('finance drafts are attached and planned without pretending a rendered file or posting exists',()=>{
 const user={id:'owner'};db.put('projects',{id:'p_fin',owner:user.id,title:'กาแฟวันละแก้ว 1 ปีหมดไปเท่าไหร่?',script:{shots:[]}});
 db.put('projects',{id:'p_other',owner:'other',title:'การเงิน'});
 const result=library.importFinance(user);assert.equal(result.projects,1);assert.equal(result.planned,3);assert.ok(db.get('projects','p_fin').channel);assert.equal(db.get('projects','p_other').channel,undefined);
 let posts=db.list('social_posts');assert.equal(posts.length,3);assert.ok(posts.every(p=>p.state==='planned'&&p.source_project==='p_fin'&&p.scheduled_at>Date.now()));
 library.importFinance(user);assert.equal(db.list('social_posts').length,3);
 const published={...posts[0],state:'published',published_at:123};db.put('social_posts',published);library.importFinance(user);assert.deepEqual(db.get('social_posts',published.id),published);
 assert.equal(library.isFinance({title:'ทำไมเราชอบผัดวันประกันพรุ่ง'}),false);
});
test('carousel retains full history and queue beyond the five-card viewport',()=>{
 const posts=Array.from({length:18},(_,i)=>({id:'post'+i,state:i<10?'published':'planned',published_at:i+1,created:i+1,scheduled_at:i+100,title:'clip'+i}));
 const {items,initial}=postingTimeline(posts,[],{type:'stickman'});assert.equal(items.length,18);assert.equal(initial,9);
 const html=postingStrip(posts,[],{type:'stickman'});assert.equal((html.match(/class="posting-position /g)||[]).length,18);assert.ok(!html.includes('stock-total'));assert.ok(html.includes('data-initial="9"'));
});
test('importing a completed production clip is idempotent and keeps plans separate from publication',async()=>{
 const {config}=await import('../src/config.js');const originalRoot=config.root;const fixture=fs.mkdtempSync(path.join(os.tmpdir(),'kang-production-fixture-'));
 try{config.root=fixture;const folder=path.join(fixture,'web','production','kids-01');fs.mkdirSync(folder,{recursive:true});for(const name of ['video.mp4','poster.jpg','captions.srt','script.txt'])fs.writeFileSync(path.join(folder,name),'fixture');fs.writeFileSync(path.join(fixture,'web','production','catalog.json'),JSON.stringify([{id:'kids-01',type:'kids',title:'story',duration_s:12}]));
 const user={id:'producer'};assert.equal(library.importProduction(user).imported,1);assert.equal(library.importProduction(user).imported,0);const jobs=db.list('jobs',j=>j.owner===user.id);assert.equal(jobs.length,1);assert.ok(fs.existsSync(path.join(db.jobDir(jobs[0].id),'video.jpg')));const plans=db.list('social_posts',p=>p.owner===user.id);assert.equal(plans.length,3);assert.ok(plans.every(p=>p.state==='planned'));assert.equal(jobs[0].token_cost.thb,0);
 }finally{config.root=originalRoot;fs.rmSync(fixture,{recursive:true,force:true});}
});
test('opening stickman ensures the finance channel and archived projects without moving existing plans',()=>{
 const user={id:'finance_reader'};db.put('projects',{id:'p_archived_finance',owner:user.id,title:'เครดิตบูโรเสียครั้งเดียว',archived:true,script:{shots:[]}});
 const first=library.ensureFinance(user);assert.ok(first.channel);assert.equal(db.get('social_channels',first.channel).visual_style,'stickman');assert.equal(db.get('projects','p_archived_finance').channel,first.channel);
 const before=db.list('social_posts',p=>p.owner===user.id);assert.equal(before.length,3);library.ensureFinance(user);assert.deepEqual(db.list('social_posts',p=>p.owner===user.id),before);assert.equal(db.list('social_channels',c=>c.owner===user.id).length,3);
});
test.after(()=>fs.rmSync(process.env.DATA_DIR,{recursive:true,force:true}));
