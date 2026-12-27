// The real worker script as a separate process, with fake `claude` and `codex` programs, against the real worker routes.
import test,{after} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {spawn,spawnSync} from 'node:child_process';import express from 'express';
const root=fs.mkdtempSync(path.join(os.tmpdir(),'kang-quota-worker-')),repo=path.resolve(import.meta.dirname,'..');
process.env.DATA_DIR=path.join(root,'data');process.env.CLAUDE_CLI='off';
const hasFfmpeg=spawnSync('ffmpeg',['-version']).status===0;
const skills=await import('../src/skills.js'),engine=await import('../src/automation/engine.js'),db=await import('../src/store.js');
const HOUR=3600_000,GPT='You’ve hit your usage limit. To continue using Codex, start a free trial of Plus today (https://chatgpt.com/explore/plus), or try again in 5 hours.';
const fake=(dir,name)=>{const f=path.join(dir,name);fs.writeFileSync(f,`#!${process.execPath}
const fs=require('fs'),path=require('path'),d=${JSON.stringify(dir)},me=${JSON.stringify(name)},a=process.argv.slice(2),m=JSON.parse(fs.readFileSync(d+'/mode.json'))[me];
if(a[0]==='login'||a[0]==='auth'){if(m==='logged-out'){console.log(me==='claude'?'{"loggedIn":false}':'Not logged in');process.exit(1);}console.log(me==='claude'?'{"loggedIn":true,"authMethod":"claude.ai"}':'Logged in using ChatGPT');process.exit(0);}
const say=o=>console.log(JSON.stringify(o));let p='';process.stdin.on('data',x=>p+=x).on('end',()=>{p+=a.join(' ');
 fs.appendFileSync(d+'/calls.log',JSON.stringify({me,billed:!!(process.env.ANTHROPIC_API_KEY||process.env.OPENAI_API_KEY),brief:JSON.parse(p.match(/<brief>(.*?)<\\/brief>/s)[1]),skill:(p.match(/genhaha-[a-z-]+/)||[])[0]})+'\\n');
 if(m==='quota'){if(me==='codex'){say({type:'error',message:${JSON.stringify(GPT)}});say({type:'turn.failed',error:{message:${JSON.stringify(GPT)}}});}
  else say({type:'result',is_error:true,api_error_type:'rate_limit_error',api_error:'usage_limit_reached',result:"You've hit your 5-hour limit"});return setTimeout(()=>process.exit(1),300);}
 if(m==='paid'){say({type:'rate_limit_event',rate_limit_info:{status:'allowed_warning',rateLimitType:'overage',overageInUse:true}});return setTimeout(()=>{fs.writeFileSync(d+'/paid-ran-on','1');process.exit(0);},20000);}
 if(m==='error'){say({type:'item.completed',item:{type:'command_execution',command:'echo usage limit reached',aggregated_output:'usage limit reached'}});return process.exit(1);}
 for(const f of ['video.mp4','video.jpg'])fs.copyFileSync(${JSON.stringify(root)}+'/'+f,'out/'+f);
 fs.writeFileSync('out/result.json',JSON.stringify({skill:'chalkboard',title:'ทดสอบ',summary:'x',voice:JSON.parse(p.match(/<brief>(.*?)<\\/brief>/s)[1]).voice,checks:[]}));say({type:'result',is_error:false,result:'ok'});});
`,{mode:0o755});return f;};
const stops=[];after(()=>{for(const s of stops)s();});
let n=0;
async function start(mode,{orders=1,primary='chatgpt'}={}){
 const dir=path.join(root,'case'+(++n));fs.mkdirSync(dir);const set=m=>fs.writeFileSync(path.join(dir,'mode.json'),JSON.stringify(m));set(mode);
 fs.writeFileSync(path.join(process.env.DATA_DIR,'ai-provider.json'),JSON.stringify({provider:primary}));
 const owner={id:'u_worker'+n,admin:true};db.put('users',owner);const jobs=Array.from({length:orders},(_,i)=>skills.create(owner,{skill:'chalkboard',topic:'เรื่องทดสอบ '+i,seconds:60,voice:'th-TH-PremwadeeNeural'}));
 const app=express();app.use(express.json());const h=f=>async(q,r)=>{try{r.json(await f(q)??null);}catch(e){r.status(e.status||500).json({error:e.message});}};
 skills.mount(app,(q,r,next)=>{q.user=owner;next();},h);const server=await new Promise(r=>{const s=app.listen(0,'127.0.0.1',()=>r(s));});
 const token=path.join(dir,'token');fs.writeFileSync(token,engine.createWorker(owner,'mac').token,{mode:0o600});
 const base='http://127.0.0.1:'+server.address().port;
 // KEY8_TEST_WORKER: a module that prepares another build of the worker (the local service copy) for the same checks.
 const script=process.env.KEY8_TEST_WORKER?await (await import(process.env.KEY8_TEST_WORKER)).prepare({dir,base,repo,dataDir:process.env.DATA_DIR,owner,db}):path.join(repo,'worker/skill-runner.js');
 let out='';const child=spawn(process.execPath,[script],{env:{...process.env,ANTHROPIC_API_KEY:'fake-billed',OPENAI_API_KEY:'fake-billed',KANG_SERVER_URL:base,KANG_WORKER_TOKEN_FILE:token,KANG_SKILL_WORK_DIR:path.join(dir,'work'),KANG_SKILL_CONCURRENCY:'2',CLAUDE_CLI:fake(dir,'claude'),CODEX_CLI:fake(dir,'codex')}});
 child.stdout.on('data',d=>out+=d);child.stderr.on('data',d=>out+=d);
 const stop=()=>{child.kill('SIGKILL');server.close();server.closeAllConnections();};stops.push(stop);
 const calls=()=>{try{return fs.readFileSync(path.join(dir,'calls.log'),'utf8').trim().split('\n').map(JSON.parse);}catch{return [];}};
 const until=async(f,what)=>{for(let i=0;i<250;i++){if(f())return;await new Promise(r=>setTimeout(r,100));}assert.fail(what+' did not happen\n'+out+JSON.stringify(skills.list(owner).map(j=>[j.state,j.step,j.error])));};
 return {owner,dir,jobs,calls,until,stop,row:i=>skills.list(owner).find(j=>j.id===jobs[i||0].id)};
}
const opt={skip:!hasFfmpeg&&'ffmpeg is not installed',concurrency:true,timeout:100_000};
if(hasFfmpeg){const v=path.join(root,'video.mp4');spawnSync('ffmpeg',['-v','error','-f','lavfi','-i','color=c=navy:s=270x480:r=10:d=6','-f','lavfi','-i','sine=d=6','-shortest','-pix_fmt','yuv420p',v]);spawnSync('ffmpeg',['-v','error','-i',v,'-frames:v','1',path.join(root,'video.jpg')]);}
test('worker process',opt,async t=>{
 // The chosen AI is one setting per site, so cases with a different choice run one group after the other.
 await Promise.all([
 t.test('ChatGPT runs out with two clips in parallel: both are finished by Claude, nothing billed',async()=>{
  const w=await start({codex:'quota',claude:'ok'},{orders:2});await w.until(()=>w.row(0).state==='done'&&w.row(1).state==='done','both clips done');w.stop();
  for(const i of [0,1]){const j=w.row(i),clip=db.list('jobs',x=>x.skill_job===j.id)[0];assert.equal(j.ai_provider,'claude');assert.equal(clip.ai_provider,'claude');assert.equal(clip.ai_switched_from,'chatgpt');
   const mine=w.calls().filter(c=>c.brief.topic===j.topic);assert.equal(mine.filter(c=>c.me==='claude').length,1);assert.ok(mine.filter(c=>c.me==='codex').length<=1);for(const c of mine){assert.equal(c.billed,false);assert.equal(c.brief.voice,'th-TH-PremwadeeNeural');assert.equal(c.brief.seconds,60);assert.equal(c.skill,'genhaha-chalkboard');}}
  const until=db.get('ai_quota',w.owner.id).chatgpt.until-Date.now();assert.ok(until>4.9*HOUR&&until<=5*HOUR);
 }),
 t.test('both run out: each is tried once, then the queue waits',async()=>{const w=await start({codex:'quota',claude:'quota'});await w.until(()=>/ทั้งสองค่าย/.test(w.row().step),'wait for both');await new Promise(r=>setTimeout(r,14000));w.stop();assert.deepEqual(w.calls().map(c=>c.me),['codex','claude']);assert.equal(w.row().state,'queued');}),
 t.test('Claude not signed in: no switch',async()=>{const w=await start({codex:'quota',claude:'logged-out'});await w.until(()=>/ยังไม่ได้เข้าสู่ระบบ/.test(w.row().step),'wait text');await new Promise(r=>setTimeout(r,8000));w.stop();assert.deepEqual(w.calls().map(c=>c.me),['codex']);}),
 t.test('another error, even one that mentions a usage limit in a command, fails the job without switching',async()=>{const w=await start({codex:'error',claude:'ok'});await w.until(()=>w.row().state==='error','job error');w.stop();assert.deepEqual(w.calls().map(c=>c.me),['codex']);assert.equal(db.get('ai_quota',w.owner.id),null);}),
 ]);
 await Promise.all([
 t.test('Claude runs out: ChatGPT finishes the clip',async()=>{const w=await start({codex:'ok',claude:'quota'},{primary:'claude'});await w.until(()=>w.row().state==='done','clip done');w.stop();assert.equal(w.row().ai_provider,'chatgpt');assert.deepEqual(w.calls().map(c=>c.me),['claude','codex']);}),
 t.test('Claude starting on paid credits is stopped at once and ChatGPT takes over',async()=>{const w=await start({codex:'ok',claude:'paid'},{primary:'claude'});await w.until(()=>w.row().state==='done','clip done');w.stop();assert.equal(w.row().ai_provider,'chatgpt');assert.equal(fs.existsSync(path.join(w.dir,'paid-ran-on')),false);assert.equal(db.get('ai_quota',w.owner.id).claude.paid,true);}),
 ]);
});
