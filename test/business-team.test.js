import fs from 'node:fs';import assert from 'node:assert/strict';
let records=new Map(),serial=0,dbRows=new Map(),calls=0,failRole=null,blocked=null,priorityUpdates=[];
const user={id:'owner'},other={id:'intruder'};
const store={id:p=>p+'_'+(++serial),get:(k,id)=>records.get(k+':'+id)||null,put:(k,v)=>{records.set(k+':'+v.id,structuredClone(v));return v;},list:(k,o)=>[...records.entries()].filter(([key,v])=>key.startsWith(k+':')&&(o===undefined||v.owner===o)).map(([,v])=>structuredClone(v))};
const db={get:(k,id)=>dbRows.get(k+':'+id)||null,list:(k,p=()=>true)=>[...dbRows.entries()].filter(([key,v])=>key.startsWith(k+':')&&p(v)).map(([,v])=>v)};
const put=(k,v)=>dbRows.set(k+':'+v.id,v);
put('users',user);put('users',other);put('social_channels',{id:'c',owner:'owner',name:'Finance',platform:'facebook'});put('social_channels',{id:'foreign',owner:'intruder',name:'Private'});
globalThis.teamMocks={strategy:()=>({status:"draft",vision:"Test direction"}),mountWorkspace:()=>{},db,store,ownerOnly:u=>{if(u?.id!=='owner')throw Object.assign(Error('forbidden'),{status:403});},workerAuth:()=>{},report:()=>({channels:[{id:'c',name:'Finance',platform:'facebook'}],analyses:[],periods:[],latest:{},coverage:{},method:'snapshot'}),askClaude:async()=>'',chatgpt:{provider:()=> 'chatgpt',active:()=>true,ask:async prompt=>{calls++;if(blocked)await blocked;if(failRole&&prompt.includes('คุณคือ '+failRole))throw Error('quota');return {text:prompt.includes('คุณคือ Product Manager')?JSON.stringify({summary:'test',priority_updates:priorityUpdates,work_plan:globalThis.teamMocks.workPlan(user).tasks,features:[{title:'Useful feature',problem:'Friction',spec:'Show progress',acceptance:['Shows actual state'],hypothesis:'reduce time',metric:'views',target_percent:10}]}):'ข้อค้นพบพร้อมหลักฐาน',usage:{input_tokens:10,output_tokens:5}};}},measureUsage:()=>({total_tokens:15,thb:null})};
let planSource=fs.readFileSync(new URL('../src/business-plan.js',import.meta.url),'utf8').replace(/import \* as (db|store) from [^;]+;/g,(_,n)=>`const ${n}=globalThis.teamMocks.${n};`);
const planning=await import('data:text/javascript;base64,'+Buffer.from(planSource).toString('base64'));Object.assign(globalThis.teamMocks,planning);
Object.assign(globalThis.teamMocks,await import('../src/business-roles.js'),{getBrand:()=>({name:'Test Business'})});
let source=fs.readFileSync(new URL('../src/business-team.js',import.meta.url),'utf8');source=source.replace(/import \* as (db|store|chatgpt) from [^;]+;/g,(_,n)=>`const ${n}=globalThis.teamMocks.${n};`).replace(/import \{([^}]+)\} from [^;]+;/g,(m,n)=>n==='compare'?m:`const {${n}}=globalThis.teamMocks;`);
const learning=fs.readFileSync(new URL('../src/automation/learning.js',import.meta.url),'utf8');const compareSource=learning.slice(learning.indexOf('const median='),learning.indexOf('export function analysis'));
source=source.replace(/import \{compare\}[^;]+;/,compareSource);
const mod=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const settle=async id=>{for(let i=0;i<200;i++){await new Promise(r=>setImmediate(r));if(store.get('team_runs',id)?.state!=='running')return;}throw Error('Pipeline stalled');};
assert.throws(()=>mod.overview(other),/forbidden/);assert.throws(()=>mod.parseProduct('not json'));assert.throws(()=>mod.parseProduct('{"summary":"x","features":[{}]}'));
const r=mod.start(user,{goal:'test business',channel:'c'});assert.throws(()=>mod.start(user,{goal:'duplicate'}),e=>e.status===409);await settle(r.id);
assert.equal(store.get('team_runs',r.id).state,'done');assert.equal(calls,5);assert.equal(store.get('team_runs',r.id).steps.length,5);assert.equal(store.list('team_features','owner').length,1);
console.log('PASS sequential 5-agent handoff, persisted outputs, usage, schema, ownership, duplicate start');
const f=store.list('team_features','owner')[0];assert.equal(mod.buildClaim({id:'w',owner:'owner'}),null);
mod.featureAction(user,f.id,{action:'develop'});const job=mod.buildClaim({id:'w',owner:'owner'});assert.equal(job.id,f.id);assert.equal(mod.buildClaim({id:'w2',owner:'owner'}),null);
assert.throws(()=>mod.buildUpdate({id:'w2',owner:'owner'},job.id,job.lease,{action:'heartbeat'}),e=>e.status===409);
mod.buildUpdate({id:'w',owner:'owner'},job.id,job.lease,{action:'done',patch:'diff --git a/web/a.js b/web/a.js\n',changed_files:['web/a.js'],qa:{passed:false,checks:[]}});
assert.throws(()=>mod.featureAction(user,f.id,{action:'deployed',revision:'release-1',url:'https://example.com'}));
assert(!('patch' in mod.overview(user).features[0]));assert(!('lease_hash' in mod.overview(user).features[0]));
console.log('PASS development approval, single build lease, wrong worker rejected, failed QA blocks deploy, safe overview');
failRole='Marketing / กลยุทธ์';const failed=mod.start(user,{goal:'failure scenario'});await settle(failed.id);assert.equal(store.get('team_runs',failed.id).state,'error');const before=calls;failRole=null;mod.resume(user,failed.id);await settle(failed.id);assert.equal(calls-before,3);assert.equal(store.get('team_runs',failed.id).state,'done');
let unblock;blocked=new Promise(r=>{unblock=r;});const stopped=mod.start(user,{goal:'stop scenario'});mod.stop(user,stopped.id);unblock();blocked=null;await settle(stopped.id);await new Promise(r=>setImmediate(r));assert.equal(store.get('team_runs',stopped.id).state,'stopped');assert.equal(store.get('team_runs',stopped.id).steps.length,1);
console.log('PASS resume skips completed agents, stop prevents next handoff');
const now=Date.now(),DAY=86400000;
for(let i=0;i<12;i++){const t=now-6*DAY-i*1000;put('social_posts',{id:'old'+i,owner:'owner',channel:'c',state:'published',published_at:t});store.put('metrics',{id:'m'+i,owner:'owner',channel:'c',post:'old'+i,collected_at:t+72*3600000,metrics:{views:100}});}
const exp=mod.experiment(user,{channel:'c',hypothesis:'Change one variable',days:7});assert.equal(exp.control.values.length,12);
for(let i=0;i<12;i++){const t=exp.start+DAY+i*1000;put('social_posts',{id:'new'+i,owner:'owner',channel:'c',state:'published',published_at:t});store.put('metrics',{id:'n'+i,owner:'owner',channel:'c',post:'new'+i,collected_at:t+72*3600000,metrics:{views:150}});}
assert.equal(mod.evaluate(user,exp.id,exp.start+2*DAY).state,'collecting');const evaluated=mod.evaluate(user,exp.id,exp.ready_at+1);assert.equal(evaluated.state,'promote');assert.equal(evaluated.result.lift,.5);
const invalidAge=mod.cohort([{id:'p',published_at:1000}],[{post:'p',collected_at:1000+24*3600000,metrics:{views:500}}],'views',0,2000,now);assert.deepEqual(invalidAge.values,[]);
const zero=mod.cohort([{id:'p',published_at:1000}],[{post:'p',collected_at:1000+72*3600000,metrics:{views:0}}],'views',0,2000,now);assert.deepEqual(zero.values,[0]);
const missing=mod.experiment(user,{channel:'c',hypothesis:'Missing likes',metric:'likes'});assert.equal(mod.evaluate(user,missing.id,missing.ready_at+1).state,'insufficient');
console.log('PASS frozen baseline, same-age cohorts, delayed evaluation, +50% lift, true zero, missing data');


// Monitor: no model calls when disabled, stable facts are cached despite timestamps.
const fs1={generated_at:1,coverage:{last:1},periods:[{as_of:1}],clips:[],production:{queued:0}},fs2={...fs1,generated_at:2,coverage:{last:2},periods:[{as_of:2}]};
assert.equal(mod.fingerprintOf(fs1,'goal'),mod.fingerprintOf(fs2,'goal'));
assert.notEqual(mod.fingerprintOf(fs1,'goal'),mod.fingerprintOf({...fs1,production:{queued:1}},'goal'));
records.clear();calls=0;
mod.settings(user,{enabled:false,goal:'continuous team',interval_hours:6});await mod.tick();assert.equal(calls,0);
mod.settings(user,{enabled:true,goal:'continuous team',interval_hours:6});await mod.tick();let auto=store.list('team_runs','owner')[0];await settle(auto.id);assert.equal(calls,5);assert.equal(auto.trigger,'automatic');
let cfg=store.get('team_settings','owner');store.put('team_settings',{...cfg,next_at:0});await mod.tick();auto=store.list('team_runs','owner').at(-1);if(auto.state==='running')await settle(auto.id);
// The first subsequent pass sees newly proposed feature state. Once stable, there is no call again.
cfg=store.get('team_settings','owner');store.put('team_settings',{...cfg,next_at:0});const stableCalls=calls;await mod.tick();assert.equal(calls,stableCalls);assert.equal(store.get('team_settings','owner').monitor_state,'unchanged');
console.log('PASS disabled monitor, automatic run, timestamp-insensitive cache, no repeated AI for unchanged facts');
let inbox=mod.brief(user).approvals;assert(inbox.some(i=>i.kind==='develop'));const item=inbox.find(i=>i.kind==='develop');
assert.throws(()=>mod.decide(other,{id:item.id,version:item.version,decision:'approve'}),/forbidden/);
assert.throws(()=>mod.decide(user,{id:item.id,version:item.version-1,decision:'approve'}),e=>e.status===409);
mod.decide(user,{id:item.id,version:item.version,decision:'approve'});assert.equal(store.get('team_features',item.ref).state,'build_queued');assert.equal(mod.decide(user,{id:item.id,version:item.version,decision:'approve'}).already_decided,true);assert(!mod.brief(user).approvals.some(i=>i.id===item.id));
console.log('PASS real approval queues work, duplicate approval is idempotent, stale and cross-owner approval rejected');
store.put('team_runs',{id:'budget',owner:'owner',state:'done',steps:Array.from({length:20},()=>({started:Date.now(),state:'done'})),updated:Date.now()});cfg=store.get('team_settings','owner');store.put('team_settings',{...cfg,next_at:0});const capCalls=calls;await mod.tick();assert.equal(calls,capCalls);assert.equal(store.get('team_settings','owner').monitor_state,'budget_wait');
console.log('PASS automatic rolling 24-hour step budget');
records.delete('team_runs:budget');
store.put('team_runs',{id:'crashed',owner:'owner',state:'running',provider:'chatgpt',goal:'recover me',facts:{clips:[]},steps:[{role:'executive',state:'done',text:'existing',started:Date.now()},{role:'analyst',state:'running',started:Date.now()}],updated:Date.now()});
await mod.tick();await settle('crashed');assert.equal(store.get('team_runs','crashed').state,'done');assert.equal(store.get('team_runs','crashed').auto_resumes,1);assert.equal(store.get('team_runs','crashed').steps[1].state,'interrupted');
console.log('PASS restart recovery preserves completed output and marks orphaned steps');
store.put('team_runs',{id:'evidence',owner:'owner',state:'done',steps:[],updated:Date.now()+1000,facts:{clips:[{id:'p0',metrics:{views:0},warnings:['missing shares'],published_at:Date.now()-4*DAY}]}});
let help=mod.brief(user).help.find(h=>h.kind==='evidence');assert(help);mod.assist(user,help.key,{note:'ตรวจ Facebook แล้วพบ views 0 จริง ณ เวลาเดียวกัน'});assert(!mod.brief(user).help.some(h=>h.key===help.key));assert.equal(store.get('team_settings','owner').monitor_state,'owner_replied');assert(mod.facts(user).owner_notes.length>0);
console.log('PASS evidence request, owner reply persisted and passed into next analysis');


records.clear();calls=0;priorityUpdates=[];
mod.settings(user,{enabled:true,interval_hours:6,goal:'Owner priorities first'});
const priority=mod.savePriority(user,null,{title:'เพิ่มผลตอบรับโดยคุมต้นทุน',detail:'อยากรู้ว่าควรปรับขั้นตอนไหนก่อน',importance:'high'});
assert.equal(priority.state,'queued');assert.equal(mod.facts(user).owner_priorities[0].id,priority.id);assert(store.get('team_settings','owner').next_at<=Date.now());
assert.throws(()=>mod.savePriority(other,priority.id,{title:'overwrite'}),/forbidden/);
assert.throws(()=>mod.savePriority(user,priority.id,{title:'stale',version:0}),e=>e.status===409);
priorityUpdates=[{id:priority.id,summary:'ตรวจข้อมูลก่อนเพิ่มการผลิต',next_step:'ตรวจยอดที่อายุคลิปเท่ากัน',needs_owner_input:true,question:'ต้องการวัดช่องไหนก่อน?'}];
let pr=mod.start(user,{goal:'Review my priority'});await settle(pr.id);assert.equal(store.get('team_priorities',priority.id).state,'needs_info');assert.equal(store.get('team_priorities',priority.id).response.question,'ต้องการวัดช่องไหนก่อน?');
console.log('PASS owner priorities enter model facts, version protection, persisted agent answer and follow-up question');
let hold;blocked=new Promise(r=>{hold=r;});pr=mod.start(user,{goal:'Snapshot before owner edit'});
mod.savePriority(user,priority.id,{title:'มุ่งเน้น Instagram',detail:'อยากเทียบผลใน Instagram ก่อน',importance:'high',version:1});hold();blocked=null;await settle(pr.id);
assert.equal(store.get('team_priorities',priority.id).version,2);assert.equal(store.get('team_priorities',priority.id).state,'queued');assert.equal(store.get('team_priorities',priority.id).response,null);assert(store.get('team_priority_versions',priority.id+'_v1'));
priorityUpdates=[];pr=mod.start(user,{goal:'Missing priority answer'});await settle(pr.id);assert.equal(store.get('team_runs',pr.id).state,'error');assert.equal(store.get('team_priorities',priority.id).state,'queued');mod.stop(user,pr.id);
mod.savePriority(user,priority.id,{action:'close',version:2});assert.equal(mod.priorities(user)[0].state,'closed');assert.equal(mod.facts(user).owner_priorities.length,0);
console.log('PASS stale AI cannot overwrite edited priority, missing answers fail visibly, only owner closes, history preserved');
for(let i=0;i<10;i++)mod.savePriority(user,null,{title:'Owner topic '+i,detail:'Business context'});assert.throws(()=>mod.savePriority(user,null,{title:'Eleventh topic'}));
console.log('PASS active topic bound');

const tasks=planning.workPlan(user).tasks;
assert.throws(()=>planning.validateTasks(tasks.filter(t=>t.horizon!=='year')));
planning.savePlan(user,{id:'plan-test'},planning.validateTasks(tasks));
const wp=planning.workPlan(user);assert.equal(wp.source,'ai');assert.equal(wp.cost.thb,null);
assert.throws(()=>planning.updateTask(other,wp.plan_id,wp.tasks[0].id,{version:wp.tasks[0].version,state:'done',evidence:'proof'}),e=>e.status===404);
assert.throws(()=>planning.updateTask(user,wp.plan_id,wp.tasks[0].id,{version:wp.tasks[0].version,state:'done',evidence:''}));
planning.updateTask(user,wp.plan_id,wp.tasks[0].id,{version:wp.tasks[0].version,state:'done',evidence:'Verified post ID: real-1'});
assert.throws(()=>planning.updateTask(user,wp.plan_id,wp.tasks[0].id,{version:wp.tasks[0].version,state:'doing'}),e=>e.status===409);
assert.equal(planning.workPlan(user).tasks[0].state,'done');
put('social_groups',{id:'group',owner:'owner',name:'Finance'});put('social_channels',{id:'c',owner:'owner',group_id:'group',credentials:'DO-NOT-EXPOSE',token:{valid:true,source:'error'}});
assert.equal(planning.readiness(user).connected_groups,1);assert.equal(planning.readiness(user).candidates[0].verified,0);assert(!JSON.stringify(planning.readiness(user)).includes('DO-NOT-EXPOSE'));
console.log('PASS work plan horizons, honest unknown costs, task evidence, stale updates, ownership, readiness and secret exclusion');

assert.deepEqual(planning.period('week',Date.parse('2026-11-29T18:00:00Z')),{start:'2026-11-30',end:'2026-12-06',timezone:'Asia/Bangkok'});
planning.savePlan(user,{id:'plan-next'},planning.validateTasks(tasks));assert.equal(planning.workPlan(user).tasks[0].state,'done');assert.equal(planning.workPlan(user).open_previous.some(t=>t.id===wp.tasks[0].id),false);

assert.equal(mod.ROLES.length,7);assert(mod.ROLES.every(r=>r.contract?.authority&&r.contract?.boundary&&r.contract?.deliverable));assert.equal(mod.overview(user).proposed_roles.length,4);
