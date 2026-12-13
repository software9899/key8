import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
process.env.DATA_DIR=fs.mkdtempSync(path.join(os.tmpdir(),'kang-assistant-'));
process.env.CLAUDE_CLI='off';
const db=await import('../src/store.js'),store=await import('../src/automation/store.js');
const engine=await import('../src/automation/engine.js'),social=await import('../src/social/index.js'),assistant=await import('../src/assistant.js');
const {config}=await import('../src/config.js');
const user={id:'owner',admin:true},other={id:'other',admin:true};db.put('users',user);db.put('users',other);
const c=social.createChannels(user,{name:'ช่องเด็ก',platform:'youtube'})[0],foreign=social.createChannels(other,{name:'ส่วนตัว',platform:'youtube'})[0];
test('assistant snapshots exclude credentials and other owners; arbitrary commands are rejected',()=>{
 db.put('social_channels',{...db.get('social_channels',c.id),credentials:'DO-NOT-EXPOSE'});
 const context=JSON.stringify(assistant.context(user));assert.ok(!context.includes('DO-NOT-EXPOSE'));assert.ok(!context.includes(foreign.id));
 assert.throws(()=>assistant.validateAction(user,{type:'shell',command:'anything'}),/ไม่รองรับ/);
 assert.throws(()=>assistant.validateAction(user,{type:'prepare',channel:foreign.id,count:4}),/ไม่พบช่อง/);
 assert.throws(()=>assistant.validateAction(user,{type:'cadence',channel:c.id,count:9}),/ไม่ถูกต้อง/);
});
test('chat proposes a scoped action without executing it; execution is idempotent and thread access is private',async()=>{
 const original=globalThis.fetch,oldKey=config.anthropicKey;config.anthropicKey='test-fixture-only';
 globalThis.fetch=async()=>Response.json({content:[{type:'text',text:JSON.stringify({reply:'เตรียมตั้งตาราง 5 เวลา กดดำเนินการได้เลย',actions:[{type:'cadence',channel:c.id,count:5}]})}]});
 try{const thread=await assistant.chat(user,{message:'ตั้งช่องเด็กวันละ 5 เวลา'});const action=thread.messages.at(-1).actions[0];assert.equal(engine.settings(user,c.id).daily_clips,4);assert.throws(()=>assistant.thread(other,thread.id),/ไม่พบ/);await assert.rejects(assistant.execute(other,action.id),/ไม่พบ/);
 const first=await assistant.execute(user,action.id),second=await assistant.execute(user,action.id);assert.deepEqual(first,second);assert.equal(engine.settings(user,c.id).daily_clips,5);assert.equal(assistant.thread(user,thread.id).messages.at(-1).actions[0].state,'done');assert.equal(store.list('events',user.id).filter(e=>e.type==='daily_cadence').length,1);
 }finally{globalThis.fetch=original;config.anthropicKey=oldKey;}
});
test('expired actions cannot run and simultaneous generation executes once',async()=>{
 const stale={id:'act_old',owner:user.id,type:'cadence',channel:c.id,count:3,state:'pending',created:Date.now()-16*60000};store.put('assistant_actions',stale);await assert.rejects(assistant.execute(user,stale.id),/หมดอายุ/);
 const c2=social.createChannels(user,{name:'บับเบิล',platform:'youtube'})[0];store.put('assistant_actions',{id:'act_gen',owner:user.id,type:'prepare',channel:c2.id,count:1,topics:['เพื่อนกระต่ายช่วยกันหาของเล่นที่หายไป'],state:'pending',created:Date.now()});
 const results=await Promise.allSettled([assistant.execute(user,'act_gen'),assistant.execute(user,'act_gen')]);assert.equal(results[0].status,'fulfilled');assert.equal(store.list('runs',user.id).filter(r=>r.channel===c2.id).length,1);
});
