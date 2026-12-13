import {dayKey} from './config.js';
export const spent=entries=>entries.reduce((n,e)=>n+Math.max(0,Number(e.actual??e.reserved)||0),0);
export function readQuota(config,{ownerBudget,costs,snapshot},now=Date.now()){
 const used=spent(costs.filter(c=>c.day===dayKey(now)));
 const cap=config.quotaSource==='manual_cap'?Math.min(ownerBudget,config.manualDailyBudgetThb??0):ownerBudget;
 const resetAt=Date.parse(dayKey(now)+'T00:00:00+07:00')+86400000;
 const budget={remainingPct:cap>0?Math.max(0,100*(cap-used)/cap):0,remainingBudgetThb:Math.max(0,cap-used),totalBudgetThb:cap,resetAt,source:config.quotaSource,verified:cap>0,basis:'configured_budget_not_provider_tokens',usedBudgetThb:used};
 if(config.quotaSource!=='provider_usage')return budget;
 const valid=snapshot&&snapshot.verified===true&&Number.isFinite(snapshot.remainingPct)&&snapshot.remainingPct>=0&&snapshot.remainingPct<=100&&Number.isFinite(snapshot.remainingBudgetThb)&&snapshot.remainingBudgetThb>=0&&Number.isFinite(snapshot.observedAt)&&snapshot.observedAt<=now&&now-snapshot.observedAt<=15*60000&&Number.isFinite(snapshot.resetAt)&&snapshot.resetAt>now;
 if(!valid)return {...budget,remainingPct:null,remainingBudgetThb:0,verified:false,basis:'provider_quota_unavailable'};
 return {...budget,remainingPct:snapshot.remainingPct,remainingBudgetThb:Math.min(budget.remainingBudgetThb,snapshot.remainingBudgetThb),resetAt:snapshot.resetAt,verified:true,basis:'verified_provider_snapshot'};
}
