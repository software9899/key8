import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {defaults,validateConfig,dayKey} from '../src/optimizer/config.js';
import {readQuota} from '../src/optimizer/quota.js';
import {planStock} from '../src/optimizer/planner.js';
import {StudioClient} from '../src/optimizer/client.js';
process.env.DATA_DIR=fs.mkdtempSync(path.join(os.tmpdir(),'kang-optimizer-'));
process.env.CLAUDE_CLI='off';
const db=await import('../src/store.js'),store=await import('../src/automation/store.js'),engine=await import('../src/automation/engine.js'),social=await import('../src/social/index.js'),optimizer=await import('../src/optimizer/index.js');
const cfg=()=>validateConfig({}),now=Date.parse('2026-12-13T15:00:00Z');
const channel=(id,extra={})=>({id,name:id,coverage_days:0,stock:0,in_production:0,openRuns:0,todayQueued:0,todaySpent:0,settings:{enabled:true,mode:'prepare',content_type:'narration',buffer:8,daily_clips:4,daily_budget:100,reserve_per_clip:20},...extra});
const quota=()=>readQuota(cfg(),{ownerBudget:200,costs:[]},now);
function user(id){const u={id,admin:true};db.put('users',u);return u;}
function setup(u){const c=social.createChannels(u,{name:'Stock test '+u.id,platform:'youtube'})[0];engine.update(u,c.id,{enabled:true,mode:'prepare',art:true,consent:true,buffer:3,daily_clips:3,daily_budget:100,owner_daily_budget:200});return c;}
test.after(()=>fs.rmSync(process.env.DATA_DIR,{recursive:true,force:true}));
test('config defaults are disabled and dry; invalid budgets, targets, times rejected',()=>{
 assert.equal(cfg().enabled,false);assert.equal(cfg().dryRun,true);
 for(const bad of [{maxClipsPerRun:0},{enabled:true},{runAt:'25:00'},{safetyFloorPct:101},{quotaSource:'guess'},{targetChannels:['alien']},{timezone:'UTC'},{thresholds:{minRemainingPct:70,highRemainingPct:30}}])assert.throws(()=>validateConfig(bad));
 assert.equal(dayKey(Date.parse('2026-12-13T17:01:00Z')),'2026-12-14');
});
test('budget adapter uses actual or reserved cost, manual allowance is not provider tokens',()=>{
 const q=readQuota(cfg(),{ownerBudget:200,costs:[{day:dayKey(now),reserved:30,actual:0},{day:dayKey(now),reserved:50,actual:null},{day:'2000-01-01',reserved:999}]},now);
 assert.equal(q.remainingPct,75);assert.equal(q.remainingBudgetThb,150);assert.equal(q.basis,'configured_budget_not_provider_tokens');
 assert.equal(readQuota({...cfg(),quotaSource:'manual_cap',manualDailyBudgetThb:100},{ownerBudget:200,costs:[]},now).totalBudgetThb,100);
 assert.equal(readQuota({...cfg(),quotaSource:'provider_usage'},{ownerBudget:200,costs:[]},now).verified,false);
 assert.equal(readQuota({...cfg(),quotaSource:'provider_usage'},{ownerBudget:200,costs:[],snapshot:{verified:true,remainingPct:90,remainingBudgetThb:150,observedAt:now-3600000,resetAt:now+3600000}},now).verified,false);
});
test('planner allocates shared owner budget once including planning overhead and safety floor',()=>{
 const p=planStock(cfg(),quota(),[channel('a'),channel('b')]);
 assert.equal(p.totalClips,5);assert.equal(p.reserveThb,104);assert.ok(p.reserveThb<=150);
 const low=planStock(cfg(),{...quota(),remainingPct:24},[channel('a')]);assert.equal(low.allocations.length,0);
 assert.equal(planStock(cfg(),{...quota(),verified:false},[channel('a')]).reason,'quota_unverified');
 const mid=planStock(cfg(),{...quota(),remainingPct:50,remainingBudgetThb:100},[channel('a'),channel('b')]);assert.equal(mid.totalClips,2);
});
test('planner includes pending production and daily attempts, respects targets, skips auto mode/music',()=>{
 const c=channel('a',{stock:2,in_production:2,openRuns:4,settings:{...channel('x').settings,buffer:4}});
 assert.equal(planStock(cfg(),quota(),[c]).totalClips,0);
 assert.equal(planStock(cfg(),quota(),[channel('a',{todayQueued:4})]).totalClips,0);
 assert.equal(planStock(cfg(),quota(),[channel('a',{settings:{...c.settings,mode:'auto'}})]).totalClips,0);
 assert.equal(planStock({...cfg(),targetChannels:['b']},quota(),[channel('a'),channel('b')]).allocations[0].channel,'b');
 assert.equal(planStock(cfg(),quota(),[channel('a',{todaySpent:99})]).totalClips,0);
});
test('preflight checks AI, live non-revoked worker, stop, and owner access without queueing',()=>{
 const u=user('preflight');setup(u);const s=optimizer.snapshot(u);
 assert.ok(s.blockers.some(b=>b.includes('AI')));assert.ok(s.blockers.some(b=>b.includes('offline')));
 assert.throws(()=>optimizer.configure({id:'intruder'},{enabled:false}),/เจ้าของ/);
 assert.throws(()=>optimizer.configure(u,{enabled:true,runAt:'21:00'}),/ยืนยัน/);
 engine.stopAll(u,true);assert.ok(optimizer.snapshot(u).blockers.some(b=>b.includes('หยุด')));
});
test('dry run and failed readiness never call production or claim the daily execution',async()=>{
 const u=user('dry'),initial={config:{...cfg(),dryRun:false},day:dayKey(),quota:quota(),channels:[],blockers:[],plan:planStock(cfg(),quota(),[channel('a')])};let calls=0;
 const deps={snapshot:()=>initial,prepare:async()=>{calls++;return[];}};
 const r=await optimizer.runOptimizer(u,{dryRun:true},deps);assert.equal(r.state,'preview');assert.equal(calls,0);assert.equal(store.list('optimizer_executions',u.id).length,0);
 const blocked=await optimizer.runOptimizer(u,{dryRun:false,confirmed:true},{...deps,snapshot:()=>({...initial,blockers:['offline']})});assert.equal(blocked.state,'blocked');assert.equal(calls,0);
});
test('concurrent real runs enqueue once and a failed attempt cannot silently replay',async()=>{
 const u=user('concurrent'),initial={config:{...cfg(),dryRun:false},day:dayKey(),quota:quota(),blockers:[],plan:{allocations:[{channel:'a',count:1,reserveThb:22}],reserveThb:22,remainingBudgetThb:128}};let calls=0,release;
 const gate=new Promise(r=>release=r),deps={snapshot:()=>initial,prepare:async()=>{calls++;await gate;return[{id:'run_one'}];}};
 const first=optimizer.runOptimizer(u,{dryRun:false,confirmed:true},deps);
 const second=await optimizer.runOptimizer(u,{dryRun:false,confirmed:true},deps);assert.equal(second.reason,'already_attempted_today');release();assert.equal((await first).state,'completed');assert.equal(calls,1);
 const u2=user('failed');const failure=await optimizer.runOptimizer(u2,{dryRun:false,confirmed:true},{snapshot:()=>initial,prepare:async()=>{throw Error('provider failed');}});assert.equal(failure.state,'needs_attention');
 assert.equal((await optimizer.runOptimizer(u2,{dryRun:false,confirmed:true},deps)).reason,'already_attempted_today');
});
test('stock preparation keeps channel settings, enforces budget/buffer and always requires human approval',async()=>{
 const u=user('stock'),c=setup(u);
 const args={count:1,topics:['ทำไมเรามองเห็นสีรุ้งหลังฝนตก'],visualMode:'kit',optimizerDay:dayKey(),maxReservation:22,ownerCostCeiling:150};
 const runs=await engine.prepareStock(u,c.id,args),r=runs[0];assert.equal(r.stock_only,true);assert.equal(r.settings_snapshot.art,false);assert.equal(engine.settings(u,c.id).art,true);
 assert.equal(r.visual_style,'stickman');assert.equal(r.settings_snapshot.mode,'prepare');
 const again=await engine.prepareStock(u,c.id,args);assert.equal(again[0].id,r.id);assert.equal(store.list('runs',u.id).length,1);
 store.put('settings',{...store.get('settings',c.id),mode:'auto'});store.put('runs',{...r,state:'ready',approved:null});
 await engine.tick({stockOnly:true});assert.equal(db.list('social_posts',p=>p.owner===u.id).length,0);
 const c2=setup(u);await assert.rejects(engine.prepareStock(u,c2.id,{...args,topics:['ทำไมดาวบางดวงสว่างกว่าดาวอื่น'],ownerCostCeiling:10}),/งบ/);
 const c3=setup(u);await assert.rejects(engine.prepareStock(u,c3.id,{...args,count:4,topics:['a','b','c','d']}),/รายวัน/);
});
test('pause disables schedule and restores dry mode; scheduled rounds run at most once per Bangkok day',async()=>{
 const u=user('scheduled');setup(u);optimizer.configure(u,{enabled:true,dryRun:true,runAt:'00:00',consent:true});
 await optimizer.tick();await optimizer.tick();assert.equal(store.list('optimizer_schedule_days',u.id).length,1);assert.equal(store.list('optimizer_reports',u.id).length,1);
 optimizer.configure(u,{enabled:false,dryRun:true});assert.equal(optimizer.settings(u).enabled,false);
});
test('client stops on 401 without retry and does not echo secret-bearing provider errors',async()=>{
 let calls=0;const client=new StudioClient({apiKey:'secret-fixture',fetchImpl:async()=>{calls++;return new Response('secret-fixture',{status:401});}});
 await assert.rejects(client.getDashboard(2026),e=>e.status===401&&!e.message.includes('secret-fixture'));assert.equal(calls,1);
 assert.throws(()=>new StudioClient({baseUrl:'http://remote.example'}));assert.throws(()=>new StudioClient({baseUrl:'https://user:secret@example.com'}));
 assert.throws(()=>client.prepareClips('sc_test',1),/validated/);
});
