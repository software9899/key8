import * as db from '../store.js';
import * as store from '../automation/store.js';
import * as engine from '../automation/engine.js';
import {dashboard} from '../automation/dashboard.js';
import {canAskClaude} from '../script.js';
import {defaults,validateConfig,dayKey} from './config.js';
import {readQuota,spent} from './quota.js';
import {planStock} from './planner.js';
export const settings=user=>({...defaults,...store.get('optimizer_settings',user.id),thresholds:{...defaults.thresholds,...store.get('optimizer_settings',user.id)?.thresholds}});
export function configure(user,body){
 engine.ownerOnly(user);
 const {consent,...patch}=body;
 const previous=settings(user),config=validateConfig(patch,previous);
 if((config.enabled||!config.dryRun)&&consent!==true)throw Object.assign(Error('ยืนยันขอบเขตและงบก่อนเปิดผลิตจริงหรือตั้งเวลา'),{status:400});
 if(Array.isArray(config.targetChannels))for(const id of config.targetChannels)engine.settings(user,id);
 return store.put('optimizer_settings',{...config,id:user.id,owner:user.id,updated:Date.now()});
}
export function snapshot(user,now=Date.now()){
 const config=settings(user),day=dayKey(now),runs=store.list('runs',user.id),costs=store.list('costs',user.id),global=engine.globalState(user);
 let quota=readQuota(config,{ownerBudget:global.daily_budget||0,costs,snapshot:store.get('optimizer_provider_quota',user.id)},now);
 if(!quota.verified&&config.unverifiedPolicy==='budget_only')quota={...readQuota({...config,quotaSource:'budget_api'},{ownerBudget:global.daily_budget||0,costs},now),source:'budget_fallback',note:'ไม่ทราบโควตาบัญชี AI ใช้เฉพาะงบที่กำหนดในระบบ'};
 const channels=dashboard(user,Number(day.slice(0,4)),now).channels.map(c=>({...c,settings:engine.settings(user,c.id),openRuns:runs.filter(r=>r.channel===c.id&&!['published','cancelled','failed'].includes(r.state)).length,todayQueued:runs.filter(r=>r.channel===c.id&&dayKey(r.created)===day).length,todaySpent:spent(costs.filter(e=>e.channel===c.id&&e.day===day))}));
 const blockers=[];
 if(global.stopped)blockers.push('เจ้าของหยุดระบบอยู่');
 if(!canAskClaude())blockers.push('สถานะ AI ของเซิร์ฟเวอร์ยังเป็น false (/api/version)');
 if(!canAskClaude(user))blockers.push('AI ของเจ้าของยังไม่พร้อม เชื่อมบัญชีที่ /studio');
 if(!engine.workers(user).some(w=>w.online&&!w.revoked))blockers.push('เครื่องผลิต offline เปิด worker ที่ /automation');
 if(!quota.verified)blockers.push('ไม่มีข้อมูลโควตาหรืองบที่ตรวจสอบได้');
 return {config,day,quota,channels,blockers,plan:planStock(config,quota,channels)};
}
const safeError=e=>e?.status===401?'สิทธิ์หมดอายุ (401) กรุณาเข้าสู่ระบบใหม่':String(e?.message||'Optimizer failed').replace(/\b(?:EAA|IG|sk-)[A-Za-z0-9_-]{10,}/g,'[redacted]').slice(0,400);
export function status(user){engine.ownerOnly(user);return {config:settings(user),preview:snapshot(user),reports:store.list('optimizer_reports',user.id).slice(-30).reverse(),executions:store.list('optimizer_executions',user.id).slice(-7).reverse()};}
function report(user,result){const record=store.put('optimizer_reports',{...result,id:store.id('optreport'),owner:user.id,created:Date.now()});for(const old of store.list('optimizer_reports',user.id).slice(0,-60))store.remove('optimizer_reports',old.id);return record;}
export async function runOptimizer(user,{dryRun=true,confirmed=false}={},deps={}){
 engine.ownerOnly(user);
 const inspect=deps.snapshot||snapshot,prepare=deps.prepare||engine.prepareStock;
 const initial=inspect(user),dry=dryRun!==false||initial.config.dryRun;
 if(!dry&&!confirmed)throw Object.assign(Error('ยืนยันผลิตเข้าสต็อกก่อนรันจริง'),{status:400});
 const result={day:initial.day,dryRun:dry,quotaBefore:initial.quota,plan:initial.plan,queued:[],blockers:initial.blockers};
 if(initial.blockers.length)return report(user,{...result,state:'blocked'});
 if(!initial.plan.allocations.length)return report(user,{...result,state:'skipped'});
 if(dry)return report(user,{...result,state:'preview'});
 const key=user.id+'_'+initial.day;
 const claimed=store.transaction(()=>{
  if(store.get('optimizer_executions',key))return false;
  store.put('optimizer_executions',{id:key,owner:user.id,day:initial.day,state:'running',created:Date.now(),queued:[]});return true;
 });
 if(!claimed)return report(user,{...result,state:'skipped',reason:'already_attempted_today'});
 try{
  for(const allocation of initial.plan.allocations){
   const current=inspect(user);
   if(current.blockers.length)throw Error(current.blockers.join(' · '));
   if(current.config.dryRun||current.config.updated!==initial.config.updated)throw Error('การตั้งค่าเปลี่ยนหรือเจ้าของหยุดเติมคิวแล้ว');
   if(current.day!==initial.day)throw Error('วันงบเปลี่ยนแล้ว หยุดเติมคิวรอบนี้');
   // Re-plan after every channel; another client may have consumed stock or budget.
   const fresh=current.plan.allocations.find(a=>a.channel===allocation.channel);
   if(!fresh)continue;
   const count=Math.min(allocation.count,fresh.count),amount=Math.min(allocation.reserveThb,fresh.reserveThb);
   const runs=await prepare(user,allocation.channel,{count,topics:[],visualMode:initial.config.economyVisualMode,optimizerDay:initial.day,optimizerConfigVersion:initial.config.updated||0,maxReservation:amount,ownerCostCeiling:current.quota.usedBudgetThb+current.plan.reserveThb+current.plan.remainingBudgetThb});
   result.queued.push({channel:allocation.channel,count:runs.length,runs:runs.map(r=>r.id),visualMode:initial.config.economyVisualMode});
   store.put('optimizer_executions',{...store.get('optimizer_executions',key),queued:result.queued});
  }
  result.state='completed';
 }catch(e){result.state='needs_attention';result.error=safeError(e);}
 result.quotaAfter=inspect(user).quota;
 store.put('optimizer_executions',{...store.get('optimizer_executions',key),state:result.state,finished:Date.now(),error:result.error||null,queued:result.queued});
 return report(user,result);
}
export async function prepareChannel(user,id,body){
 engine.ownerOnly(user);const state=snapshot(user);
 if(state.config.dryRun||body.confirmed!==true)throw Object.assign(Error('ปิดโหมดจำลองและยืนยันผลิตก่อน'),{status:409});
 if(state.blockers.length)throw Object.assign(Error(state.blockers.join(' · ')),{status:409});
 const allocation=state.plan.allocations.find(a=>a.channel===id);
 if(!allocation||!Number.isInteger(body.count)||body.count<1||body.count>allocation.count)throw Object.assign(Error('จำนวนคลิปเกินแผนที่ตรวจแล้ว'),{status:409});
 return engine.prepareStock(user,id,{count:body.count,topics:body.topics||[],visualMode:state.config.economyVisualMode,optimizerDay:state.day,optimizerConfigVersion:state.config.updated||0,maxReservation:allocation.reserveThb,ownerCostCeiling:state.quota.usedBudgetThb+state.plan.reserveThb+state.plan.remainingBudgetThb});
}
let ticking=false;
export async function tick(now=Date.now()){
 if(ticking)return;ticking=true;
 try{for(const saved of store.list('optimizer_settings')){
  if(!saved.enabled||!saved.runAt)continue;
  const local=new Date(now+7*3600000).toISOString(),day=local.slice(0,10);
  if(local.slice(11,16)<saved.runAt)continue;
  const key=saved.owner+'_'+day,claimed=store.transaction(()=>{if(store.get('optimizer_schedule_days',key))return false;store.put('optimizer_schedule_days',{id:key,owner:saved.owner,day,created:now});return true;});
  if(!claimed)continue;
  const user=db.get('users',saved.owner);if(!user)continue;
  try{await runOptimizer(user,{dryRun:saved.dryRun,confirmed:true});}catch(e){report(user,{day,state:'needs_attention',error:safeError(e),dryRun:saved.dryRun});}
 }}finally{ticking=false;}
}
