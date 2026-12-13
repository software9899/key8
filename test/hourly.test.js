import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
process.env.DATA_DIR=fs.mkdtempSync(path.join(os.tmpdir(),'key8-hourly-test-'));
const db=await import('../src/store.js');
const {hourlyTick,HOUR}=await import('../src/social/hourly.js');
const social=await import('../src/social/index.js');
const now=Date.now();
function job(id,extra={}){fs.writeFileSync(path.join(db.jobDir(id),'video.mp4'),'test fixture');return db.put('jobs',{id,owner:'owner',channel:'fb',title:'Test',state:'done',finished:now,created:now,duration:30,...extra});}
db.put('users',{id:'owner',hourly_posting:{enabled:true,enabled_at:now-100}});
for(const [id,platform] of [['fb','facebook'],['ig','instagram'],['yt','youtube']])db.put('social_channels',{id,owner:'owner',group_id:'group',platform,credentials:id==='yt'?null:'fixture',external_id:id});
db.put('social_channels',{id:'unrelated',owner:'owner',group_id:'another',platform:'facebook',credentials:'fixture'});
test('new clips queue hourly on both connected accounts; offline account gets a plan',()=>{
 job('old',{finished:now-1000});job('one');job('two',{finished:now+1});
 hourlyTick(now);
 const posts=db.list('social_posts');
 assert.equal(posts.length,6);
 assert.equal(posts.filter(p=>p.state==='queued').length,4);
 for(const p of posts){assert.equal(p.scheduled_at,now+(p.source_job==='one'?1:2)*HOUR);assert.notEqual(p.channel,'unrelated');assert.notEqual(p.source_job,'old');}
 hourlyTick(now+10);assert.equal(db.list('social_posts').length,6);
});
test('manual cancellation and rerenders do not create duplicate posts',()=>{
 const p=db.list('social_posts',p=>p.channel==='fb'&&p.source_job==='one')[0];
 social.cancel({id:'owner'},p.id);
 db.put('jobs',{...db.get('jobs','one'),project:'project'});
 job('rerender',{project:'project',finished:now+2});hourlyTick(now+20);
 assert.equal(db.list('social_posts').length,6);
 assert.equal(db.get('social_posts',p.id).state,'cancelled');
});
test('publication guard is respected and retry works after it is lifted',()=>{
 social.setPublicationGuard(()=>false);job('three',{finished:now+3});hourlyTick(now+30);
 assert.equal(db.list('social_posts',p=>p.source_job==='three'&&p.state==='queued').length,0);
 social.setPublicationGuard(()=>true);hourlyTick(now+60031);
 assert.equal(db.list('social_posts',p=>p.source_job==='three'&&p.state==='queued').length,2);
});
test.after(()=>fs.rmSync(process.env.DATA_DIR,{recursive:true,force:true}));
