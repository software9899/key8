import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {Readable} from 'node:stream';
process.env.DATA_DIR=fs.mkdtempSync(path.join(os.tmpdir(),'kang-quota-'));process.env.CLAUDE_CLI='off';
const skills=await import('../src/skills.js'),engine=await import('../src/automation/engine.js'),db=await import('../src/store.js'),quota=await import('../src/ai-quota.js'),gpt=await import('../src/owner-chatgpt.js');
const {parseReset,quotaTracker,subscriptionEnv}=await import('../worker/ai-provider.js');
const MIN=60_000,HOUR=60*MIN,both={claude:true,chatgpt:true};let n=0;
const prefer=p=>fs.writeFileSync(path.join(process.env.DATA_DIR,'ai-provider.json'),JSON.stringify({provider:p}));
// Each case gets its own admin, so queues and waits do not mix.
function setup(primary='chatgpt'){prefer(primary);const owner={id:'u_quota'+(++n),admin:true};db.put('users',owner);const w=skills.auth(engine.createWorker(owner,'mac').token);
 return {owner,w,order:(o={})=>skills.create(owner,{skill:'stickman',topic:'เรื่องทดสอบ '+n,seconds:60,voice:'th-TH-PremwadeeNeural',...o}),claim:(providers=both)=>skills.claim(w,{skills:['stickman'],providers}),
  spent:(c,q={until:Date.now()+2*HOUR})=>skills.release(w,c.id,c.lease,{reason:'โควตาหมด',quota:q}),row:id=>skills.list(owner).find(j=>j.id===id)};}
const expire=(owner,p)=>{const r=db.get('ai_quota',owner.id);db.put('ai_quota',{...r,[p]:{...r[p],until:Date.now()-1}});};
const body=buf=>Object.assign(Readable.from([buf]),{headers:{'content-length':String(buf.length)}});
async function finish(t,c){await skills.receiveFile(t.w,c.id,c.lease,'video.mp4',body(Buffer.concat([Buffer.from([0,0,0,24]),Buffer.from('ftypisom'),Buffer.alloc(64)])));await skills.receiveFile(t.w,c.id,c.lease,'video.jpg',body(Buffer.concat([Buffer.from([255,216,255]),Buffer.alloc(200),Buffer.from([255,217])])));
 return db.get('jobs',skills.complete(t.w,c.id,c.lease,{title:'ทดสอบ',duration:60,checks:[JSON.stringify({cover_contract:1,cover_seconds:.1,opening_verified:true})]}).job);}

for(const [primary,alt,A,B] of [['chatgpt','claude','ChatGPT','Claude'],['claude','chatgpt','Claude','ChatGPT']])test(`${A} used up: the next claim uses ${B}, same skill, length and voice, and the clip records who really made it`,async()=>{
 const t=setup(primary),job=t.order(),c=t.claim();assert.equal(c.ai_provider,primary);
 assert.equal(t.spent(c).quota_recorded,true);assert.match(t.row(job.id).step,new RegExp(`โควตา ${A} หมดถึง .*จะใช้ ${B} แทน`));
 const d=t.claim();assert.equal(d.id,job.id);assert.equal(d.ai_provider,alt);assert.equal(d.ai_switched_from,primary);
 for(const k of ['skill','seconds','voice','aspect','topic','channel'])assert.deepEqual(d[k],c[k],k);
 assert.match(t.row(job.id).step,new RegExp(`สลับจาก ${A} มา ${B} เพราะโควตาหมด`));assert.equal(db.get('skill_jobs',job.id).attempts,1,'a quota stop does not use up an attempt');
 const clip=await finish(t,d);assert.equal(clip.ai_provider,alt);assert.equal(clip.ai_switched_from,primary);assert.equal(clip.ai_switch_reason,'quota');
 assert.match(t.row(job.id).ai_switch_note,/เพราะโควตาหมด/);assert.equal(gpt.provider(),primary,'the owner choice is not rewritten');
});
test('both used up: nothing is handed out and the queue says which comes back first and when',()=>{
 const t=setup(),job=t.order(),a=t.claim();t.spent(a,{until:Date.parse('2027-01-26T06:10:00Z')>Date.now()?Date.now()+30*24*HOUR:0});const b=t.claim();assert.equal(b.ai_provider,'claude');const back=Date.now()+3*HOUR;t.spent(b,{until:back});
 for(let i=0;i<5;i++)assert.equal(t.claim(),null);
 const step=t.row(job.id).step;assert.ok(step.startsWith('โควตาหมดทั้งสองค่าย · รอ Claude ถึง '+quota.when(back)),step);assert.match(step,/ChatGPT ถึง/);assert.equal(db.get('skill_jobs',job.id).state,'queued');assert.equal(skills.overview(t.owner).ai_note,step);
});
test('the other one is not signed in: the job waits; a missing sign-in alone never switches',()=>{
 const t=setup(),job=t.order(),c=t.claim({chatgpt:true,claude:false});t.spent(c);
 assert.equal(t.claim({chatgpt:true,claude:false}),null);assert.match(t.row(job.id).step,/รอโควตา ChatGPT ถึง .*Claude ยังไม่ได้เข้าสู่ระบบ/);
 assert.equal(t.claim(both).ai_provider,'claude','signing in later is enough');
 const u=setup(),k=u.order();assert.equal(u.claim({chatgpt:false,claude:true}),null);assert.match(u.row(k.id).step,/รอเข้าสู่ระบบ ChatGPT/);
});
test('after the wait the chosen AI is used again, and choosing it by hand ends the wait early',()=>{
 const t=setup('claude');t.order();t.spent(t.claim());const c=t.claim();assert.equal(c.ai_provider,'chatgpt');skills.release(t.w,c.id,c.lease,{reason:'พัก'});
 expire(t.owner,'claude');const d=t.claim();assert.equal(d.ai_provider,'claude');assert.equal(d.ai_switched_from,null);t.spent(d);
 gpt.setProvider(t.owner,'claude');assert.equal(t.claim().ai_provider,'claude');
});
test('two parallel clips: one wait is recorded, both switch, and a late success does not erase the wait',async()=>{
 const t=setup();t.order();t.order({topic:'เรื่องที่สอง'});const a=t.claim(),b=t.claim();assert.notEqual(a.id,b.id);
 t.spent(a,{until:null});const first=quota.waiting(t.owner.id,'chatgpt');const known=Date.now()+5*HOUR;t.spent(b,{until:known});
 const w=quota.waiting(t.owner.id,'chatgpt');assert.equal(w.strikes,first.strikes);assert.equal(w.until,known,'the stated reset time wins over a guess');
 const c=t.claim(),d=t.claim();assert.deepEqual([c.ai_provider,d.ai_provider],['claude','claude']);assert.notEqual(c.id,d.id);
 quota.succeeded(t.owner.id,'chatgpt');assert.equal(quota.waiting(t.owner.id,'chatgpt').until,known);await finish(t,c);await finish(t,d);
});
test('any other error or a plain release keeps the same AI',()=>{
 const t=setup(),job=t.order(),c=t.claim();skills.workerFail(t.w,c.id,c.lease,{error:'วิดีโอไม่มีเสียง'});assert.equal(db.get('ai_quota',t.owner.id),null);skills.retry(t.owner,job.id);
 const d=t.claim();assert.equal(d.ai_provider,'chatgpt');assert.equal(skills.release(t.w,d.id,d.lease,{reason:'จำกัดความถี่'}).quota_recorded,undefined);assert.equal(t.claim().ai_provider,'chatgpt');
});
test('someone who does not own the ChatGPT plan is never switched to it; an older worker keeps the chosen AI',()=>{
 const t=setup('claude');t.order();t.spent(t.claim());db.put('users',{...t.owner,admin:false});assert.equal(t.claim(),null);db.put('users',t.owner);
 assert.equal(skills.claim(t.w,{skills:['stickman']}).ai_provider,'claude');
});
test('unknown reset times back off from 15 min to at most 6 h, and a stale reset cannot cause a fast loop',()=>{
 const id='u_backoff';let now=Date.now();const waits=[];for(let i=0;i<7;i++){const w=quota.exhausted(id,'claude',{},now);waits.push((w.until-now)/MIN);now=w.until+1;}
 assert.deepEqual(waits,[15,30,60,120,240,360,360]);const w=quota.exhausted(id,'claude',{until:now+MIN},now);assert.equal(w.until-now,6*HOUR);
 assert.equal((quota.exhausted('u_paid','claude',{paid:true},now).until-now)/MIN,60);assert.equal(quota.exhausted('u_far','claude',{until:now+400*24*HOUR},now).exact,false);
});

test('the channel page says which AI made the clip and that it switched because of quota',async()=>{
 const {groupClips}=await import('../src/categories.js'),t=setup(),ch={id:'c_quota',owner:t.owner.id,name:'ช่องทดสอบ',platform:'youtube',created:1};db.put('social_channels',ch);t.order();t.spent(t.claim());const clip=await finish(t,t.claim());db.put('jobs',{...clip,channel:ch.id});
 const v=groupClips(t.owner,ch.id).clips[0];assert.equal(v.id,clip.id);assert.deepEqual([v.ai_providers,v.ai_switched_from],[['claude'],'chatgpt']);
 const src=fs.readFileSync(new URL('../web/category.js',import.meta.url),'utf8'),fn=src.slice(src.indexOf('function providerBadge'),src.indexOf('function jobRow')),badge=Function('esc',fn+';return providerBadge')(String);
 assert.match(badge(v),/AI · Claude · สลับเพราะโควตา ChatGPT หมด/);assert.doesNotMatch(badge({...v,ai_switched_from:null}),/สลับ/);assert.match(badge({state:'queued',ai_switched_from:'chatgpt'}),/รอเลือกค่าย/);
});

/* ---- what the two CLIs really print (messages copied from past runs) ---- */
const NOW=Date.parse('2026-12-27T09:00:00Z'),clock=()=>NOW; // 16:00 in Bangkok
test('reset times are read in the zone the message means',()=>{
 const bkk='Asia/Bangkok',iso=s=>{const t=parseReset(s,NOW,bkk);return t&&new Date(t).toISOString();};
 assert.equal(iso('or try again at Jan 26th, 2027 1:10 PM.'),'2027-01-26T06:10:00.000Z');assert.equal(iso('try again at 5:11 PM.'),'2026-12-27T10:11:00.000Z');
 assert.equal(iso("5-hour limit · resets 1pm (Asia/Bangkok) · out of usage credits"),'2026-12-28T06:00:00.000Z');assert.equal(iso('resets Dec 30, 5pm (Asia/Bangkok)'),'2026-12-30T10:00:00.000Z');assert.equal(iso('resets Jan 2, 12am (Asia/Bangkok)'),'2027-01-01T17:00:00.000Z');
 assert.equal(iso('try again in 2 hours 5 minutes'),'2026-12-27T11:05:00.000Z');assert.equal(iso('usage limit reached|1798362694'),new Date(1798362694000).toISOString());assert.equal(iso('no time here'),null);
});
const feed=(p,...m)=>{const t=quotaTracker(p,clock);m.forEach(x=>t.feed(x));return t.result();};
test('only the CLI reporting a used-up plan counts as quota',()=>{
 const msg='You’ve hit your usage limit. To continue using Codex, start a free trial of Plus today (https://chatgpt.com/explore/plus), or try again at Jan 26th, 2027 1:10 PM.';
 const g=feed('chatgpt',{type:'error',message:msg},{type:'turn.failed',error:{message:msg}});assert.equal(g.exhausted,true);assert.ok(g.until>NOW+29*24*HOUR);
 const window={type:'rate_limit_event',rate_limit_info:{status:'rejected',resetsAt:NOW/1000+7200,rateLimitType:'five_hour'}};
 const c={type:'result',subtype:'success',is_error:true,api_error_status:429,api_error_type:'rate_limit_error',api_error:'usage_limit_reached',result:"You've hit your 5-hour limit · resets 1pm (Asia/Bangkok) · out of usage credits"};
 assert.deepEqual(feed('claude',c),{exhausted:true,paid:false,until:Date.parse('2026-12-28T06:00:00Z')});assert.equal(feed('claude',window,c).until,NOW+2*HOUR);
 // the same words inside a script, a tool result or a normal answer
 assert.equal(feed('chatgpt',{type:'item.completed',item:{type:'command_execution',command:'echo usage limit reached',aggregated_output:msg}}),null);
 assert.equal(feed('claude',{type:'assistant',message:{content:[{type:'text',text:c.result}]}},{type:'result',is_error:false,result:c.result}),null);
 assert.equal(feed('claude',{type:'rate_limit_event',rate_limit_info:{status:'allowed',resetsAt:1,rateLimitType:'five_hour',overageStatus:'rejected',isUsingOverage:false}}),null);
 for(const e of ['stream disconnected before completion','Failed to refresh token','API Error: 500'])assert.equal(feed('chatgpt',{type:'error',message:e}),null);
 assert.deepEqual(feed('claude',{type:'result',is_error:true,api_error_type:'rate_limit_error',result:'Too many requests'}),{throttled:true});
});
test('paid Claude credits count as a used-up plan, and billed API keys never reach the CLIs',()=>{
 const r=feed('claude',{type:'rate_limit_event',rate_limit_info:{status:'allowed_warning',resetsAt:1796083200,rateLimitType:'overage',overageStatus:'allowed_warning',isUsingOverage:false,overageInUse:true}});assert.equal(r.paid,true);assert.equal(r.until,null,'the credit reset is not the plan reset');
 assert.deepEqual(Object.keys(subscriptionEnv({PATH:'x',ANTHROPIC_API_KEY:'x',OPENAI_API_KEY:'x',CODEX_API_KEY:'x',CLAUDE_CODE_USE_BEDROCK:'1',CLAUDE_CODE_OAUTH_TOKEN:'x'})),['PATH','CLAUDE_CODE_OAUTH_TOKEN']);
});
