import * as optimizer from '../optimizer/index.js';
import * as overview from './dashboard.js';
import * as engine from './engine.js';
import * as metrics from './metrics.js';
import * as learning from './learning.js';
import * as store from './store.js';
import * as db from '../store.js';
export function mount(app,auth,h){
 const owner=(req,res,next)=>{try{engine.ownerOnly(req.user);next();}catch(e){res.status(e.status||403).json({error:e.message});}};
 const channel=req=>{const c=db.get('social_channels',req.params.id);if(!c||c.owner!==req.user.id)throw Object.assign(Error('ไม่พบช่อง'),{status:404});return c;};
 const base='/api/automation';
 app.get('/api/optimizer',auth,owner,h(req=>optimizer.status(req.user)));
 app.put('/api/optimizer/config',auth,owner,h(req=>optimizer.configure(req.user,req.body)));
 app.post('/api/optimizer/run',auth,owner,h(req=>optimizer.runOptimizer(req.user,req.body)));
 app.post('/api/optimizer/pause',auth,owner,h(req=>optimizer.configure(req.user,{enabled:false,dryRun:true})));
 app.get(base+'/dashboard',auth,owner,h(req=>overview.dashboard(req.user,req.query.year||new Date().getFullYear())));
 app.put(base+'/channels/:id/cadence',auth,owner,h(req=>engine.dailyCadence(req.user,req.params.id,req.body)));
 app.put(base+'/channels/:id/annual-plan',auth,owner,h(req=>overview.savePlan(req.user,req.params.id,req.body)));
 app.get(base+'/channels/:id',auth,owner,h(req=>engine.dashboard(req.user,req.params.id)));
 app.put(base+'/channels/:id',auth,owner,h(req=>engine.update(req.user,req.params.id,req.body)));
 app.post(base+'/channels/:id/prepare',auth,owner,h(req=>req.body.stock_only===true?optimizer.prepareChannel(req.user,req.params.id,req.body):engine.prepare(req.user,req.params.id,req.body)));
 app.post(base+'/stop',auth,owner,h(req=>engine.stopAll(req.user,req.body.stopped!==false)));
 app.put(base+'/runs/:id/music-plan',auth,owner,h(req=>engine.updateMusicPlan(req.user,req.params.id,req.body)));
 app.post(base+'/runs/:id/action',auth,owner,h(req=>engine.action(req.user,req.params.id,req.body.action,req.body)));
 app.get(base+'/runs/:id/audio',auth,owner,h((req,res)=>res.download(engine.musicAudio(req.user,req.params.id),'music.m4a')));
 app.get(base+'/runs/:id/video',auth,owner,h((req,res)=>res.sendFile(engine.preview(req.user,req.params.id))));
 app.post(base+'/workers',auth,owner,h((req,res)=>{res.set('Cache-Control','no-store');return engine.createWorker(req.user,req.body.name);}));
 app.delete(base+'/workers/:id',auth,owner,h(req=>engine.revokeWorker(req.user,req.params.id)));
 app.put(base+'/costs/:id',auth,owner,h(req=>engine.cost(req.user,req.params.id,req.body.actual)));
 app.post(base+'/channels/:id/recipes',auth,owner,h(req=>learning.createCandidate(channel(req),req.body)));
 app.post(base+'/channels/:id/recipes/activate',auth,owner,h(req=>learning.activate(channel(req),req.body.recipe)));
 app.post(base+'/channels/:id/metrics/import',auth,owner,h(req=>({imported:metrics.importCSV(req.user,channel(req),String(req.body.csv||'')).length})));
 app.post(base+'/channels/:id/metrics/collect',auth,owner,h(async req=>{
  const c=channel(req),p=db.get('social_posts',String(req.body.post||''));if(!p||p.owner!==req.user.id||p.channel!==c.id||p.state!=='published')throw Error('เลือกโพสต์ที่เผยแพร่แล้วในช่องนี้');
  return metrics.record(req.user,c,p,{...await metrics.collect(c,p),source:'api'});
 }));
 // Snapshot is limited to this owner's records; never exposes other owners or worker token hashes.
 app.get(base+'/backup',auth,owner,h((req,res)=>{
  const kinds=['annual_plans','settings','owner_settings','runs','costs','recipes','events','metrics','metric_attempts'];
  const records=Object.fromEntries(kinds.map(k=>[k,store.list(k,req.user.id).map(({lease_hash,...r})=>r)]));
  res.set({'Content-Disposition':'attachment; filename="kang-automation-export.json"','Cache-Control':'no-store'});return {version:1,created:new Date().toISOString(),integrity:store.integrity(),records};
 }));
 app.post(base+'/maintenance',auth,owner,h(req=>engine.maintenance(req.user)));
 const worker=(req,res,next)=>{try{req.worker=engine.workerAuth((req.get('authorization')||'').replace(/^Bearer\s+/i,''));next();}catch(e){res.status(e.status||401).json({error:e.message});}};
 const lease=req=>req.get('x-worker-lease');
 app.post(base+'/worker/claim',worker,h(req=>engine.claim(req.worker,req.body||{})));
 app.get(base+'/worker/runs/:id',worker,h(req=>engine.workerStatus(req.worker,req.params.id)));
 app.post(base+'/worker/runs/:id/heartbeat',worker,h(req=>engine.heartbeat(req.worker,req.params.id,lease(req),req.body)));
 app.post(base+'/worker/runs/:id/metadata',worker,h(req=>engine.completion(req.worker,req.params.id,lease(req),req.body)));
 app.post(base+'/worker/runs/:id/video',worker,h(req=>engine.receive(req.worker,req.params.id,lease(req),req)));
 app.post(base+'/worker/runs/:id/fail',worker,h(req=>engine.workerFail(req.worker,req.params.id,lease(req),req.body.error,req.body.permanent===true)));
}
