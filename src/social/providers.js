import fs from 'node:fs';
import { openAsBlob } from 'node:fs';

const GRAPH = 'v23.0';
const auth = token => ({ Authorization: `Bearer ${token}` });
// Meta error codes -> what the member should do (the provider's own text can echo secrets, so only the code is used).
const META_HINT = {
  190:'token ใช้ไม่ได้หรือหมดอายุ (token จาก Graph API Explorer หมดใน 1 ชั่วโมง) เชื่อมช่องใหม่ด้วย token ระยะยาว: Access Token Debugger → Extend Access Token แล้วกดส่งใหม่',
  102:'token ใช้ไม่ได้หรือหมดอายุ สร้าง token ใหม่แล้วลองอีกครั้ง',
  10:'token ยังไม่มีสิทธิ์ที่ต้องใช้ ติ๊กสิทธิ์ตามที่ระบุในฟอร์มแล้วสร้าง token ใหม่', 200:'token ยังไม่มีสิทธิ์ที่ต้องใช้ ติ๊กสิทธิ์ตามที่ระบุในฟอร์มแล้วสร้าง token ใหม่', 3:'แอปยังไม่ได้เปิดใช้สิทธิ์นี้',
  100:'ID ที่ใส่ไม่ถูกต้อง หรือ token เข้าถึง ID นี้ไม่ได้', 12:'ID ที่ใส่ไม่ใช่บัญชีที่ถูกประเภท (เช่น ใส่ ID ผู้ใช้หรือเพจ Facebook ในช่อง Instagram account ID)',
  4:'เรียก API ถี่เกินไป รอสักครู่แล้วลองใหม่', 17:'เรียก API ถี่เกินไป รอสักครู่แล้วลองใหม่', 32:'เรียก API ถี่เกินไป รอสักครู่แล้วลองใหม่', 613:'เรียก API ถี่เกินไป รอสักครู่แล้วลองใหม่',
  368:'Meta บล็อกการกระทำนี้ชั่วคราว', 9004:'Meta ดาวน์โหลด/รับไฟล์วิดีโอไม่ได้',
};
async function request(url, options = {}) {
  const r = await fetch(url, { ...options, redirect: 'error', signal: AbortSignal.timeout(180000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || (j.error && j.error.code !== 'ok')) {
    // Provider messages can echo request secrets. Expose only the code.
    const code = String(j.error?.code || 'request_failed').replace(/[^a-zA-Z0-9_-]/g, '').slice(0,80);
    const meta = /(^|\.)(facebook|instagram)\.com$/.test(new URL(url).hostname) && META_HINT[code];
    throw Object.assign(new Error(`Platform HTTP ${r.status}: ${code}${meta ? ` · ${meta}` : ''}`), { platformCode: code });
  }
  return j;
}
// Instagram (Reels). Two ways to connect the same professional account:
//  - Facebook Login: a Page/User token + the IG account ID linked to the Page  -> graph.facebook.com
//  - Instagram Login: an Instagram user token (starts with "IG")               -> graph.instagram.com
// publish() creates a REELS container and uploads the file straight to Meta (no public video URL needed);
// check() waits for Meta to finish processing, then calls media_publish once.
export const igApi = c => c.api === 'instagram' || (c.api !== 'facebook' && /^IG/.test(String(c.access_token || ''))) ? 'instagram' : 'facebook';
const igBase = c => `https://graph.${igApi(c)}.com/${GRAPH}`;
export const igCaption = post => [post.title, post.description].map(s => String(s || '').trim()).filter(Boolean).join('\n\n');
const form = params => ({ 'Content-Type': 'application/x-www-form-urlencoded', body: new URLSearchParams(params) });
// Meta tokens from Graph API Explorer live ~1 hour. Ask Meta when this one expires and refuse short-lived ones at connect time,
// so posts don't start failing an hour later. Unknown (debug not allowed) => accept.
const LONG_LIVED_HELP = 'ทำให้เป็น token ระยะยาว (60 วัน): เปิด developers.facebook.com/tools/debug/accesstoken วาง token แล้วกด Debug → กด "Extend Access Token" ด้านล่าง แล้วใช้ token ใหม่ที่ได้';
async function metaShortLived(token) {
  try {
    const d = (await request(`https://graph.facebook.com/${GRAPH}/debug_token?input_token=${encodeURIComponent(token)}`, {headers:auth(token)})).data;
    const exp = Number(d?.expires_at || 0) * 1000; // 0 = never expires
    return exp && exp < Date.now() + 24*3600e3 ? new Date(exp) : null;
  } catch (e) { if (['190','102'].includes(e.platformCode)) throw e; return null; }
}
/** How long this channel's token lasts, asked from the platform where it can tell:
 *  {valid, expires_at (ms, 0 = never, null = unknown), source: 'platform'|'saved', scopes?} */
export async function tokenInfo(platform, c) {
  const token = c.access_token;
  const meta = (platform === 'facebook' || platform === 'instagram') && !(platform === 'instagram' && igApi(c) === 'instagram');
  if (meta) {
    const d = (await request(`https://graph.facebook.com/${GRAPH}/debug_token?input_token=${encodeURIComponent(token)}`, {headers:auth(token)})).data || {};
    // non-secret facts Meta returns, kept so the owner can compare them with the Access Token Debugger
    const id = v => /^\d{1,30}$/.test(String(v || '')) ? String(v) : undefined;
    return { valid: d.is_valid !== false, expires_at: Number(d.expires_at || 0) * 1000, source: 'platform', scopes: Array.isArray(d.scopes) ? d.scopes.slice(0, 30) : undefined,
      app_id: id(d.app_id), type: /^[A-Z]{3,12}$/.test(String(d.type || '')) ? d.type : undefined, issued_at: d.issued_at ? Number(d.issued_at) * 1000 : undefined, data_access_expires_at: d.data_access_expires_at ? Number(d.data_access_expires_at) * 1000 : undefined };
  }
  // Instagram Login / YouTube / TikTok: no lifetime lookup here; a cheap identity call proves the token still works.
  await identity(platform, c);
  return { valid: true, expires_at: c.expires_at || null, source: 'saved' };
}
const timeTH = d => d.toLocaleString('th-TH', {timeZone:'Asia/Bangkok', dateStyle:'short', timeStyle:'short'});
const tt = (path, token, body = {}) => request(`https://open.tiktokapis.com/v2/${path}/`, { method:'POST', headers:{...auth(token),'Content-Type':'application/json'},body:JSON.stringify(body) });
// Catch the common mix-up (a token from another platform pasted into this profile) before the platform's bare 401.
const tokenKind = t => /^IG/.test(t) ? 'instagram' : /^EAA/.test(t) ? 'meta' : /^ya29\./.test(t) ? 'google' : /^act\./.test(t) ? 'tiktok' : null;
const KIND_NAME = {instagram:'Instagram (Instagram Login)', meta:'Facebook / Meta', google:'Google (YouTube)', tiktok:'TikTok'};
const KIND_OK = {youtube:['google'], tiktok:['tiktok'], facebook:['meta'], instagram:['instagram','meta']};
export function wrongToken(platform, token) {
  const k = tokenKind(String(token || ''));
  if (!k || KIND_OK[platform]?.includes(k)) return null;
  const hint = k === 'instagram' || (k === 'meta' && platform !== 'facebook') ? ' ถ้าจะเชื่อม Instagram ให้สร้างโปรไฟล์ที่เลือกแพลตฟอร์ม Instagram (Reels) แล้วเชื่อมที่โปรไฟล์นั้น' : '';
  return `token นี้เป็นของ ${KIND_NAME[k]} แต่โปรไฟล์นี้เป็น ${{youtube:'YouTube',tiktok:'TikTok',facebook:'Facebook Page',instagram:'Instagram'}[platform]}${hint}`;
}
export async function identity(platform, credentials) {
  const token = credentials.access_token;
  const wrong = wrongToken(platform, token); if (wrong) throw new Error(wrong);
  if (platform === 'youtube') {
    const r = await request('https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true', {headers:auth(token)});
    if (!r.items?.length) throw new Error('บัญชีนี้ยังไม่มีช่อง YouTube');
    return { external_id:r.items[0].id, name:r.items[0].snippet.title };
  }
  if (platform === 'instagram') {
    const base = igBase(credentials), want = String(credentials.ig_user_id || '');
    if (igApi(credentials) === 'instagram') {
      const r = await request(`${base}/me?fields=user_id,username,account_type`, {headers:auth(token)});
      const id = String(r.user_id || r.id || '');
      if (!id || (want && want !== id)) throw new Error('Instagram token ไม่ตรงกับ Instagram account ID ที่ระบุ');
      return {external_id:id, name:r.username ? `@${r.username}` : id};
    }
    const short = await metaShortLived(token);
    if (short) throw new Error(`token นี้เป็นแบบชั่วคราว หมดอายุ ${timeTH(short)} · ${LONG_LIVED_HELP}`);
    if (want && !/^\d{5,30}$/.test(want)) throw new Error('Instagram account ID ต้องเป็นตัวเลข หรือเว้นว่างไว้ให้ระบบหาเอง');
    if (want) {
      try {
        const r = await request(`${base}/${want}?fields=id,username`, {headers:auth(token)});
        if (String(r.id) === want && r.username) return {external_id:want, name:`@${r.username}`};
      } catch (e) { if (['190','102','10','200'].includes(e.platformCode)) throw e; } // bad token: say so; wrong ID: look it up below
    }
    // Find the IG professional account(s) linked to the Page(s) this token can see (Page token: me; User token: me/accounts).
    const found = new Map();
    const add = (ig) => { if (ig?.id) found.set(String(ig.id), ig.username || String(ig.id)); };
    try { add((await request(`${base}/me?fields=instagram_business_account{id,username}`, {headers:auth(token)})).instagram_business_account); } catch (e) { if (['190','102'].includes(e.platformCode)) throw e; }
    if (!found.size) { try { for (const pg of (await request(`${base}/me/accounts?fields=name,instagram_business_account{id,username}&limit=100`, {headers:auth(token)})).data || []) add(pg.instagram_business_account); } catch (e) { if (['190','102'].includes(e.platformCode)) throw e; } }
    if (!found.size) throw new Error('ไม่พบบัญชี Instagram ที่ผูกกับเพจของ token นี้ · เช็กว่า IG เป็นบัญชีมืออาชีพ ผูกกับ Facebook Page แล้ว และ token มีสิทธิ์ instagram_basic, pages_show_list');
    if (found.size > 1) throw new Error(`token นี้เห็นบัญชี IG หลายบัญชี ใส่ Instagram account ID ของบัญชีที่ต้องการ: ${[...found].map(([id, u]) => `@${u} = ${id}`).join(' · ')}`);
    const [[id, username]] = found;
    if (want && want !== id) throw new Error(`ID ที่ใส่ (${want}) ไม่ใช่บัญชี IG ของเพจนี้ · บัญชี IG ที่ผูกกับเพจคือ @${username} = ${id} ลองเว้นช่อง ID ว่างแล้วกดใหม่`);
    return {external_id:id, name:`@${username}`};
  }
  if (platform === 'facebook') {
    const r = await request(`https://graph.facebook.com/${GRAPH}/me?fields=id,name,category`,{headers:auth(token)});
    if (!credentials.page_id || r.id !== credentials.page_id || !r.category) throw new Error('ต้องใช้ Page access token ที่ตรงกับ Page ID');
    const short = await metaShortLived(token);
    if (short) throw new Error(`token นี้เป็นแบบชั่วคราว หมดอายุ ${timeTH(short)} · ${LONG_LIVED_HELP} (แล้วเรียก me/accounts ด้วย token ใหม่เพื่อเอา Page token ซึ่งจะไม่หมดอายุ)`);
    return {external_id:r.id,name:r.name};
  }
  const r = await tt('post/publish/creator_info/query',token);
  if (!r.data?.creator_username) throw new Error('ไม่พบผู้สร้าง TikTok หรือ token ไม่มีสิทธิ์ video.publish');
  return {external_id:r.data.creator_username,name:r.data.creator_nickname,creator:r.data};
}
export async function refresh(platform, c) {
  if (platform === 'instagram') {
    // Instagram Login tokens last 60 days and can be extended (no app secret needed); Facebook Login tokens cannot be refreshed here.
    if (!c.expires_at) return c;
    if (c.expires_at <= Date.now()+120000) throw new Error('Instagram token หมดอายุ กรุณาเชื่อมใหม่');
    if (igApi(c) !== 'instagram' || c.expires_at > Date.now()+7*864e5) return c;
    const r = await request(`https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=${encodeURIComponent(c.access_token)}`);
    if (!r.access_token) throw new Error('Refresh token failed');
    return {...c,access_token:r.access_token,expires_at:Date.now()+Number(r.expires_in||5184000)*1000};
  }
  if (!c.expires_at || c.expires_at > Date.now()+120000) return c;
  if (!c.refresh_token || !c.client_id || !c.client_secret) throw new Error('Token หมดอายุ กรุณาเชื่อมช่องใหม่');
  if (platform === 'facebook') throw new Error('Page token หมดอายุ กรุณาเชื่อมใหม่');
  const params = {grant_type:'refresh_token',refresh_token:c.refresh_token,client_secret:c.client_secret};
  params[platform === 'youtube' ? 'client_id' : 'client_key'] = c.client_id;
  const r = await request(platform === 'youtube' ? 'https://oauth2.googleapis.com/token' : 'https://open.tiktokapis.com/v2/oauth/token/', {method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(params)});
  if (!r.access_token) throw new Error('Refresh token failed');
  return {...c,access_token:r.access_token,refresh_token:r.refresh_token || c.refresh_token,expires_at:Date.now()+Number(r.expires_in)*1000};
}
function uploadURL(value, domains) {
  const u = new URL(value);
  if (u.protocol !== 'https:' || !domains.some(d=>u.hostname===d || u.hostname.endsWith('.'+d))) throw new Error('Unexpected platform upload host');
  return u.href;
}
export async function publish(channel, credentials, post, file, checkpoint, mediaUrl) {
  const token=credentials.access_token, size=fs.statSync(file).size;
  if(channel.platform==='youtube') {
    const r=await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(30000),headers:{...auth(token),'Content-Type':'application/json','X-Upload-Content-Length':String(size),'X-Upload-Content-Type':'video/mp4'},
      body:JSON.stringify({snippet:{title:post.title,description:post.description},status:{privacyStatus:post.privacy,selfDeclaredMadeForKids:post.made_for_kids,containsSyntheticMedia:post.ai_generated}})
    });
    if(!r.ok) throw new Error(`YouTube init HTTP ${r.status}`);
    const url=uploadURL(r.headers.get('location'),['googleapis.com']);
    const result=await request(url,{method:'PUT',headers:{...auth(token),'Content-Type':'video/mp4','Content-Length':String(size)},body:fs.createReadStream(file),duplex:'half'});
    if(!result.id) throw new Error('YouTube returned no video ID');
    await checkpoint(result.id);
    return {remote_id:result.id,url:`https://www.youtube.com/watch?v=${encodeURIComponent(result.id)}`,state:'processing'};
  }
  if(channel.platform==='instagram') {
    if(mediaUrl){const u=new URL(mediaUrl);if(u.protocol!=='https:'||['localhost','127.0.0.1','[::1]'].includes(u.hostname))throw new Error('Instagram ดาวน์โหลดไฟล์จาก local ไม่ได้ ต้องอัปโหลดไฟล์ไปเซิร์ฟเวอร์ HTTPS ที่ Meta เข้าถึงได้ก่อนโพสต์');}
    const base=igBase(credentials), ig=encodeURIComponent(channel.external_id);
    const lim=(await request(`${base}/${ig}/content_publishing_limit?fields=quota_usage,config`,{headers:auth(token)})).data?.[0];
    if(Number.isFinite(lim?.quota_usage)&&Number.isFinite(lim?.config?.quota_total)&&lim.quota_usage>=lim.config.quota_total) throw new Error('Instagram: ครบโควตาโพสต์ผ่าน API ใน 24 ชั่วโมงแล้ว ส่งใหม่ภายหลัง');
    if(mediaUrl) {
      // Meta pulls the file from our signed link. Pushing to rupload.facebook.com started failing (ProcessingFailedError, 0 bytes received) in Nov 2026.
      const {body,...type}=form({media_type:'REELS',video_url:mediaUrl,caption:igCaption(post),share_to_feed:'true'});
      const r=await request(`${base}/${ig}/media`,{method:'POST',headers:{...auth(token),...type},body});
      if(!r.id) throw new Error('Instagram returned no media container');
      await checkpoint(r.id);
      return {remote_id:r.id,state:'processing'};
    }
    const {body,...type}=form({media_type:'REELS',upload_type:'resumable',caption:igCaption(post),share_to_feed:'true'});
    const r=await request(`${base}/${ig}/media`,{method:'POST',headers:{...auth(token),...type},body});
    if(!r.id||!r.uri) throw new Error('Instagram returned no upload container');
    await checkpoint(r.id);
    const url=uploadURL(r.uri,['facebook.com','instagram.com']);
    // A file-backed Blob gives a fixed Content-Length (Meta's upload host rejects a chunked stream) without loading the file into memory.
    const up=await fetch(url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(600000),headers:{Authorization:`OAuth ${token}`,offset:'0',file_size:String(size)},body:await openAsBlob(file,{type:'application/octet-stream'})});
    const uj=await up.json().catch(()=>({}));
    if(!up.ok||uj.success===false){const d=uj.debug_info||uj.error||{};const clean=t=>String(t||'').replace(/\b(EAA|IG)[A-Za-z0-9_-]{10,}/g,'[token]');
      throw new Error(`Instagram upload HTTP ${up.status}${d.type?` ${clean(d.type).replace(/[^\w]/g,'').slice(0,40)}`:''}${d.message?`: ${clean(d.message).slice(0,160)}`:''}`);}
    return {remote_id:r.id,state:'processing'};
  }
  if(channel.platform==='facebook') {
    const form=new FormData();
    form.set('source',await openAsBlob(file,{type:'video/mp4'}),'video.mp4');
    form.set('title',post.title); form.set('description',post.description); form.set('published','true');
    const r=await request(`https://graph-video.facebook.com/${GRAPH}/${encodeURIComponent(channel.external_id)}/videos`,{method:'POST',headers:auth(token),body:form});
    if(!r.id) throw new Error('Facebook returned no video ID');
    await checkpoint(r.id);
    return {remote_id:r.id,url:`https://www.facebook.com/watch/?v=${encodeURIComponent(r.id)}`,state:'processing'};
  }
  const info=(await tt('post/publish/creator_info/query',token)).data;
  if(!info.privacy_level_options.includes(post.privacy)) throw new Error('TikTok privacy option is no longer available');
  if(post.duration>info.max_video_post_duration_sec) throw new Error('คลิปยาวเกินที่บัญชี TikTok อนุญาต');
  // TikTok requires the final small remainder to be merged into the last chunk.
  const chunk=10*1024*1024, count=Math.max(1,Math.floor(size/chunk)), chunkSize=count===1?size:chunk;
  const r=await tt('post/publish/video/init',token,{post_info:{title:post.title+(post.description?'\n'+post.description:''),privacy_level:post.privacy,
    disable_comment:info.comment_disabled || !post.allow_comment,disable_duet:info.duet_disabled || !post.allow_duet,disable_stitch:info.stitch_disabled || !post.allow_stitch,
    brand_content_toggle:post.branded,brand_organic_toggle:post.own_brand,is_aigc:post.ai_generated},source_info:{source:'FILE_UPLOAD',video_size:size,chunk_size:chunkSize,total_chunk_count:count}});
  if(!r.data?.publish_id) throw new Error('TikTok returned no publish ID');
  await checkpoint(r.data.publish_id);
  const url=uploadURL(r.data.upload_url,['tiktokapis.com']);
  for(let i=0;i<count;i++) {
    const start=i*chunkSize,end=i===count-1?size-1:(i+1)*chunkSize-1;
    const up=await fetch(url,{method:'PUT',redirect:'error',signal:AbortSignal.timeout(180000),headers:{'Content-Type':'video/mp4','Content-Length':String(end-start+1),'Content-Range':`bytes ${start}-${end}/${size}`},body:fs.createReadStream(file,{start,end}),duplex:'half'});
    await up.arrayBuffer(); if(!up.ok) throw new Error(`TikTok upload HTTP ${up.status}`);
  }
  return {remote_id:r.data.publish_id,state:'processing'};
}
export async function check(channel,c,post) {
  if(channel.platform==='instagram') {
    const base=igBase(c);
    const s=await request(`${base}/${encodeURIComponent(post.remote_id)}?fields=status_code,status`,{headers:auth(c.access_token)});
    if(s.status_code==='ERROR'||s.status_code==='EXPIRED') return {state:'failed',error:`Instagram ${s.status_code}: ${String(s.status||'').slice(0,100)}`};
    if(s.status_code==='PUBLISHED') return {state:'published'}; // published earlier but the answer was lost: never publish twice
    if(s.status_code!=='FINISHED') return {state:'processing'};
    const {body,...type}=form({creation_id:post.remote_id});
    const m=await request(`${base}/${encodeURIComponent(channel.external_id)}/media_publish`,{method:'POST',headers:{...auth(c.access_token),...type},body});
    if(!m.id) throw new Error('Instagram returned no media ID');
    let url; try { url=(await request(`${base}/${encodeURIComponent(m.id)}?fields=permalink`,{headers:auth(c.access_token)})).permalink; } catch {}
    return {state:'published',remote_video_id:m.id,url:/^https:\/\/(www\.)?instagram\.com\//.test(String(url||''))?url:undefined};
  }
  if(channel.platform==='tiktok') {
    const d=(await tt('post/publish/status/fetch',c.access_token,{publish_id:post.remote_id})).data;
    if(d.status==='FAILED') return {state:'failed',error:String(d.fail_reason).slice(0,100)};
    if(d.status==='PUBLISH_COMPLETE') return {state:'published',remote_video_id:d.publicaly_available_post_id?.[0]||null,url:d.publicaly_available_post_id?.[0]?`https://www.tiktok.com/@${encodeURIComponent(channel.external_id)}/video/${encodeURIComponent(d.publicaly_available_post_id[0])}`:undefined};
    return {state:'processing'};
  }
  if(channel.platform==='youtube') {
    const d=(await request(`https://www.googleapis.com/youtube/v3/videos?part=status&id=${encodeURIComponent(post.remote_id)}`,{headers:auth(c.access_token)})).items?.[0];
    if(!d) return {state:'processing'};
    if(['failed','rejected','deleted'].includes(d.status.uploadStatus)) return {state:'failed',error:'YouTube rejected or removed this video'};
    return {state:d.status.uploadStatus==='processed'?'published':'processing',actual_privacy:d.status.privacyStatus};
  }
  const d=await request(`https://graph.facebook.com/${GRAPH}/${encodeURIComponent(post.remote_id)}?fields=status`,{headers:auth(c.access_token)});
  return {state:d.status?.video_status==='ready'?'published':d.status?.video_status==='error'?'failed':'processing'};
}
