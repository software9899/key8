// Outbound-only worker: the public server never needs to connect to this Mac.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import express from 'express';
const base=String(process.env.KANG_SERVER_URL||'').replace(/\/$/,'');
const url=new URL(base||'https://missing.invalid');
if(!base||url.username||url.password||url.search||url.hash||url.pathname!=='/'||!(url.protocol==='https:'||url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname)))throw Error('Set KANG_SERVER_URL to an HTTPS server origin');
const tokenPath=process.env.KANG_WORKER_TOKEN_FILE;
if(!tokenPath)throw Error('Set KANG_WORKER_TOKEN_FILE to a private file containing your worker token');
const token=fs.readFileSync(tokenPath,'utf8').trim();
if(!/^kw_[A-Za-z0-9_-]{43}$/.test(token))throw Error('Invalid worker token file');
if(process.platform!=='win32'&&(fs.statSync(tokenPath).mode&0o077))throw Error('Run chmod 600 on the worker token file');
process.env.PORT=process.env.KANG_WORKER_PORT||'8791';
process.env.DATA_DIR=process.env.KANG_WORKER_DATA_DIR||path.join(os.homedir(),'.kang-video-worker');
if(process.platform==='darwin'&&!process.env.CHROME_PATH)process.env.CHROME_PATH='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const {config}=await import('../src/config.js');
const {musicAvailable}=await import('../src/music/provider.js');
const {produceMedia}=await import('./produce.js');
const {isMusic}=await import('../src/content.js');
const {renderVideo,closeBrowser}=await import('../src/render/render.js');
const {mediaQuality,timelineQuality}=await import('../src/automation/quality.js');

const app=express();app.disable('x-powered-by');
app.use('/kit',express.static(path.join(config.root,'kit')));
for(const [route,pkg]of [['mitr','mitr'],['plex','ibm-plex-sans-thai']])app.use('/fonts/'+route,express.static(path.join(config.root,'node_modules','@fontsource',pkg,'files')));
const server=await new Promise((resolve,reject)=>{const s=app.listen(config.port,'127.0.0.1',()=>resolve(s));s.on('error',reject);});
let stopped=false,controller;
for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>{stopped=true;controller?.abort();});
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function api(route,body,lease,method='POST'){
 const res=await fetch(base+'/api/automation/worker'+route,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',...(lease?{'x-worker-lease':lease}:{})},body:method==='GET'?undefined:JSON.stringify(body||{}),signal:AbortSignal.timeout(30000),redirect:'error'});
 const data=await res.json();if(!res.ok)throw Object.assign(Error(data.error||'Worker API failed'),{status:res.status});return data;
}
// Studio renders that key8 cannot do itself: same project script, pictures and narration, rendered here and uploaded back.
async function rapi(route,{body,lease,method='POST'}={}){
 const res=await fetch(base+'/api/render-worker'+route,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',...(lease?{'x-worker-lease':lease}:{})},body:method==='GET'?undefined:JSON.stringify(body||{}),signal:AbortSignal.timeout(30000),redirect:'error'});
 const data=await res.json().catch(()=>({}));if(!res.ok)throw Object.assign(Error(data.error||'Render API failed'),{status:res.status});return data;
}
async function studioRender(){
 let t;try{t=await rapi('/claim');}catch(e){if(e.status!==404)console.error('Render claim failed:',e.status||'network');return false;}
 if(!t?.id)return false;
 const route='/jobs/'+encodeURIComponent(t.id),dir=path.join(config.dataDir,'render-jobs',t.id);fs.mkdirSync(dir,{recursive:true,mode:0o700});
 let progress=0.05,step='download';const beat=setInterval(()=>rapi(route+'/heartbeat',{body:{progress,step},lease:t.lease}).catch(()=>{}),20000);
 console.log(t.id,'studio render');
 try{
  const a=await fetch(base+'/api/render-worker'+route+'/audio',{headers:{Authorization:'Bearer '+token,'x-worker-lease':t.lease},signal:AbortSignal.timeout(120000),redirect:'error'});
  if(!a.ok)throw Error('download narration HTTP '+a.status);
  const audio=path.join(dir,'narration.wav');fs.writeFileSync(audio,Buffer.from(await a.arrayBuffer()));
  const musicFile=t.music&&path.join(config.musicDir,t.music.file);
  step='render';const files=await renderVideo(t.data,audio,{dir,music:musicFile&&fs.existsSync(musicFile)?{file:musicFile,level:t.music.level}:null,onProgress:(p,s)=>{progress=0.05+p*0.85;step=s;}});
  step='upload';
  for(const [name,file] of [['video.mp4',files.video],['video.jpg',files.poster],['video.srt',files.srt],['video-script.txt',files.script]]){
   const r=await fetch(base+'/api/render-worker'+route+'/files/'+name,{method:'PUT',headers:{Authorization:'Bearer '+token,'x-worker-lease':t.lease,'Content-Type':'application/octet-stream','Content-Length':String(fs.statSync(file).size)},body:fs.createReadStream(file),duplex:'half',signal:AbortSignal.timeout(900000),redirect:'error'});
   if(!r.ok)throw Error('upload '+name+' HTTP '+r.status);progress=Math.min(0.98,progress+0.02);
  }
  await rapi(route+'/complete',{lease:t.lease});console.log(t.id,'studio render uploaded');
 }catch(e){console.error(t.id,e.message);await rapi(route+'/fail',{body:{error:e.message},lease:t.lease}).catch(()=>{});}
 finally{clearInterval(beat);await closeBrowser();fs.rmSync(dir,{recursive:true,force:true});}
 return true;
}
console.log('Worker ready; polling server. Keep this process and computer awake.');
try{while(!stopped){
 if(await studioRender())continue;
 let task;try{task=await api('/claim',{music:musicAvailable()});}catch(e){console.error('Claim failed:',e.status||'network');await sleep(15000);continue;}
 if(!task){await sleep(5000);continue;}
 const route='/runs/'+encodeURIComponent(task.id),dir=path.join(config.dataDir,'worker-jobs',task.id);fs.mkdirSync(dir,{recursive:true,mode:0o700});
 let progress=0,step='voice',heartbeatBusy=false;controller=new AbortController();
 const heartbeat=async()=>{if(heartbeatBusy)return;heartbeatBusy=true;try{await api(route+'/heartbeat',{progress,step},task.lease);}catch(e){if([401,409].includes(e.status))controller.abort();}finally{heartbeatBusy=false;}};
 const interval=setInterval(heartbeat,20000);
 try{
  step=isMusic(task.content_type)?'music':'voice';console.log(task.id,step);
  const {voice,data}=await produceMedia(task,dir,{signal:controller.signal,onProgress:p=>{progress=p*.15;}});
  step='render';const files=await renderVideo(data,voice.audio,{dir,signal:controller.signal,onProgress:(p,s)=>{progress=.15+p*.75;step=s;}});
  step='quality';const quality=await mediaQuality(files.video,voice.total),timeline=timelineQuality(voice.timeline,voice.total,{allowEmpty:isMusic(task.content_type)});
  if(!quality.passed||!timeline.passed)throw Object.assign(Error([...quality.issues,...timeline.issues].join('; ')),{permanent:true});
  await api(route+'/metadata',{timeline:voice.timeline,duration:voice.total,voice_provider:isMusic(task.content_type)?voice.provider:config.ttsProvider},task.lease);
  step='upload';await heartbeat();
  let accepted=false;
  for(let attempt=0;attempt<3&&!accepted;attempt++){
   if(controller.signal.aborted)throw Error('Lease was cancelled');
   try{const response=await fetch(base+'/api/automation/worker'+route+'/video',{method:'POST',headers:{Authorization:'Bearer '+token,'x-worker-lease':task.lease,'Content-Type':'video/mp4','Content-Length':String(fs.statSync(files.video).size)},body:fs.createReadStream(files.video),duplex:'half',signal:AbortSignal.any([controller.signal,AbortSignal.timeout(15*60000)]),redirect:'error'});if(!response.ok)throw Object.assign(Error('Upload rejected'),{status:response.status});accepted=true;}
   catch(e){const state=await api(route,undefined,null,'GET');if(!['rendering','uploading'].includes(state.state)){accepted=['checking','ready','needs_review','scheduled','published'].includes(state.state);if(!accepted)throw Error('Job no longer accepts uploads');}else if(state.worker&&attempt<2)await sleep(3000);else throw e;}
  }
  console.log(task.id,'uploaded');fs.rmSync(dir,{recursive:true,force:true});
 }catch(e){console.error(task.id,e.message);try{const state=await api(route,undefined,null,'GET');if(['rendering','uploading'].includes(state.state))await api(route+'/fail',{error:e.message,permanent:!!e.permanent||isMusic(task.content_type)},task.lease);}catch{} }
 finally{clearInterval(interval);await closeBrowser();controller=null;}
}}finally{server.close();await closeBrowser();}
