export function planStock(config,quota,channels){
 if(!quota.verified||!Number.isFinite(quota.remainingPct))return {allocations:[],reason:'quota_unverified',remainingBudgetThb:0};
 if(quota.remainingPct<config.thresholds.minRemainingPct)return {allocations:[],reason:'quota_below_threshold',remainingBudgetThb:quota.remainingBudgetThb};
 // Preserve a percentage of BOTH the configured daily budget and provider quota.
 const budgetFloor=quota.totalBudgetThb*config.safetyFloorPct/100;
 let available=Math.max(0,quota.remainingBudgetThb-budgetFloor);
 if(quota.basis==='verified_provider_snapshot')available=Math.min(available,quota.remainingBudgetThb*Math.max(0,quota.remainingPct-config.safetyFloorPct)/Math.max(1,quota.remainingPct));
 let left=Math.min(config.maxClipsPerRun,quota.remainingPct>config.thresholds.highRemainingPct?5:2);
 const explicit=Array.isArray(config.targetChannels)?config.targetChannels:null;
 const ordered=channels.filter(c=>!explicit||explicit.includes(c.id)).sort((a,b)=>((a.coverage_days??Infinity)-(b.coverage_days??Infinity))||(explicit?explicit.indexOf(a.id)-explicit.indexOf(b.id):0)||a.id.localeCompare(b.id));
 const allocations=[],skipped=[];
 for(const c of ordered){
  const s=c.settings;
  if(!s.enabled||!['prepare','review'].includes(s.mode)||s.content_type?.startsWith('music_')){skipped.push({channel:c.id,reason:'channel_disabled_auto_or_music'});continue;}
  const unit=s.reserve_per_clip,overhead=Math.max(1,unit*.1);
  const stock=Math.max(c.stock+c.in_production,c.openRuns);
  const gap=Math.max(0,s.buffer-stock),daily=Math.max(0,s.daily_clips-c.todayQueued),budget=Math.max(0,s.daily_budget-c.todaySpent);
  const count=Math.max(0,Math.min(left,gap,daily,14-c.openRuns,Math.floor((budget-overhead)/unit),Math.floor((available-overhead)/unit)));
  if(!count){skipped.push({channel:c.id,reason:'stock_daily_or_budget_limit'});continue;}
  const reserveThb=count*unit+overhead;
  allocations.push({channel:c.id,name:c.name,count,stockGap:gap,dailyRemaining:daily,reserveThb,visualMode:config.economyVisualMode});
  left-=count;available-=reserveThb;
 }
 return {allocations,skipped,reason:allocations.length?'ready':'no_capacity',remainingBudgetThb:available,totalClips:allocations.reduce((n,a)=>n+a.count,0),reserveThb:allocations.reduce((n,a)=>n+a.reserveThb,0)};
}
