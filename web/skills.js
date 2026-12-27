import {mutate} from './workspace-api.js';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const parts=location.pathname.split('/'),skillId=parts[1]==='create'?parts[3]:null;
const STATE={queued:'รอคิว',running:'กำลังทำ',done:'เสร็จแล้ว',error:'ไม่สำเร็จ',cancelled:'ยกเลิกแล้ว'};
let info,jobs=[],timer;

const ago=t=>{if(!t)return '';const m=Math.round((Date.now()-t)/60000);return m<1?'เมื่อสักครู่':m<60?m+' นาทีที่แล้ว':m<1440?Math.round(m/60)+' ชั่วโมงที่แล้ว':new Date(t).toLocaleDateString('th-TH');};
function workerText(){
 if(!info.can_order)return 'ดูสไตล์ได้ทุกคน ส่วนการสั่งทำคลิปเปิดเฉพาะบัญชีเจ้าของระบบ เพราะงานรันบนเครื่อง Mac ของเจ้าของ';
 return info.worker_online?'เครื่องผลิตออนไลน์ งานใหม่จะเริ่มภายในไม่กี่วินาที':'เครื่องผลิตยังไม่ออนไลน์'+(info.worker_seen?' (เห็นล่าสุด '+ago(info.worker_seen)+')':'')+' งานจะรอในคิว เปิดบน Mac ด้วย: npm run skill-worker';
}

/* ---------- topic → best styles (keyword overlap with each style's "best for" and description) ---------- */
function suggest(topic){
 const t=topic.toLowerCase();
 return info.skills.filter(s=>s.runner==='local').map(s=>{let score=0;for(const w of s.best_for.split(/\s+/).filter(w=>w.length>1))if(t.includes(w.toLowerCase()))score+=3;for(const w of (s.description.match(/[฀-๿a-zA-Z]{3,}/g)||[]))if(w.length>3&&t.includes(w.toLowerCase()))score+=1;return {s,score};})
  .filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,3).map(x=>x.s);
}
function card(s){return `<a class="skill-card" href="/create/skill/${esc(s.id)}"><b>${esc(s.name)}</b><span class="small">${esc(s.best_for)}</span><span class="skill-desc">${esc(s.description)}</span><span class="tags">${s.landscape?'<i>9:16 + 16:9</i>':'<i>9:16</i>'}${s.runner!=='local'?'<i class="warn">ใช้เครดิต Genhaha</i>':''}</span></a>`;}

function renderGallery(){
 $('gallery').hidden=false;$('workerState').textContent=workerText()+(info.ai_note?' · '+info.ai_note:'');
 const q=$('search').value.trim().toLowerCase();const hit=s=>!q||(s.name+' '+s.best_for+' '+s.description+' '+s.id).toLowerCase().includes(q);
 const shown=info.skills.filter(hit);$('count').textContent=shown.length+' / '+info.skills.length+' สไตล์';
 $('groups').innerHTML=info.groups.map(g=>{const list=shown.filter(s=>s.group===g.id);return list.length?`<section class="skill-group"><h2>${esc(g.name)} <span class="small">${list.length}</span></h2><div class="skill-grid">${list.map(card).join('')}</div></section>`:'';}).join('')||'<p>ไม่พบสไตล์ที่ค้นหา</p>';
}
$('search').oninput=()=>renderGallery();
$('suggestForm').onsubmit=e=>{e.preventDefault();const topic=e.target.topic.value.trim();const list=suggest(topic);
 $('suggestions').innerHTML=(list.length?'<p>สไตล์ที่น่าจะเข้ากับหัวข้อนี้</p><div class="skill-grid">'+list.map(card).join('')+'</div>':'<p>ยังจับคู่จากคำในหัวข้อไม่ได้</p>')
 +(info.can_order?`<form id="autoForm" class="row"><button class="btn ghost" type="submit">ให้ AI อ่านหัวข้อแล้วเลือกสไตล์เอง และทำคลิปเลย (45 วินาที)</button><span class="small" role="status"></span></form>`:'');
 const f=$('autoForm');if(f)f.onsubmit=async ev=>{ev.preventDefault();const note=f.querySelector('span');try{await mutate('POST','/api/skills/jobs',{skill:'auto',topic,seconds:45});note.textContent='ส่งเข้าคิวแล้ว ดูความคืบหน้าด้านล่าง';loadJobs();}catch(err){note.textContent=err.message;}};};

/* ---------- one style: details + order form ---------- */
async function renderDetail(){
 const s=skillId==='auto'?{id:'auto',name:'ให้ AI เลือกสไตล์',best_for:'อ่านหัวข้อแล้วเลือก Skill ที่เข้ากับเรื่องที่สุด',description:'ระบบจะอ่านหัวข้อ เลือกสไตล์จาก Skill ทั้งหมดที่ติดตั้งไว้ แล้วทำคลิปด้วยสไตล์นั้น',landscape:true,runner:'local'}:info.skills.find(x=>x.id===skillId);
 if(!s){$('detail').hidden=false;$('skillName').textContent='ไม่พบสไตล์นี้';return;}
 document.title=s.name+' · '+(window.businessName||'ก้างวิดีโอ');$('detail').hidden=false;$('skillName').textContent=s.name;$('skillDesc').textContent=s.description;
 $('skillBest').innerHTML=s.best_for.split(/\s+/).map(w=>`<i>${esc(w)}</i>`).join('');
 $('skillRunner').textContent=s.runner==='local'?'Skill บนเครื่อง · ฟรี':'Genhaha Cloud · ใช้เครดิต';
 $('aspectField').hidden=!s.landscape;$('workerState2').textContent=workerText()+(info.ai_note?' · '+info.ai_note:'');
 const form=$('orderForm');for(const el of form.elements)el.disabled=!info.can_order;
 try{const r=await fetch('/api/social');if(r.ok){const {channels=[]}=await r.json();$('channelSelect').innerHTML='<option value="">ยังไม่ระบุช่อง</option>'+channels.map(c=>`<option value="${esc(c.id)}">${esc(c.name)} · ${esc(c.platform)}</option>`).join('');}}catch{}
 form.onsubmit=async e=>{e.preventDefault();const b=Object.fromEntries(new FormData(form));$('orderBtn').disabled=true;$('orderStatus').textContent='กำลังส่ง…';
  try{await mutate('POST','/api/skills/jobs',{...b,skill:s.id,seconds:Number(b.seconds)});$('orderStatus').textContent='ส่งเข้าคิวแล้ว';form.topic.value='';form.notes.value='';await loadJobs();}
  catch(err){$('orderStatus').textContent=err.message;}finally{$('orderBtn').disabled=false;}};
}

/* ---------- jobs ---------- */
function jobRow(j){
 const pct=Math.round((j.progress||0)*100),live=j.state==='queued'||j.state==='running';
 const media=j.state==='done'&&j.video_url?`<video controls preload="none" playsinline ${j.poster_url?`poster="${esc(j.poster_url)}"`:''} src="${esc(j.video_url)}"></video>`:'';
 const sources=(j.sources||[]).length?`<details><summary>แหล่งที่มา ${j.sources.length}</summary><ul>${j.sources.map(s=>`<li>${s.url?`<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name||s.url)}</a>`:esc(s.name)}</li>`).join('')}</ul></details>`:'';
 const checks=(j.checks||[]).length?`<details><summary>สิ่งที่ตรวจแล้ว</summary><ul>${j.checks.map(c=>`<li>${esc(c)}</li>`).join('')}</ul></details>`:'';
 return `<article class="skill-job state-${esc(j.state)}">${media}<div><b>${esc(j.title||j.topic)}</b><p class="small">${esc(j.skill_name)} · ${j.seconds} วิ · ${esc(j.aspect)} · ${ago(j.created)}</p>
 <p><span class="pill">${STATE[j.state]||j.state}</span> ${live?`<progress max="100" value="${pct}"></progress> <span class="small">${esc(j.step||'')}</span>`:''}</p>
 ${j.ai_switch_note&&!live?`<p class="small">${esc(j.ai_switch_note)}</p>`:''}${j.error?`<p class="err">${esc(j.error)}</p>`:''}${j.summary?`<p class="small">${esc(j.summary)}</p>`:''}${sources}${checks}
 <div class="row">${j.page_url?`<a class="btn small" href="${esc(j.page_url)}" target="_blank" rel="noopener">หน้าดู / ดาวน์โหลด</a>`:''}${live?`<button class="btn ghost small" data-cancel="${esc(j.id)}">ยกเลิก</button>`:''}${['error','cancelled'].includes(j.state)?`<button class="btn ghost small" data-retry="${esc(j.id)}">ลองใหม่</button><button class="btn ghost small" data-dismiss-job="${esc(j.id)}">ลบ</button>`:''}</div></div></article>`;
}
async function loadJobs(){
 clearTimeout(timer);if(!info?.can_order)return;
 try{const r=await fetch('/api/skills/jobs');if(!r.ok)return;jobs=(await r.json()).jobs||[];}catch{return;}
 const mine=skillId&&skillId!=='auto'?jobs.filter(j=>j.skill===skillId):jobs;
 $('jobsCard').hidden=false;$('jobsTitle').textContent=skillId&&skillId!=='auto'?'คลิปสไตล์นี้':'งานจาก Skill ทั้งหมด';
 $('jobs').innerHTML=mine.length?mine.map(jobRow).join(''):'<p class="small">ยังไม่มีงาน</p>';
 if(jobs.some(j=>j.state==='queued'||j.state==='running'))timer=setTimeout(loadJobs,5000);
}
document.addEventListener('click',async e=>{const dj=e.target.closest('[data-dismiss-job]');if(dj){if(!confirm('ลบงานนี้ออกจากรายการ?'))return;dj.disabled=true;try{await mutate('POST','/api/skills/jobs/'+encodeURIComponent(dj.dataset.dismissJob)+'/dismiss');}catch(err){alert(err.message);dj.disabled=false;}loadJobs();}});
document.addEventListener('click',async e=>{const c=e.target.closest('[data-cancel],[data-retry]');if(!c)return;c.disabled=true;try{await mutate('POST','/api/skills/jobs/'+encodeURIComponent(c.dataset.cancel||c.dataset.retry)+'/'+(c.dataset.cancel?'cancel':'retry'));}catch(err){alert(err.message);}loadJobs();});
document.addEventListener('workspace-live-update',()=>loadJobs());

(async()=>{info=await (await fetch('/api/skills')).json();if(skillId)await renderDetail();else renderGallery();loadJobs();})();
