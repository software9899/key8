export const defaults={enabled:false,dryRun:true,timezone:'Asia/Bangkok',runAt:null,quotaSource:'budget_api',thresholds:{minRemainingPct:25,highRemainingPct:50},safetyFloorPct:25,maxClipsPerRun:5,economyVisualMode:'kit',targetChannels:'auto_by_lowest_stock',manualDailyBudgetThb:null,unverifiedPolicy:'stop'};
const bad=message=>{throw Object.assign(Error(message),{status:400});};
export function validateConfig(input={},previous=defaults){
 const allowed=new Set(Object.keys(defaults));for(const key of Object.keys(input))if(!allowed.has(key))bad('Unknown optimizer setting: '+key);
 const c={...defaults,...previous,...input,thresholds:{...defaults.thresholds,...previous.thresholds,...input.thresholds}};
 for(const k of ['enabled','dryRun'])if(typeof c[k]!=='boolean')bad(k+' must be boolean');
 if(c.timezone!=='Asia/Bangkok')bad('Budget days use Asia/Bangkok');
 if(c.runAt!==null&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(c.runAt))bad('runAt must be HH:mm');
 if(c.enabled&&!c.runAt)bad('Choose a daily run time before enabling');
 if(!['budget_api','manual_cap','provider_usage'].includes(c.quotaSource))bad('Unknown quota source');
 if(!['kit','reuse'].includes(c.economyVisualMode))bad('Choose kit or reuse');
 if(!['stop','budget_only'].includes(c.unverifiedPolicy))bad('Unknown unverified policy');
 for(const n of [c.thresholds.minRemainingPct,c.thresholds.highRemainingPct,c.safetyFloorPct])if(!Number.isFinite(n)||n<0||n>100)bad('Percentages must be 0–100');
 if(c.thresholds.minRemainingPct>c.thresholds.highRemainingPct)bad('Thresholds are reversed');
 if(!Number.isInteger(c.maxClipsPerRun)||c.maxClipsPerRun<1||c.maxClipsPerRun>14)bad('maxClipsPerRun must be 1–14');
 if(c.manualDailyBudgetThb!==null&&(!Number.isFinite(c.manualDailyBudgetThb)||c.manualDailyBudgetThb<=0))bad('Manual daily budget must be positive');
 if(c.targetChannels!=='auto_by_lowest_stock'&&(!Array.isArray(c.targetChannels)||c.targetChannels.length>100||c.targetChannels.some(id=>typeof id!=='string'||!/^sc_[\w-]+$/.test(id))))bad('targetChannels must contain channel IDs');
 return c;
}
export const dayKey=(now=Date.now())=>new Date(now+7*3600000).toISOString().slice(0,10);
