import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { Readable } from 'node:stream';
process.env.PUBLIC_URL='https://media.example.com';
process.env.DATA_DIR=fs.mkdtempSync(path.join(os.tmpdir(),'kang-social-'));
const social=await import('../src/social/index.js');
const db=await import('../src/store.js');
const providers=await import('../src/social/providers.js');
const user={id:'owner'},other={id:'other'};
let igUploadBytes=0,igUploadFail=false,igDiscover=false,requests=[],mode='ok',igStatus='IN_PROGRESS',igQuota=0,igPublishes=0;const igCaptions=[];
const originalFetch=globalThis.fetch;
globalThis.fetch=async (url,opts={})=>{
 requests.push({url:String(url),opts});
 const u=String(url);
 if(u.includes('fields=instagram_business_account')&&igDiscover)return Response.json({id:'page_9',instagram_business_account:{id:'17841400000000001',username:'kang_ig'}});
 if(u.includes('/1000000001?fields=id,username'))return Response.json({error:{code:12}},{status:400});
 if(u.includes('graph.instagram.com')&&u.includes('/me?'))return Response.json({user_id:'17841400000000002',username:'ig_login'});
 if(u.includes('/17841400000000001?fields=id,username'))return Response.json({id:'17841400000000001',username:'kang_ig'});
 if(u.includes('content_publishing_limit'))return Response.json({data:[{quota_usage:igQuota,config:{quota_total:100}}]});
 if(u.endsWith('/17841400000000001/media')){igCaptions.push(opts.body.get('caption'));return Response.json({id:'ig_container',uri:'https://rupload.facebook.com/ig-api-upload/v23.0/ig_container'});}
 if(u.includes('rupload.facebook.com')){igUploadBytes=(await new Response(opts.body).arrayBuffer()).byteLength;if(igUploadFail)return Response.json({debug_info:{type:'ProcessingFailedError',message:'bad file EAAGsecretsecret123'}},{status:400});return Response.json({success:true});}
 if(u.includes('/ig_container?fields=status_code'))return Response.json({status_code:igStatus});
 if(u.endsWith('/media_publish')){igPublishes++;return Response.json({id:'ig_media_1'});}
 if(u.includes('/ig_media_1?fields=permalink'))return Response.json({permalink:'https://www.instagram.com/reel/abc/'});
 if(mode==='network'&&String(url).includes('upload/youtube'))throw Error('network unavailable');
 if(String(url).includes('channels?'))return Response.json({items:[{id:'yt_1',snippet:{title:'ช่องทดสอบ'}}]});
 if(String(url).includes('upload/youtube'))return new Response('',{status:200,headers:{location:'https://www.googleapis.com/upload/session'}});
 if(String(url).includes('upload/session')){for await(const chunk of opts.body){} return Response.json({id:'video_1'});}
 if(String(url).includes('/youtube/v3/videos?'))return Response.json({items:[{status:{uploadStatus:'processed',privacyStatus:'private'}}]});
 if(String(url).includes('/me?'))return Response.json({id:'page_1',name:'Page',category:'Video creator'});
 if(String(url).includes('graph-video'))return Response.json({id:'fb_video'});
 if(String(url).includes('graph.facebook')&&String(url).includes('status'))return Response.json({status:{video_status:'ready'}});
 if(String(url).includes('creator_info'))return Response.json({data:{creator_username:'creator',creator_nickname:'Creator',privacy_level_options:['SELF_ONLY'],max_video_post_duration_sec:120},error:{code:'ok'}});
 if(String(url).includes('video/init'))return Response.json({data:{publish_id:'tt_post',upload_url:'https://open-upload.tiktokapis.com/video/'},error:{code:'ok'}});
 if(String(url).includes('open-upload')){for await(const chunk of opts.body){}return new Response('',{status:201});}
 if(String(url).includes('status/fetch'))return Response.json({data:{status:'PUBLISH_COMPLETE'},error:{code:'ok'}});
 throw Error('unexpected request '+url);
};
let channel,job;
test('create all channel profiles, verify connection, never expose plaintext token',async()=>{
 const all=social.createChannels(user,{name:'ช่องทดสอบ',platform:'all'});assert.equal(all.length,3);channel=all[0];
 await assert.rejects(social.connect(other,channel.id,{access_token:'secret'}),/ไม่พบข้อมูล/);
 const connected=await social.connect(user,channel.id,{access_token:'secret-for-test'});
 assert.equal(connected.connected,true);assert.equal(connected.external_id,'yt_1');
 assert.ok(!JSON.stringify(social.dashboard(user)).includes('secret-for-test'));
 assert.ok(!fs.readFileSync(path.join(process.env.DATA_DIR,'social_channels',channel.id+'.json'),'utf8').includes('secret-for-test'));
 assert.equal(social.dashboard(other).channels.length,0);
 job=db.put('jobs',{id:'j_test',owner:user.id,title:'คลิป',state:'done',duration:10,expires:Date.now()+86400000,token:'fixture'});fs.writeFileSync(path.join(db.jobDir(job.id),'video.mp4'),'fake-media');
});
const body=()=>({channel:channel.id,job:job.id,title:'คลิป',description:'คำบรรยาย',privacy:'private',consent:true,scheduled_at:new Date(Date.now()+1000).toISOString()});
test('reject foreign media, missing consent, invalid dates and privacy',()=>{
 assert.throws(()=>social.schedule(user,{...body(),consent:false}),/ยืนยัน/);
 assert.throws(()=>social.schedule(user,{...body(),scheduled_at:'invalid'}),/วันเวลา/);
 assert.throws(()=>social.schedule(user,{...body(),privacy:'wrong'}),/ผู้ชม/);
 db.put('jobs',{id:'j_foreign',owner:other.id,state:'done'});
 assert.throws(()=>social.schedule(user,{...body(),job:'j_foreign'}),/ไม่พบข้อมูล/);
});
test('deduplicate schedule, snapshot source, process once and reconcile actual privacy',async()=>{
 const b={...body(),scheduled_at:new Date().toISOString()};const p=social.schedule(user,b);assert.equal(social.schedule(user,b).id,p.id);
 assert.throws(()=>social.cancel(other,p.id),/ไม่พบข้อมูล/);
 await social.tick();let stored=db.get('social_posts',p.id);assert.equal(stored.state,'processing');assert.equal(stored.remote_id,'video_1');
 assert.ok(fs.existsSync(stored.file));
 db.put('social_posts',{...stored,checked_at:0});await social.tick();stored=db.get('social_posts',p.id);assert.equal(stored.state,'published');assert.equal(stored.actual_privacy,'private');assert.ok(!fs.existsSync(stored.file));
 assert.equal(requests.filter(r=>r.url.includes('upload/youtube')).length,1);
});
test('local manual scheduler skips old queue and processes only explicitly admitted posts',async()=>{
 const old=social.schedule(user,{...body(),title:'old queue',scheduled_at:new Date().toISOString(),local_manual:true});
 const manual=social.schedule(user,{...body(),title:'manual local',scheduled_at:new Date().toISOString()},{localManual:true});
 await social.tick({localManualOnly:true});
 assert.equal(db.get('social_posts',old.id).state,'queued');
 assert.equal(db.get('social_posts',manual.id).state,'processing');
 db.put('social_posts',{...db.get('social_posts',manual.id),checked_at:0});
 await social.tick({localManualOnly:true});
 assert.equal(db.get('social_posts',manual.id).state,'published');
 assert.equal(db.get('social_posts',old.id).state,'queued');
 social.cancel(user,old.id);
});
test('ambiguous upload fails to review, never automatically retries',async()=>{
 mode='network';const p=social.schedule(user,{...body(),title:'network test',scheduled_at:new Date().toISOString()});await social.tick();assert.equal(db.get('social_posts',p.id).state,'review');const count=requests.length;await social.tick();assert.equal(requests.length,count);assert.throws(()=>social.retry(user,p.id,false),/ตรวจปลายทาง/);social.cancel(user,p.id);mode='ok';
});
test('restart marks interrupted upload for review',()=>{
 const p=social.schedule(user,{...body(),title:'restart'});db.put('social_posts',{...db.get('social_posts',p.id),state:'uploading'});social.start();assert.equal(db.get('social_posts',p.id).state,'review');social.cancel(user,p.id);
});
test('TikTok validates creator privacy, records ID and uploads chunks; Facebook uses Page token',async()=>{
 const channels=social.dashboard(user).channels;
 const tt=channels.find(c=>c.platform==='tiktok');await social.connect(user,tt.id,{access_token:'tt-secret'});
 assert.throws(()=>social.schedule(user,{...body(),channel:tt.id,privacy:'PUBLIC_TO_EVERYONE'}),/ผู้ชม/);
 const p=social.schedule(user,{...body(),channel:tt.id,privacy:'SELF_ONLY',scheduled_at:new Date().toISOString()});await social.tick();assert.equal(db.get('social_posts',p.id).remote_id,'tt_post');
 const req=requests.find(r=>r.url.includes('video/init'));const init=JSON.parse(req.opts.body);assert.equal(init.post_info.privacy_level,'SELF_ONLY');assert.equal(init.post_info.disable_comment,true);assert.equal(init.source_info.total_chunk_count,1);
 db.put('social_posts',{...db.get('social_posts',p.id),checked_at:0});await social.tick();assert.equal(db.get('social_posts',p.id).state,'published');
 const fb=channels.find(c=>c.platform==='facebook');await assert.rejects(social.connect(user,fb.id,{access_token:'user-token',page_id:'wrong'}),/Page access token/);await social.connect(user,fb.id,{access_token:'page-token',page_id:'page_1'});
 const f=social.schedule(user,{...body(),channel:fb.id,privacy:'public',scheduled_at:new Date().toISOString()});await social.tick();assert.equal(db.get('social_posts',f.id).remote_id,'fb_video');
});
test('campaign validates ownership and gates rendering; completed batch becomes one post',async()=>{
 const campaigns=await import('../src/social/campaigns.js');const {config}=await import('../src/config.js');
 const b={title:'Daily',channels:[channel.id],topics:'หนึ่ง\nสอง',interval_hours:24,start_at:new Date().toISOString(),privacy:'private',consent:true};
 assert.throws(()=>campaigns.create(other,b),/ช่องยังไม่เชื่อมต่อ/);
 const c=campaigns.create(user,b);assert.equal(c.state,'paused');
 const before=config.renderEnabled;config.renderEnabled=false;assert.throws(()=>campaigns.action(user,c.id,'resume'),/เรนเดอร์/);config.renderEnabled=before;
 db.put('users',user);db.put('batches',{id:'b_fixture',owner:user.id,created:Date.now(),state:'done',items:[{topic:'หนึ่ง',state:'rendering',job_id:job.id}]});
 db.put('social_campaigns',{...c,state:'active',batch_id:'b_fixture',post_at:Date.now()-120000});
 await campaigns.tick();const current=db.get('social_campaigns',c.id);assert.equal(current.cursor,1,current.reason);assert.equal(current.history[0].posts.length,1);assert.equal(current.batch_id,null);assert.equal(current.state,'active');
 assert.equal(db.get('social_posts',current.history[0].posts[0]).state,'queued');
 campaigns.action(user,c.id,'pause');assert.equal(db.get('social_campaigns',c.id).state,'paused');
});

test('upload validates real MP4, serves only to owner, cleans invalid files',async()=>{
 const file=path.join(process.env.DATA_DIR,'fixture.mp4');
 execFileSync('ffmpeg',['-y','-loglevel','error','-f','lavfi','-i','color=c=black:s=64x64:d=0.3','-c:v','libx264','-pix_fmt','yuv420p',file]);
 const bytes=fs.readFileSync(file);const req=Readable.from([bytes]);req.headers={'content-length':String(bytes.length)};req.query={name:'test.mp4'};
 const a=await social.upload(user,req);assert.ok(a.duration>0);assert.ok(fs.existsSync(social.media(user,a.id)));
 assert.throws(()=>social.media(other,a.id),/ไม่พบข้อมูล/);
 const bad=Readable.from([Buffer.from('not video')]);bad.headers={};bad.query={};await assert.rejects(social.upload(user,bad));
 assert.ok(!fs.readdirSync(path.join(process.env.DATA_DIR,'files','social')).some(f=>f.endsWith('.part')));
 social.removeAsset(user,a.id);assert.throws(()=>social.media(user,a.id),/ไม่พบข้อมูล/);
});

test.after(()=>{globalThis.fetch=originalFetch;fs.rmSync(process.env.DATA_DIR,{recursive:true,force:true});});

async function tickUntil(id,pred){for(let i=0;i<20;i++){const x=db.get('social_posts',id);if(pred(x))return x;for(const o of db.list('social_posts',o=>o.id!==id&&['queued','processing'].includes(o.state)))db.put('social_posts',{...o,state:'cancelled'});await social.tick();}return db.get('social_posts',id);}
test('Instagram: connects via Facebook or Instagram Login, uploads a Reels container, publishes once when Meta is done',async()=>{
 const [ig]=social.createChannels(user,{name:'ไอจีทดสอบ',platform:'instagram'});
 await assert.rejects(social.connect(user,ig.id,{access_token:'EAAG-page-token'}),/ไม่พบบัญชี Instagram/);
 igDiscover=true;
 assert.deepEqual(await providers.identity('instagram',{access_token:'EAAG-page-token'}),{external_id:'17841400000000001',name:'@kang_ig'});
 // a Facebook user/page ID typed in the IG field (Meta code 12): told which IG account is the right one
 await assert.rejects(providers.identity('instagram',{access_token:'EAAG-page-token',ig_user_id:'1000000001'}),/1000000001.*@kang_ig = 17841400000000001/);
 igDiscover=false;
 const viaLogin=await providers.identity('instagram',{access_token:'IGAA-login-token'});
 assert.deepEqual(viaLogin,{external_id:'17841400000000002',name:'@ig_login'});
 await assert.rejects(providers.identity('instagram',{access_token:'IGAA-login-token',ig_user_id:'17841400000000009'}),/ไม่ตรง/);
 const c=await social.connect(user,ig.id,{access_token:'EAAG-page-token',ig_user_id:'17841400000000001',api:''});
 assert.equal(c.external_id,'17841400000000001');
 const b={channel:ig.id,job:job.id,title:'คลิปไอจี',description:'#แมว #กล่อง',privacy:'public',consent:true,scheduled_at:new Date().toISOString()};
 assert.throws(()=>social.schedule(user,{...b,privacy:'private'}),/ผู้ชม/);
 assert.throws(()=>social.schedule(user,{...b,description:Array.from({length:31},(_,i)=>'#t'+i).join(' ')}),/แฮชแท็ก/);
 const p=social.schedule(user,b);
 let stored=await tickUntil(p.id,x=>x.state!=='queued');
 assert.equal(stored.state,'processing');assert.equal(stored.remote_id,'ig_container');
 assert.equal(igCaptions.at(-1),'คลิปไอจี\n\n#แมว #กล่อง');
 // Meta pulls the video from a signed, expiring link instead of a rupload push
 assert.ok(!requests.some(r=>r.url.includes('rupload.facebook.com')));
 const create=requests.findLast(r=>r.url.endsWith('/17841400000000001/media'));assert.equal(create.opts.body.get('upload_type'),null);
 const link=new URL(create.opts.body.get('video_url'));const [,,sid,exp,sigmp4]=link.pathname.split('/');const sig=sigmp4.replace(/\.mp4$/,'');
 assert.equal(sid,p.id);assert.equal(social.mediaFile(sid,exp,sig),stored.file);
 assert.equal(social.mediaFile(sid,exp,sig.slice(0,-1)+(sig.endsWith('A')?'B':'A')),null);assert.equal(social.mediaFile(sid,String(+exp+1),sig),null);
 assert.equal(social.mediaFile(sid,String(Date.now()-1000),sig),null);
 assert.ok(requests.every(r=>r.url.includes('graph.facebook.com')||!r.url.includes('17841400000000001')));
 db.put('social_posts',{...stored,checked_at:0});await social.tick();assert.equal(db.get('social_posts',p.id).state,'processing');assert.equal(igPublishes,0);
 igStatus='FINISHED';stored=db.get('social_posts',p.id);db.put('social_posts',{...stored,checked_at:0});await social.tick();
 stored=db.get('social_posts',p.id);assert.equal(stored.state,'published');assert.equal(stored.url,'https://www.instagram.com/reel/abc/');assert.equal(stored.remote_video_id,'ig_media_1');assert.equal(igPublishes,1);
 assert.ok(!fs.existsSync(stored.file));
 // a publish whose answer was lost: Meta already shows PUBLISHED, so it must not publish again
 igStatus='PUBLISHED';
 const again=await providers.check({platform:'instagram',external_id:'17841400000000001'},{access_token:'EAAG-page-token'},{remote_id:'ig_container'});
 assert.equal(again.state,'published');assert.equal(igPublishes,1);
 igQuota=100;
 const q=social.schedule(user,{...b,title:'โควตาเต็ม'});
 const held=await tickUntil(q.id,x=>x.state!=='queued');assert.equal(held.state,'review');assert.match(held.error,/โควตา/);
});
test('Instagram Login token is extended before it expires; Facebook Login token is not',async()=>{
 const soon=Date.now()+3*864e5;
 const orig=globalThis.fetch;globalThis.fetch=async(url)=>String(url).includes('refresh_access_token')?Response.json({access_token:'IGAA-new',expires_in:5184000}):orig(url);
 try{
  const r=await providers.refresh('instagram',{access_token:'IGAA-old',expires_at:soon});
  assert.equal(r.access_token,'IGAA-new');assert.ok(r.expires_at>Date.now()+50*864e5);
  const f={access_token:'EAAG',api:'facebook',expires_at:soon};assert.equal(await providers.refresh('instagram',f),f);
  await assert.rejects(providers.refresh('instagram',{access_token:'IGAA-old',expires_at:Date.now()-1}),/หมดอายุ/);
 }finally{globalThis.fetch=orig;}
});

test('Meta error codes come with a Thai hint',async()=>{
 const orig=globalThis.fetch;globalThis.fetch=async()=>Response.json({error:{code:190,message:'secret EAAG-leak'}},{status:401});
 try{await assert.rejects(providers.identity('facebook',{access_token:'EAAG-x',page_id:'1'}),e=>/190 · token ใช้ไม่ได้/.test(e.message)&&!e.message.includes('leak'));}finally{globalThis.fetch=orig;}
});
test('a token from another platform gets a clear message instead of a bare 401',async()=>{
 await assert.rejects(providers.identity('facebook',{access_token:'IGAA-x',page_id:'1'}),/Instagram.*Facebook Page.*Instagram \(Reels\)/);
 await assert.rejects(providers.identity('tiktok',{access_token:'EAAG-x'}),/Facebook \/ Meta.*TikTok/);
 assert.equal(providers.wrongToken('instagram','EAAG-x'),null);assert.equal(providers.wrongToken('facebook','EAAG-x'),null);assert.equal(providers.wrongToken('tiktok','secret-for-test'),null);
});

test('a platform added to an existing channel inherits its category and style, not its token or automation',()=>{
 const [fb]=social.createChannels(user,{name:'ช่องเงิน',platform:'facebook'});
 db.put('social_channels',{...db.get('social_channels',fb.id),category:'finance',concept:'money-basics',visual_style:'stickman',automation:{enabled:true},credentials:'sealed',external_id:'p1'});
 const [ig]=social.createChannels(user,{name:'ช่องเงิน',platform:'instagram',group_id:fb.group_id});
 const x=db.get('social_channels',ig.id);
 assert.equal(x.category,'finance');assert.equal(x.concept,'money-basics');assert.equal(x.visual_style,'stickman');
 assert.equal(x.platform,'instagram');assert.ok(!x.credentials&&!x.external_id&&!x.automation);
});

test('Instagram upload error keeps Meta\'s reason, never the token',async()=>{
 igUploadFail=true;igQuota=0;const f=path.join(process.env.DATA_DIR,'ig-fail.mp4');fs.writeFileSync(f,'x');
 try{await assert.rejects(providers.publish({platform:'instagram',external_id:'17841400000000001'},{access_token:'EAAG-page-token'},{title:'t',description:''},f,async()=>{}),e=>/HTTP 400 ProcessingFailedError: bad file \[token\]/.test(e.message)&&!e.message.includes('secretsecret'));}
 finally{igUploadFail=false;igQuota=0;}
});

test('a short-lived Meta token is refused at connect time with how to extend it',async()=>{
 const orig=globalThis.fetch;globalThis.fetch=async(url,o)=>String(url).includes('debug_token')?Response.json({data:{expires_at:Math.floor(Date.now()/1000)+3600}}):orig(url,o);
 try{igDiscover=true;await assert.rejects(providers.identity('instagram',{access_token:'EAAG-short'}),/ชั่วคราว.*Extend Access Token/);}
 finally{globalThis.fetch=orig;igDiscover=false;}
 globalThis.fetch=async(url,o)=>String(url).includes('debug_token')?Response.json({data:{expires_at:0}}):orig(url,o);
 try{igDiscover=true;assert.equal((await providers.identity('instagram',{access_token:'EAAG-long'})).external_id,'17841400000000001');}
 finally{globalThis.fetch=orig;igDiscover=false;}
});

test('token check asks Meta for the expiry, stores it on the channel, and clears it on disconnect',async()=>{
 const exp=Math.floor(Date.now()/1000)+60*86400,orig=globalThis.fetch;
 globalThis.fetch=async(url,o)=>String(url).includes('debug_token')?Response.json({data:{is_valid:true,expires_at:exp,scopes:['instagram_basic']}}):orig(url,o);
 try{
  const t=await providers.tokenInfo('instagram',{access_token:'EAAG-long',api:'facebook'});assert.equal(t.expires_at,exp*1000);assert.equal(t.source,'platform');assert.equal(t.valid,true);
  const ig=social.dashboard(user).channels.find(c=>c.platform==='instagram'&&c.connected);
  const st=await social.tokenStatus(user,ig.id);assert.equal(st.valid,true);
  const saved=social.dashboard(user).channels.find(c=>c.id===ig.id);assert.ok(saved.token?.checked_at);assert.ok(!JSON.stringify(saved).includes('EAAG'));
  social.disconnect(user,ig.id);assert.equal(social.dashboard(user).channels.find(c=>c.id===ig.id).token,undefined);
 }finally{globalThis.fetch=orig;}
});

test('Instagram rejects localhost media before making a platform request',async()=>{
 const count=requests.length;
 const f=path.join(db.jobDir(job.id),'video.mp4');
 await assert.rejects(providers.publish({platform:'instagram',external_id:'ig'}, {access_token:'fake'}, {}, f, ()=>{}, 'http://localhost:8787/sm/test.mp4'),/local/);
 assert.equal(requests.length,count);
});
test('scheduler preserves Instagram failure reason',async()=>{
 const [c]=social.createChannels(user,{name:'failure fixture',platform:'instagram'});
 await social.connect(user,c.id,{access_token:'EAAG-page-token',ig_user_id:'17841400000000001'});
 const p=social.schedule(user,{...body(),channel:c.id,privacy:'public',title:'failure reason',scheduled_at:new Date().toISOString()});
 await tickUntil(p.id,x=>x.state==='processing');
 igStatus='ERROR';db.put('social_posts',{...db.get('social_posts',p.id),checked_at:0});
 await social.tick();
 assert.equal(db.get('social_posts',p.id).state,'failed');
 assert.match(db.get('social_posts',p.id).error,/Instagram ERROR/);
 igStatus='IN_PROGRESS';
});
