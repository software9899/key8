import {exampleClip} from './workspace-mocks.js';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function postingSequence(posts){const published=posts.filter(p=>p.state==='published').sort((a,b)=>(b.published_at||b.created)-(a.published_at||a.created));const queued=posts.filter(p=>['planned','queued','held','uploading','processing'].includes(p.state)).sort((a,b)=>a.scheduled_at-b.scheduled_at);return [published[2]||null,published[1]||null,published[0]||null,queued[0]||null,queued[1]||null];}
export function stockCount(videos,posts,channelIds,now=Date.now()){const used=new Set(posts.filter(p=>p.state!=='cancelled').map(p=>p.source_job));return new Set(videos.filter(v=>(channelIds.has(v.channel)||(channelIds.has('legacy_library')&&!v.channel))&&v.state==='done'&&!v.purged&&(!v.expires_at||Date.parse(v.expires_at)>now)&&!used.has(v.job_id)).map(v=>v.job_id)).size;}
export function postingTimeline(posts,videos,{type,channelIds=[]}={}){
 const published=posts.filter(p=>p.state==='published').sort((a,b)=>(a.published_at||a.created)-(b.published_at||b.created));
 const queue=posts.filter(p=>['planned','queued','held','uploading','processing'].includes(p.state)).sort((a,b)=>a.scheduled_at-b.scheduled_at);
 const used=new Set([...published,...queue].flatMap(p=>[p.source_job,p.source_project].filter(Boolean)));
 const library=videos.filter(v=>(v.visual_style||'stickman')===type&&(!v.channel||!channelIds.length||channelIds.includes(v.channel))&&!used.has(v.job_id)&&!used.has(v.project_id)).sort((a,b)=>a.created-b.created);
 const items=published.map(p=>({p}));let initial=Math.max(0,items.length-1);
 if(!items.length&&library.length){items.push(...library.map(v=>({v})));initial=items.length-1;}
 items.push(...queue.map(p=>({p})));
 if(published.length)items.push(...library.map(v=>({v})));
 return {items,initial};
}
export function postingStrip(posts,videos,{type,examples=false,stock=0,context={},channelIds=[]}={}){
 const timeline=postingTimeline(posts,videos,{type,channelIds});let {items,initial}=timeline;
 if(!items.length){items=Array.from({length:5},(_,i)=>({sample:examples?exampleClip(type,i,context):null,sampleIndex:i}));initial=2;}
 const cards=items.map(({p,v:library,sample,sampleIndex},i)=>{
 const v=library||(p&&videos.find(v=>v.job_id===p.source_job||(p.source_project&&v.project_id===p.source_project)));
 const title=p?.title||v?.title||sample?.title||'ยังไม่มีคลิป';
 const poster=(v?.cover_art?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(v.cover_art):!v?.purged?v?.poster_url:null)||sample?.poster;
 const video=(!v?.purged?v?.url:undefined)||sample?.video;
 const label=p?.state==='published'?(i===initial?'ล่าสุดที่โพสต์':'โพสต์ก่อนหน้า'):p?.state==='planned'?'แผนโพสต์ · ยังไม่ส่งจริง':p?'รอโพสต์':v?(v.state==='draft'?'โปรเจกต์เดิม · ยังไม่เรนเดอร์':'คลิปเดิม · ยังไม่ได้โพสต์'):'ตัวอย่าง';
 const action=video?'data-strip-play':v?.project_id&&(!p||p.state==='planned')?`data-library-preview="${esc(v.job_id)}"`:p?`data-post-preview="${esc(p.id)}"`:sample?`data-example="${sampleIndex}"`:'disabled';
 return `<article data-clip-key="${esc(p?.id||v?.job_id||`sample-${i}`)}" class="posting-position ${i===initial?'posting-current':''}"><small>${label}</small><button type="button" class="showcase-clip" ${action}><span class="showcase-cover">${poster?`<img src="${esc(poster)}" alt="${esc(title)}" loading="lazy">`:'<span class="clip-empty">ยังไม่มีภาพปก</span>'}${sample?`<span class="mock-badge">${sample.playable?'คลิปจริง · เล่นได้':'ปกตัวอย่าง'}</span>`:''}${p||v||sample?'<span class="clip-play">▶</span>':''}</span><strong>${esc(title)}</strong></button>${video?`<video class="strip-video" src="${esc(video)}" ${poster?`poster="${esc(poster)}"`:''} controls playsinline preload="none" hidden></video>`:''}${p?`<small>${new Date(p.published_at||p.scheduled_at||p.created).toLocaleString('th-TH')}</small>`:''}${p?.reason?`<small>${esc(p.reason)}</small>`:''}</article>`;
 }).join('');
 return `<div class="posting-stage"><button type="button" class="strip-arrow" data-strip-prev aria-label="คลิปก่อนหน้า">‹</button><div class="posting-strip" data-initial="${initial}" tabindex="0" role="region" aria-label="เลื่อนดูคลิป">${cards}</div><button type="button" class="strip-arrow" data-strip-next aria-label="คลิปถัดไป">›</button></div>`;
}
