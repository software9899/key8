import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {Readable} from 'node:stream';
process.env.DATA_DIR=fs.mkdtempSync(path.join(os.tmpdir(),'kang-skills-'));
const skills=await import('../src/skills.js');const engine=await import('../src/automation/engine.js');const db=await import('../src/store.js');
const owner={id:'u_owner',admin:true},guest={id:'u_guest'};
const body=(buf)=>Object.assign(Readable.from([buf]),{headers:{'content-length':String(buf.length)}});
const mp4=Buffer.concat([Buffer.from([0,0,0,24]),Buffer.from('ftypisom'),Buffer.alloc(64)]);

test('catalog lists every installed genhaha skill with a Thai name and a group',()=>{
 const c=skills.catalog(),dirs=fs.readdirSync(new URL('../.claude/skills',import.meta.url)).filter(d=>d.startsWith('genhaha-'));
 assert.equal(c.skills.length,dirs.length);assert.ok(c.skills.length>=41);
 for(const s of c.skills){assert.ok(s.name&&s.name!==s.id,s.id);assert.ok(c.groups.some(g=>g.id===s.group),s.id);}
 assert.equal(skills.skillById('map-route').runner,'local');assert.equal(skills.skillById('cinematic-story').runner,'genhaha-cloud');
});

test('only the owner can order; input is validated',()=>{
 assert.throws(()=>skills.create(guest,{skill:'ink-wash',topic:'ดอกบัว'}),e=>e.status===403);
 assert.throws(()=>skills.create(owner,{skill:'nope',topic:'ดอกบัว'}),e=>e.status===400);
 assert.throws(()=>skills.create(owner,{skill:'ink-wash',topic:'x'}),e=>e.status===400);
 const j=skills.create(owner,{skill:'ink-wash',topic:'ดอกบัวในสระ',seconds:999,aspect:'16:9',voice:'evil'});
 assert.equal(j.seconds,180);assert.equal(j.aspect,'9:16','ink-wash has no landscape mode');assert.equal(j.voice,'th-TH-NiwatNeural');assert.equal(j.state,'queued');assert.ok(!('lease' in j));
 assert.equal(skills.overview(guest).can_order,false);assert.equal(skills.overview(owner).can_order,true);
});

test('worker claims, reports progress, uploads and publishes a watchable clip',async()=>{
 const {token}=engine.createWorker(owner,'mac'),w=skills.auth(token);
 const job=skills.create(owner,{skill:'map-route',topic:'ม.ราม อุทัยธานี',seconds:60,aspect:'16:9'});
 skills.cancel(owner,skills.list(owner).find(j=>j.skill==='ink-wash').id);
 const claimed=skills.claim(w,{skills:['map-route']});assert.equal(claimed.id,job.id);assert.equal(claimed.skill_dir,'genhaha-map-route');assert.equal(claimed.aspect,'9:16');
 assert.equal(skills.claim(w,{skills:['map-route']}),null,'one job is handed out once');
 assert.throws(()=>skills.heartbeat(w,job.id,'wrong',{}),e=>e.status===409);
 skills.heartbeat(w,job.id,claimed.lease,{step:'ทำเสียงพากย์',progress:.5});assert.equal(db.get('skill_jobs',job.id).step,'ทำเสียงพากย์');
 await assert.rejects(skills.receiveFile(w,job.id,claimed.lease,'video.mp4',body(Buffer.from('not a video at all'))),e=>e.status===400);
 await assert.rejects(skills.receiveFile(w,job.id,claimed.lease,'../x.mp4',body(mp4)),e=>e.status===400);
 await skills.receiveFile(w,job.id,claimed.lease,'video.mp4',body(mp4));assert.throws(()=>skills.complete(w,job.id,claimed.lease,{}),/ปก/);await skills.receiveFile(w,job.id,claimed.lease,'video.jpg',body(Buffer.concat([Buffer.from([255,216]),Buffer.alloc(120),Buffer.from([255,217])])));
 const r=skills.complete(w,job.id,claimed.lease,{title:'ม.ราม อุทัยธานี',duration:61.2,sources:[{name:'ประวัติสาขา',url:'http://www.uthai.ru.ac.th/'},{name:'x',url:'javascript:alert(1)'}],checks:['frames ok']});
 const done=db.get('jobs',r.job);assert.equal(done.state,'done');assert.equal(done.visual_style,'skill:map-route');assert.deepEqual(done.files,{video:'video.mp4',poster:'video.jpg'});
 assert.ok(fs.existsSync(path.join(db.jobDir(r.job),'video.mp4')));
 const v=skills.list(owner).find(j=>j.id===job.id);assert.equal(v.state,'done');assert.match(v.page_url,/\/v\//);assert.equal(v.sources[1].url,undefined,'only http(s) links survive');
 assert.throws(()=>skills.heartbeat(w,job.id,claimed.lease,{}),e=>e.status===409,'finished jobs refuse the old lease');
});

test('a silent worker loses the job back to the queue, and other owners never see it',()=>{
 const {token}=engine.createWorker(owner,'mac2'),w=skills.auth(token);
 const job=skills.create(owner,{skill:'chalkboard',topic:'สูตรคูณแม่ 9',seconds:30});
 const c=skills.claim(w,{});assert.equal(c.id,job.id);
 db.put('skill_jobs',{...db.get('skill_jobs',job.id),lease_until:Date.now()-1});
 const again=skills.claim(w,{});assert.equal(again.id,job.id);assert.equal(db.get('skill_jobs',job.id).attempts,2);
 const other=engine.createWorker({id:'u_other',admin:true},'x');assert.equal(skills.claim(skills.auth(other.token),{}),null);
 assert.throws(()=>skills.cancel(guest,job.id),e=>e.status===404);
});

test('every researched channel concept points at a real style',async()=>{const tax=JSON.parse(fs.readFileSync(new URL('../web/channel-taxonomy.json',import.meta.url),'utf8'));const ids=new Set(skills.catalog().skills.map(s=>s.id));
 assert.ok(tax.categories.length>=15);for(const c of tax.categories){assert.ok(c.channels.length>=2,c.id);assert.ok(c.why,c.id);for(const ch of c.channels)for(const st of [ch.style,...ch.alt])assert.ok(st.startsWith('legacy:')||ids.has(st),c.id+'/'+ch.id+' '+st);}
 const cats=await import('../src/categories.js');assert.equal(cats.categoryOf({category:'english'}),'language');assert.equal(cats.categoryOf({category:'horror'}),'mystery');assert.equal(cats.categoryOf({visual_style:'stickman'}),'uncategorized');assert.equal(cats.styleOf({visual_style:'kids'}),'legacy:kids');assert.equal(cats.styleOf({skill_style:'ink-wash'}),'ink-wash');
});
test('category page groups channels with their style and playable clips',async()=>{const cats=await import('../src/categories.js');const genres=await import('../src/social/genres.js');const u={id:'u_cat'};
 const [c]=genres.addChannel(u,{name:'ประวัติไทย',category:'history',concept:'thai-history',platform:'youtube'});db.put('jobs',{id:'j_cat',owner:'u_cat',channel:c.id,state:'done',title:'อยุธยา',token:'tok',files:{video:'video.mp4',poster:'video.jpg'},skill:'cinematic-wall',created:1});
 const p=cats.page(u,'history');assert.equal(p.groups.length,1);assert.equal(p.groups[0].style,'cinematic-wall');assert.equal(p.groups[0].clips,1);assert.equal(p.clips[0].video_url,'/f/tok/video.mp4');assert.ok(p.category.channels.length>=3);
 assert.equal(cats.page({id:'nobody'},'history').groups.length,0,'other members see none of it');assert.throws(()=>cats.page(u,'nope'),e=>e.status===404);
});
test.after(()=>fs.rmSync(process.env.DATA_DIR,{recursive:true,force:true}));
