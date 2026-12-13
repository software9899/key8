import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
process.env.DATA_DIR=fs.mkdtempSync(path.join(os.tmpdir(),'presenter-test-'));
process.env.CLAUDE_CLI='off';
const db=await import('../src/store.js'),profiles=await import('../src/social/profiles.js'),svc=await import('../src/service.js');
fs.mkdirSync(path.join(process.env.DATA_DIR,'social_channels'),{recursive:true});
const user={id:'owner',admin:true};db.put('users',user);
db.put('social_channels',{id:'finance',owner:user.id,name:'Finance',visual_style:'stickman'});
test('presenter is owner-scoped and flows from channel brief into project and render',()=>{
 assert.throws(()=>profiles.update({id:'other'},'finance',{presenter:'finance-demon'}));
 assert.throws(()=>profiles.update(user,'finance',{presenter:'unknown'}));
 profiles.update(user,'finance',{presenter:'finance-demon',editorial_style:'story'});
 assert.equal(JSON.parse(profiles.brief(user,'finance')).presenter.id,'finance-demon');
 const created=svc.createProject(user,{title:'Saving',channel:'finance'});
 assert.equal(created.presenter,'finance-demon');
 assert.equal(svc.getProject(user,created.project_id).presenter,'finance-demon');
 const p=db.get('projects',created.project_id);p.script={title:'Saving',shots:[{lines:[{t:'Save'}]}]};p.voice={shots:[{start:0,end:1}],timeline:[],total:1};
 profiles.update(user,'finance',{presenter:null});
 assert.equal(svc.renderData(p).presenter,'finance-demon');
 assert.equal(svc.createProject(user,{title:'Default'}).presenter,null);
 delete p.presenter;assert.equal(svc.renderData(p).presenter,null);
 profiles.update(user,'finance',{presenter:'finance-demon'});
 assert.equal(svc.renderData(p).presenter,'finance-demon');
});

test('skill worker brief receives the same presenter direction as script generation',async()=>{
 const {channelBrief}=await import('../src/skills.js');
 const c=db.get('social_channels','finance');
 const brief=channelBrief(c);
 assert.equal(brief.presenter.id,'finance-demon');
 assert.match(brief.presenter.narration,/ปีศาจฉลาดการเงินจะเล่าให้ฟัง/);
 assert.match(brief.presenter.shots,/three-quarter/);
 assert.match(brief.presenter.staging,/ไม่เต้น/);
 assert.equal(channelBrief({...c,presenter:null}).presenter,null);
});
