import * as db from './store.js';
// Standard global API list prices, USD / million tokens; verified 2026-11-11.
// https://platform.claude.com/docs/en/about-claude/pricing
const prices={'claude-sonnet-5-5':[2,10,.1],'claude-sonnet-5':[2,10,.2],'claude-sonnet-4-6':[3,15,.3],'claude-sonnet-4-5':[3,15,.3],'claude-opus-5-5':[4,20,.2],'claude-opus-4-6':[5,25,.5],'claude-haiku-4-5':[1,5,.1]};
export function measureUsage(data={},route='api',fx=Number(process.env.COST_USD_THB)>0?Number(process.env.COST_USD_THB):35){
 const u=data.usage,known=!!u&&Number.isFinite(u.input_tokens)&&Number.isFinite(u.output_tokens);
 const input=known?u.input_tokens:0,output=known?u.output_tokens:0,read=u?.cache_read_input_tokens||0,write=u?.cache_creation_input_tokens||0;
 const model=data.model||'',key=Object.keys(prices).find(k=>model===k||model.startsWith(k+'-')),base=prices[key],rate=model==='claude-haiku-5-5'?(input+read+write>100000?[.5,2.5,.05]:[.1,.5,.01]):base;
 let usd=Number.isFinite(data.total_cost_usd)?data.total_cost_usd:null;
 if(usd===null&&known&&rate){const hour=u.cache_creation?.ephemeral_1h_input_tokens||0;usd=(input*rate[0]+output*rate[1]+read*rate[2]+(write-hour)*rate[0]*1.25+hour*rate[0]*2)/1e6;}
 return {pricing_date:'2026-11-11',pricing_source:'https://platform.claude.com/docs/en/about-claude/pricing',model,route,input_tokens:known?input:null,output_tokens:known?output:null,cache_tokens:known?read+write:null,total_tokens:known?input+output+read+write:null,usd,thb:usd===null?null:usd*fx,usd_thb:fx,fx_source:process.env.COST_USD_THB?'configured':'planning_assumption',basis:route==='api'?'api_list_estimate':'subscription_api_equivalent',created:Date.now()};
}
export function recordUsage(user,project,data,route){if(!project||db.get('projects',project)?.owner!==user?.id)return;db.put('token_usage',{id:db.id('usage'),owner:user.id,project,...measureUsage(data,route)});}
export function projectUsage(owner,project){const entries=db.list('token_usage',e=>e.owner===owner&&e.project===project);if(!entries.length)return null;return {scope:'project_cumulative_at_render',calls:entries.length,known_token_calls:entries.filter(e=>e.total_tokens!==null).length,unknown_calls:entries.filter(e=>e.total_tokens===null||e.thb===null).length,total_tokens:entries.reduce((n,e)=>n+(e.total_tokens||0),0),thb:entries.some(e=>e.thb!==null)?entries.reduce((n,e)=>n+(e.thb||0),0):null,entries};}
