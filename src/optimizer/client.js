// No implicit retry: a timed-out mutation may already have reached the server.
export class StudioClient{
 constructor({baseUrl='http://localhost:8787',apiKey=process.env.KANG_API_KEY,cookie=process.env.KANG_SESSION_COOKIE,fetchImpl=fetch}={}){
  const u=new URL(baseUrl);if(u.username||u.password||u.search||u.hash||u.pathname!=='/'||!(u.protocol==='https:'||u.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(u.hostname)))throw Error('Use HTTPS or loopback HTTP');
  this.base=u.origin;this.key=apiKey;this.cookie=cookie;this.fetch=fetchImpl;
 }
 async request(path,method='GET',body){
  if(!path.startsWith('/api/'))throw Error('Invalid API path');
  const r=await this.fetch(this.base+path,{method,redirect:'error',headers:{'content-type':'application/json','x-kang-client':'studio',...(this.key?{'x-api-key':this.key}:{}),...(this.cookie?{cookie:this.cookie}:{})},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(300000)});
  if(!r.ok)throw Object.assign(Error(r.status===401?'Unauthorized: reconnect the owner account':`Studio API returned HTTP ${r.status}`),{status:r.status});
  return r.json();
 }
 checkHealth(){return this.request('/api/version');}
 getDashboard(year){return this.request('/api/automation/dashboard?year='+encodeURIComponent(year));}
 getChannel(id){return this.request('/api/automation/channels/'+encodeURIComponent(id));}
 updateChannelSettings(id,patch){return this.request('/api/automation/channels/'+encodeURIComponent(id),'PUT',patch);}
 prepareClips(id,count,topics=[],limits={}){if(!limits.optimizerDay||!Number.isFinite(limits.maxReservation)||!Number.isFinite(limits.ownerCostCeiling))throw Error('Use a validated optimizer plan with reservation limits');return this.request('/api/automation/channels/'+encodeURIComponent(id)+'/prepare','POST',{...limits,count,topics,stock_only:true,confirmed:true});}
 emergencyStop(){return this.request('/api/automation/stop','POST',{stopped:true});}
 status(){return this.request('/api/optimizer');}
 configure(config){return this.request('/api/optimizer/config','PUT',config);}
 run(dryRun=true){return this.request('/api/optimizer/run','POST',{dryRun,confirmed:!dryRun});}
}
