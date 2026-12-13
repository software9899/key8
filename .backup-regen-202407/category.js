import {mutate} from './workspace-api.js';
import {logos} from './channel-picker.js';
import {mountConnect} from './connect-dialog.js';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// connected platforms of a channel group as small logos (e.g. IG), so it is clear which channels can post
const connIcons=g=>{const on=(g.accounts||[]).filter(a=>a.connected);return on.length?`<span class="cat-conn" title="เชื่อมแล้ว: ${esc(on.map(a=>PLAT[a.platform]||a.platform).join(', '))}">${on.map(a=>`<svg viewBox="0 0 24 24" role="img" aria-label="${esc(PLAT[a.platform]||a.platform)} เชื่อมแล้ว">${logos[a.platform]||''}</svg>`).join('')}</span>`:'';};
const catId=decodeURIComponent(location.pathname.split('/').pop());
const PLAT={youtube:'YouTube',tiktok:'TikTok',facebook:'Facebook',instagram:'Instagram'};
const STATE={queued:'รอคิว',running:'กำลังทำ',done:'เสร็จแล้ว',error:'ไม่สำเร็จ',cancelled:'ยกเลิกแล้ว'};
// The selected channel lives in the URL (?channel=<group id> or ?concept=<id>): shareable, survives refresh, Back works.
const urlSel=()=>{const q=new URLSearchParams(location.search);return q.get('channel')?{kind:'group',id:q.get('channel')}:q.get('concept')?{kind:'concept',id:q.get('concept')}:null;};
function syncUrl(push){const q=new URLSearchParams(location.search);q.delete('channel');q.delete('concept');if(selected)q.set(selected.kind==='concept'?'concept':'channel',selected.id);const u=location.pathname+(q.toString()?'?'+q:'')+location.hash;if(u!==location.pathname+location.search+location.hash)history[push?'pushState':'replaceState'](null,'',u);}
let data,info={can_order:false},jobs=[],timer,selected=urlSel(); // selected = {kind:'group'|'concept', id}

const skillName=id=>data.legacy_styles.find(l=>l.id===id)?.name||data.skills.find(s=>s.id===id)?.name||id;
const conceptById=id=>data.category.channels.find(c=>c.id===id);
const voiceFor=theme=>/หญิง/.test(theme?.voice||'')?'th-TH-PremwadeeNeural':'th-TH-NiwatNeural';
function styleOptions(sel,recommended=[]){
 const rec=recommended.filter(Boolean),opt=(id,label)=>`<option value="${esc(id)}"${id===sel?' selected':''}>${esc(label)}</option>`;
 return (rec.length?`<optgroup label="แนะนำสำหรับช่องแนวนี้">${rec.map((id,i)=>opt(id,(i?'':'★ ')+skillName(id))).join('')}</optgroup>`:'')
  +data.skill_groups.map(g=>{const list=data.skills.filter(s=>s.group===g.id&&!rec.includes(s.id));return list.length?`<optgroup label="${esc(g.name)}">${list.map(s=>opt(s.id,s.name+(s.runner!=='local'?' (เครดิต Genhaha)':''))).join('')}</optgroup>`:'';}).join('')
  +`<optgroup label="ระบบเดิม">${data.legacy_styles.filter(l=>!rec.includes(l.id)).map(l=>opt(l.id,l.name)).join('')}</optgroup>`;
}
const themeBlock=t=>t?`<dl class="theme"><dt>ธีม</dt><dd><b>${esc(t.mood)}</b> · ${esc(t.look)}</dd><dt>เสียง</dt><dd>${esc(t.voice)}</dd><dt>ฮุกเปิด</dt><dd>${esc(t.hook)}</dd><dt>จังหวะ</dt><dd>${esc(t.pace)}</dd><dt>ทำไมคนชอบ</dt><dd>${esc(t.why)}</dd></dl>`:'';

/* ---------- sidebar ---------- */
// top bar: tabs + search filter the channel list (the tab stays in the URL as ?tab=)
let tab=new URLSearchParams(location.search).get('tab')||'all',query='';
function applyBar(){
 document.querySelectorAll('.cat-bar-tabs [data-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===tab)));
 const q=query.trim().toLowerCase(),hit=el=>!q||el.textContent.toLowerCase().includes(q);
 const showMine=tab!=='suggest',showSug=tab==='all'||tab==='suggest';
 let mineShown=0,sugShown=0;
 document.querySelectorAll('#mineList>li').forEach(li=>{const ok=showMine&&hit(li)&&(tab!=='connected'||li.dataset.connected==='1');li.hidden=!ok;if(ok)mineShown++;});
 document.querySelectorAll('#suggestList>li').forEach(li=>{const ok=showSug&&hit(li);li.hidden=!ok;if(ok)sugShown++;});
 $('mineLabel').hidden=!mineShown;$('suggestLabel').hidden=!sugShown;$('makeAll').hidden=!(showSug&&$('makeAll').dataset.want==='1');
 $('sideEmpty').hidden=mineShown+sugShown>0;
}
function renderSide(){
 $('sideTitle').textContent=data.category.name;$('barTitle').textContent=data.category.name;
 $('mineLabel').hidden=!data.groups.length;
 $('mineList').innerHTML=data.groups.map(g=>`<li data-connected="${g.accounts.some(a=>a.connected)?1:0}"><button type="button" data-pick="group:${esc(g.id)}" data-group-menu data-group="${esc(g.id)}" data-group-name="${esc(g.name)}" aria-pressed="${selected?.id===g.id}"><span class="cat-avatar cat-count" title="${g.clips} คลิป" aria-label="${g.clips} คลิป">${g.clips}</span><span><b>${esc(g.name)}${connIcons(g)}</b></span></button></li>`).join('');
 const used=new Set(data.groups.map(g=>g.concept)),todo=data.category.channels.filter(c=>!used.has(c.id));
 $('suggestLabel').textContent=data.category.channels.length?`ช่องแนะนำ กดเพื่อสร้าง (${todo.length})`:'สร้างช่องใหม่';
 $('makeAll').dataset.want=todo.length<2?'0':'1';$('makeAll').hidden=todo.length<2;$('makeAll').textContent=`สร้างทุกช่องที่เหลือ (${todo.length})`;
 $('suggestList').innerHTML=(data.category.channels.length?todo:[{id:'',name:'+ ช่องใหม่ (ตั้งชื่อเอง)',style:''}]).map(c=>`<li><button type="button" class="suggest" data-make="${esc(c.id)}"><span><b>${esc(c.name)}</b><small>${c.style?esc(skillName(c.style)):'เลือกสไตล์ทีหลังได้'}${c.theme?' · '+esc(c.theme.mood):''}</small></span></button></li>`).join('')||'<li class="small">สร้างครบทุกแนวในหมวดนี้แล้ว</li>';
 $('cntMine').textContent=data.groups.length;$('cntConn').textContent=data.groups.filter(g=>g.accounts.some(a=>a.connected)).length;$('cntSuggest').textContent=todo.length;
 applyBar();
}

/* ---------- detail: one of my channels ---------- */
function jobRow(j){const pct=Math.round((j.progress||0)*100),live=j.state==='queued'||j.state==='running';
 return `<article class="skill-job state-${esc(j.state)}"><div><b>${esc(j.title||j.topic)}</b><p class="small">${esc(j.skill_name)} · ${j.seconds} วิ</p><p><span class="pill">${STATE[j.state]||j.state}</span> ${live?`<progress max="100" value="${pct}"></progress> <span class="small">${esc(j.step||'')}</span>`:''}</p>${j.error?`<p class="err">${esc(j.error)}</p>`:''}
 <div class="row">${live?`<button class="btn ghost small" data-cancel="${esc(j.id)}">ยกเลิก</button>`:''}${['error','cancelled'].includes(j.state)?`<button class="btn ghost small" data-retry="${esc(j.id)}">ลองใหม่</button>`:''}</div></div></article>`;}
// ---------- clips not posted yet: post now / schedule to this channel's connected accounts ----------
const POST_STATE={planned:'วางแผนไว้',queued:'รอคิว',held:'พักไว้',uploading:'กำลังส่ง',processing:'แพลตฟอร์มกำลังประมวลผล',review:'ต้องตรวจก่อนส่งซ้ำ',published:'โพสต์แล้ว'};
const postOf=(v,a)=>(data.posts||[]).find(p=>p.job===v.id&&p.channel===a.id);
const localNow=(min=10)=>{const d=new Date(Date.now()+min*60000);d.setSeconds(0,0);return new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,16);};
const postAccounts=g=>g.accounts.filter(a=>a.connected&&a.platform!=='tiktok');
function unpostedClips(g,ids){
 const acc=postAccounts(g),stuck=(v,a)=>['review','held'].includes(postOf(v,a)?.state); // sending stopped: keep the clip here with its error and a retry button
 return data.clips.filter(v=>ids.has(v.channel)&&v.postable&&(acc.length?acc.some(a=>!postOf(v,a)||stuck(v,a)):!(data.posts||[]).some(p=>p.job===v.id)));
}
// re-generate in progress for this clip's project: the newest render of that project is still waiting / running
const regenOf=v=>v?.project?(data.draft_list||[]).find(d=>d.id===v.project&&['waiting_mac','queued','running'].includes(d.render_state)):null;
function regenOverlay(v){const d=regenOf(v);if(!d)return '';const pct=Math.round((d.render_progress||0)*100),mac=data.mac_worker||{};
 const off=d.render_state==='waiting_mac'&&!mac.online;
 const text=d.render_state==='running'?`กำลังสร้างใหม่ ${pct}%`:d.render_state==='queued'?'รอคิวเรนเดอร์':off?'รอเครื่อง Mac':'รอเครื่อง Mac รับงาน…';
 const sub=off?'ยังไม่ได้เปิด key8-worker · พิมพ์ key8-worker ใน Terminal':d.render_state==='running'?(d.render_step||''):'';
 return `<span class="regen-ov${off?' off':''}" role="status"><span class="${off?'regen-warn':'regen-spin'}" aria-hidden="true">${off?'!':''}</span><b>${esc(text)}</b>${sub?`<small>${esc(sub)}</small>`:''}${d.render_state==='running'?`<span class="regen-bar"><i style="width:${pct}%"></i></span>`:''}</span>`;}
const cover=(v,cls)=>`<button type="button" class="${cls}" data-play="${esc(v.id)}" aria-label="เล่นคลิป ${esc(v.title)}">${v.poster_url?`<img loading="lazy" src="${esc(v.poster_url)}" alt="">`:'<span class="noposter"></span>'}${regenOverlay(v)}<span class="play-ic" aria-hidden="true">▶</span>${v.duration?`<span class="dur">${Math.floor(Math.round(v.duration)/60)}:${String(Math.round(v.duration)%60).padStart(2,'0')}</span>`:''}</button>`;
function unpostedSection(g,ids){
 const acc=postAccounts(g),tiktok=g.accounts.some(a=>a.connected&&a.platform==='tiktok');
 const clips=unpostedClips(g,ids);
 if(!clips.length)return '<section class="card"><p class="muted">ไม่มีคลิปที่รอโพสต์ ทุกคลิปโพสต์หรือตั้งเวลาแล้ว ดูแท็บ "สำเร็จ" หรือ "ตั้งเวลาโพสต์แล้ว"</p></section>';
 const none=!acc.length?`<p class="note">ยังไม่ได้เชื่อมบัญชีของช่องนี้ <a href="/channels">เชื่อมบัญชี</a> ก่อนจึงจะโพสต์ได้</p>`:'';
 return `<section class="card"><h2>คลิปที่ยังไม่ได้โพสต์ (${clips.length})</h2>${none}${tiktok?'<p class="small">TikTok ต้องตรวจตัวเลือกของบัญชีทีละคลิป ตั้งโพสต์ TikTok ได้ที่ <a href="/channels">หน้าช่องและโพสต์</a></p>':''}
 <div class="unposted-list">${clips.map(v=>{const todo=acc.filter(a=>!postOf(v,a)),done=acc.filter(a=>postOf(v,a));return `<article class="unposted" data-unposted="${esc(v.id)}">
  ${cover(v,'up-thumb')}
  <div class="up-body"><b>${esc(v.title)}</b>
   ${done.length?`<p class="small">${done.map(a=>{const p=postOf(v,a);return `${esc(PLAT[a.platform])}: ${esc(POST_STATE[p.state]||p.state)}${p.state!=='published'?' '+esc(new Date(p.scheduled_at).toLocaleString('th-TH',{dateStyle:'short',timeStyle:'short'})):''}${p.url?` <a href="${esc(p.url)}" target="_blank" rel="noopener">เปิดโพสต์</a>`:''}${p.error&&p.state!=='published'?`<br><span class="up-err">${esc(p.error)}</span>`:''}${p.state==='review'||p.state==='held'?` <button type="button" class="btn ghost small" data-post-retry="${esc(p.id)}">ส่งใหม่</button>`:''}`;}).join('<br>')}</p>`:''}
   ${todo.length?`<div class="up-to"><span class="small">โพสต์ไป:</span>${todo.map(a=>`<label><input type="checkbox" data-acc="${esc(a.id)}" checked> ${esc(PLAT[a.platform])}${a.name&&a.name.startsWith('@')?' '+esc(a.name):''}</label>`).join('')}
    ${todo.some(a=>a.platform==='youtube')?'<label class="small">ผู้ชม YouTube <select data-yt-privacy><option value="public">สาธารณะ</option><option value="unlisted">ไม่เป็นสาธารณะ</option><option value="private">ส่วนตัว</option></select></label>':''}</div>
   <div class="up-actions"><button type="button" class="btn small" data-post-now>โพสต์ทันที</button><span class="up-or">หรือ</span><button type="button" class="btn ghost small" data-sched-open>ตั้งเวลา</button><span class="up-sched" hidden><input type="datetime-local" data-when value="${localNow(60)}" min="${localNow(0)}" aria-label="วันเวลาที่จะโพสต์"><button type="button" class="btn small" data-post-at>ยืนยันเวลา</button><button type="button" class="btn ghost small" data-sched-reset title="กลับเป็นอีก 1 ชั่วโมงจากตอนนี้">รีเซ็ต</button><button type="button" class="btn ghost small up-x" data-sched-close aria-label="ปิดการตั้งเวลา" title="ปิด">✕</button></span></div>`:''}
   <p class="small up-status" role="status"></p></div></article>`;}).join('')}</div></section>`;
}
async function postClip(btn){
 const box=btn.closest('[data-unposted]'),v=data.clips.find(c=>c.id===box.dataset.unposted),st=box.querySelector('.up-status');
 const accounts=data.groups.flatMap(g=>g.accounts),chosen=[...box.querySelectorAll('input[data-acc]:checked')].map(i=>accounts.find(a=>a.id===i.dataset.acc)).filter(Boolean);
 if(!v)return;if(!chosen.length){st.textContent='เลือกบัญชีที่จะโพสต์ก่อน';return;}
 const now=btn.hasAttribute('data-post-now');let at=new Date();
 if(!now){const w=box.querySelector('[data-when]').value;if(!w){st.textContent='เลือกวันเวลาก่อน';return;}at=new Date(w);if(!(at>Date.now())){st.textContent='เวลาต้องอยู่ในอนาคต';return;}}
 const where=chosen.map(a=>PLAT[a.platform]+(a.name?.startsWith('@')?' '+a.name:'')).join(', ');
 if(!confirm(`${now?'โพสต์ทันที':'ตั้งเวลาโพสต์ '+at.toLocaleString('th-TH',{dateStyle:'medium',timeStyle:'short'})}\n"${v.title}"\nไปที่: ${where}\n\nกดตกลง = ยืนยันว่าตรวจคลิปแล้ว และอนุญาตให้โพสต์ (ติดป้ายว่าสร้างด้วย AI)`))return;
 box.querySelectorAll('button,input,select').forEach(el=>el.disabled=true);st.textContent='กำลังตั้งคิว…';
 const privacy=box.querySelector('[data-yt-privacy]')?.value||'public',fail=[];
 for(const a of chosen){try{await mutate('POST','/api/social/posts',{channel:a.id,job:v.id,title:String(v.title||'คลิป').slice(0,100),description:'',privacy:a.platform==='youtube'?privacy:'public',scheduled_at:at.toISOString(),consent:true,ai_generated:true,made_for_kids:catId==='kids'});}catch(e){fail.push(`${PLAT[a.platform]}: ${e.message}`);}}
 await load();
 const again=document.querySelector(`[data-unposted="${CSS.escape(v.id)}"] .up-status`);
 const msg=fail.length?`ไม่สำเร็จ: ${fail.join(' · ')}`:now?'เข้าคิวแล้ว ระบบจะส่งภายในไม่กี่วินาที ดูสถานะได้ที่หน้าช่องและโพสต์':'ตั้งเวลาแล้ว';
 if(again)again.textContent=msg;else if(!fail.length)alert(msg);else alert(msg);
}

// ---------- channel tabs: clips in the library / scheduled posts / drafts (?view=library|scheduled|drafts) ----------
let view=new URLSearchParams(location.search).get('view')||'library';
// clip search (left of the tabs) and grid/list layout (right); the layout is a per-viewer preference
let clipQuery='',clipLayout='grid';try{clipLayout=localStorage.getItem('kang-clip-layout')==='list'?'list':'grid';}catch{}
const SEARCH_ITEMS='.ch-body .unposted,.ch-body .cat-clip,.ch-body .done-card,.ch-body .post-list li,.ch-body .drafts li';
function applyClipSearch(){
 const q=clipQuery.trim().toLowerCase();let shown=0,total=0;
 document.querySelectorAll(SEARCH_ITEMS).forEach(el=>{total++;const hit=!q||el.textContent.toLowerCase().includes(q);el.hidden=!hit;if(hit)shown++;});
 const note=document.querySelector('.ch-search-none');if(note)note.hidden=!(q&&total&&!shown);
}
const VIEWS=['library','scheduled','published','drafts'];
const when=t=>new Date(t).toLocaleString('th-TH',{dateStyle:'medium',timeStyle:'short'});
function channelTabs(g,ids,clips,live){
 const d=(data.draft_list||[]).filter(x=>ids.has(x.channel)),can=d.filter(x=>x.ready&&(!x.render_state||x.render_state==='error'));
 const posts=(data.posts||[]).filter(p=>ids.has(p.channel)),title=p=>data.clips.find(c=>c.id===p.job)?.title||'คลิป';
 // real posts (you pressed post / schedule) vs calendar ideas the library planner drafted (state 'planned': never sent by itself)
 const upcoming=posts.filter(p=>!['published','planned'].includes(p.state)).sort((a,b)=>a.scheduled_at-b.scheduled_at),plans=posts.filter(p=>p.state==='planned').sort((a,b)=>a.scheduled_at-b.scheduled_at),published=posts.filter(p=>p.state==='published').sort((a,b)=>b.scheduled_at-a.scheduled_at);
 if(!VIEWS.includes(view))view='library';
 const unposted=unpostedClips(g,ids);
 // published posts grouped per clip (one clip can be on several platforms)
 const done=[];for(const p of published){let e=done.find(x=>x.job===p.job);if(!e)done.push(e={job:p.job,posts:[],at:p.scheduled_at});e.posts.push(p);}
 const tabs=[['library','คลิปในคลัง',unposted.length],['scheduled','ตั้งเวลาโพสต์แล้ว',upcoming.length],['published','สำเร็จ',done.length],['drafts','แบบร่าง',d.length]];
 const ic={grid:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg>',list:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="3" rx="1.5"/><rect x="4" y="10.5" width="16" height="3" rx="1.5"/><rect x="4" y="16" width="16" height="3" rx="1.5"/></svg>'};
 const nav=`<div class="ch-bar"><label class="ch-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="m20 20-3.5-3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input type="search" data-clip-search placeholder="ค้นหาคลิป" aria-label="ค้นหาคลิปในช่องนี้" autocomplete="off" value="${esc(clipQuery)}"></label>
 <nav class="ch-tabs" role="tablist" aria-label="คลิปของช่อง">${tabs.map(([id,label,n])=>`<button type="button" role="tab" data-view="${id}" aria-selected="${view===id}">${label} <span class="cnt">${n}</span></button>`).join('')}</nav>
 <div class="ch-layout" role="group" aria-label="รูปแบบการแสดง">${['grid','list'].map(m=>`<button type="button" data-layout="${m}" aria-pressed="${clipLayout===m}" title="${m==='grid'?'แบบตาราง':'แบบรายการ'}" aria-label="${m==='grid'?'แสดงแบบตาราง':'แสดงแบบรายการ'}">${ic[m]}</button>`).join('')}</div></div>`;
 let body='';
 if(view==='library'){
  body=`${unpostedSection(g,ids)}${live.length||clips.length?`<section class="card"><h2>คลิปทั้งหมดในคลัง (${clips.length})</h2><div class="skill-jobs">${live.map(jobRow).join('')}</div><div class="cat-clips">${clips.map(v=>`<button class="cat-clip" data-play="${esc(v.id)}">${v.poster_url?`<img loading="lazy" src="${esc(v.poster_url)}" alt="">`:'<span class="noposter">▶</span>'}${regenOverlay(v)}<span>${esc(v.title)}</span><small>${esc(skillName(v.style))}</small></button>`).join('')}</div></section>`:'<section class="card"><p class="muted">ยังไม่มีคลิปที่เป็นวิดีโอ ดูแท็บ "แบบร่าง" หรือสั่งทำคลิปด้านบน</p></section>'}`;
 }else if(view==='scheduled'){
  const row=(p,cancel)=>`<li><span><b>${esc(title(p))}</b><small>${esc(PLAT[p.platform]||p.platform)} · ${esc(POST_STATE[p.state]||p.state)} · ${esc(when(p.scheduled_at))}</small>${p.error?`<small class="up-err">${esc(p.error)}</small>`:''}</span><span class="row">${p.url?`<a href="${esc(p.url)}" target="_blank" rel="noopener">เปิดโพสต์</a>`:''}${p.state==='review'||p.state==='held'?`<button type="button" class="btn ghost small" data-post-retry="${esc(p.id)}">ส่งใหม่</button>`:''}${cancel&&['planned','queued','held','review'].includes(p.state)?`<button type="button" class="btn ghost small" data-cancel-post="${esc(p.id)}">ยกเลิก</button>`:''}</span></li>`;
  body=`<section class="card"><h2>รอโพสต์ (${upcoming.length})</h2>${upcoming.length?`<ul class="post-list">${upcoming.map(p=>row(p,true)).join('')}</ul>`:'<p class="muted">ยังไม่มีโพสต์ที่ตั้งเวลาไว้ ไปที่แท็บ "คลิปในคลัง" เพื่อโพสต์ทันทีหรือตั้งเวลา</p>'}</section>
  ${plans.length?`<section class="card"><details><summary><b>แผนโพสต์ที่ระบบร่างไว้ (${plans.length})</b> <span class="muted">ยังไม่ส่งจริง ระบบจะไม่โพสต์เอง</span></summary><p class="small">ระบบจัดคลิปลงปฏิทินตามเวลาโพสต์ของช่องไว้เป็นไอเดีย ถ้าอยากโพสต์จริง ไปที่แท็บ "คลิปในคลัง" แล้วกดโพสต์ทันทีหรือตั้งเวลา · ลบแผนที่ไม่ใช้ได้ด้วยปุ่มยกเลิก</p><ul class="post-list">${plans.map(p=>row(p,true)).join('')}</ul></details></section>`:''}
`;
 }else if(view==='published'){
  body=`<section class="card"><h2>โพสต์สำเร็จ (${done.length})</h2>${done.length?`<div class="done-grid">${done.map(e=>{const v=data.clips.find(c=>c.id===e.job);
   return `<article class="done-card">${v?cover(v,'done-thumb'):'<div class="done-thumb gone"><span class="small">ไฟล์หมดอายุแล้ว</span></div>'}<b>${esc(v?.title||title(e.posts[0]))}</b>
   <p class="small">${e.posts.map(p=>`${esc(PLAT[p.platform]||p.platform)} · ${esc(when(p.published_at||p.scheduled_at))}${p.url?` <a href="${esc(p.url)}" target="_blank" rel="noopener">เปิดโพสต์</a>`:''}`).join('<br>')}</p></article>`;}).join('')}</div>`:'<p class="muted">ยังไม่มีโพสต์ที่ขึ้นแล้ว</p>'}</section>`;
 }else{
  body=d.length?`<section class="card"><div class="drafts-head"><h2>บทร่างที่ยังไม่เป็นวิดีโอ (${d.length})</h2>${can.length?`<button type="button" class="btn" data-render-all="${esc(can.map(x=>x.id).join(','))}">เรนเดอร์ทั้งหมด (${can.length})</button>`:''}</div><ul class="drafts">${d.map(x=>`<li><a href="/studio?project=${encodeURIComponent(x.id)}">${esc(x.title)}</a> <span class="pill">${x.render_state==='waiting_mac'?'รอเครื่อง Mac เรนเดอร์':x.render_state==='running'||x.render_state==='queued'?'กำลังเรนเดอร์':x.job_state==='running'?'กำลังทำเป็นวิดีโอ':x.job_state==='queued'?'รอคิวทำวิดีโอ':x.render_state==='error'||x.job_state==='error'?'ทำไม่สำเร็จ':x.ready?'พร้อมเรนเดอร์':'ยังไม่สั่งทำ'}</span>${x.render_state==='running'&&x.render_step?` <span class="small">${esc(x.render_step)}</span>`:x.job_step&&x.job_state!=='done'&&!x.render_state?` <span class="small">${esc(x.job_step)}</span>`:''}${x.render_error?` <span class="small up-err">${esc(x.render_error)}</span>`:''}${x.ready&&(!x.render_state||x.render_state==='error')?` <button type="button" class="btn small" data-render-project="${esc(x.id)}">เรนเดอร์</button>`:''}</li>`).join('')}</ul></section>`:'<section class="card"><p class="muted">ไม่มีแบบร่างค้าง</p></section>';
 }
 return `${nav}<div class="ch-body lay-${clipLayout}"><p class="muted ch-search-none" hidden>ไม่พบคลิปที่ตรงกับคำค้น</p>${body}</div>`;
}
function groupDetail(g){
 const concept=conceptById(g.concept),legacy=g.style.startsWith('legacy:'),skill=data.skills.find(s=>s.id===g.style),ids=new Set(g.accounts.map(a=>a.id));
 const clips=data.clips.filter(v=>ids.has(v.channel)),live=jobs.filter(j=>ids.has(j.channel)&&j.state!=='done');
 const order=legacy?`<p class="small">ช่องนี้ใช้สไตล์ระบบเดิม สร้างคลิปได้ในสตูดิโอ หรือเปลี่ยนเป็นสไตล์จาก Skill ด้านบน</p><a class="btn small" href="${g.style==='legacy:music'?'/music?':'/studio?visual='+esc(g.style.slice(7))+'&'}channel=${encodeURIComponent(g.accounts[0].id)}">เปิดสตูดิโอ</a>`
  :!info.can_order?'<p class="small">การสั่งทำคลิปด้วย Skill เปิดเฉพาะบัญชีเจ้าของระบบ</p>'
  :`<form class="order" data-order="${esc(g.id)}"><label class="grow">หัวข้อคลิปใหม่<input name="topic" list="topicList" maxlength="600" required placeholder="${esc(concept?.topics?.[0]||'พิมพ์หัวข้อ')}"><datalist id="topicList">${(concept?.topics||[]).map(t=>`<option value="${esc(t)}">`).join('')}</datalist></label>
   <label>ความยาว<select name="seconds"><option value="30">30 วิ</option><option value="45" selected>45 วิ</option><option value="60">1 นาที</option><option value="90">1.5 นาที</option></select></label>
   ${skill?.landscape?'<label>สัดส่วน<select name="aspect"><option value="9:16">9:16</option><option value="16:9">16:9</option></select></label>':''}
   <label>เสียง<select name="voice"><option value="th-TH-NiwatNeural"${voiceFor(concept?.theme)==='th-TH-NiwatNeural'?' selected':''}>ชาย</option><option value="th-TH-PremwadeeNeural"${voiceFor(concept?.theme)==='th-TH-PremwadeeNeural'?' selected':''}>หญิง</option></select></label>
   <button class="btn" type="submit">สั่งทำคลิป</button><span class="small" role="status"></span></form>
   <p class="small worker">${info.worker_online?'เครื่องผลิตบน Mac ออนไลน์':'เครื่องผลิตบน Mac ยังไม่ออนไลน์ งานจะรอในคิว (npm run skill-worker)'}</p>`;
 return `<header class="cat-head"><div><h1 data-group-menu data-group="${esc(g.id)}" data-group-name="${esc(g.name)}" title="คลิกขวาเพื่อเปลี่ยนชื่อหรือลบ">${esc(g.name)}</h1>
  <div class="ch-connect">${['facebook','instagram','youtube','tiktok'].map(pl=>{const a=g.accounts.find(x=>x.platform===pl),href=a?`/channels?connect=${encodeURIComponent(a.id)}`:`/channels?connect=${encodeURIComponent(g.accounts[0].id)}&platform=${pl}`;
   return `<a class="ch-conn${a?.connected?' on':''}" href="${href}" data-conn-id="${esc(a?a.id:g.accounts[0].id)}" data-conn-plat="${esc(pl)}" title="${a?.connected?'เปลี่ยน token / ดูวันหมดอายุ':'เชื่อมบัญชี'}"><svg viewBox="0 0 24 24" aria-hidden="true">${logos[pl]||''}</svg>${a?.connected?'✓ ':''}${esc(PLAT[pl])}${a?.connected?'':' · เชื่อม'}</a>`;}).join('')}</div>${concept?`<p class="lead-s">${esc(concept.concept)}</p>`:''}</div>
  <div class="ch-head-actions"><a class="btn small" href="/channels?connect=${encodeURIComponent(g.accounts[0].id)}" data-conn-id="${esc(g.accounts[0].id)}">⚙ ตั้งค่าช่อง</a><a class="btn ghost small" href="/create/${esc(g.legacy_type)}?channel=${encodeURIComponent(g.accounts[0].id)}">โพสต์และปฏิทิน</a></div></header>
 <section class="card"><h2>สไตล์และธีมของช่อง</h2><div class="row"><label class="grow">สไตล์<select data-style="${esc(g.id)}">${styleOptions(g.style,concept?[concept.style,...concept.alt]:[])}</select></label>
  <label>ย้ายหมวด<select data-move="${esc(g.id)}"><option value="">—</option>${data.all_categories.filter(c=>c.id!==catId).map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></label></div>${themeBlock(concept?.theme)}</section>
 <section class="card"><h2>สั่งทำคลิป</h2>${order}</section>
 ${channelTabs(g,ids,clips,live)}`;
}

function render(){
 document.title=data.category.name+' · ก้างวิดีโอ';
 if(!selected||!data.groups.some(g=>g.id===selected.id))selected=data.groups.length?{kind:'group',id:data.groups[0].id}:null;
 syncUrl(false);
 renderSide();
 const keep=[...document.querySelectorAll('[data-unposted]')].map(b=>[b.dataset.unposted,b.querySelector('[data-when]')?.value,[...b.querySelectorAll('input[data-acc]')].map(i=>[i.dataset.acc,i.checked]),b.querySelector('.up-sched')?.hidden===false]);
 const sf=document.activeElement?.matches?.('[data-clip-search]')?document.activeElement.selectionStart:null;
 $('detail').innerHTML=selected?groupDetail(data.groups.find(g=>g.id===selected.id)):`<header class="cat-head"><div><h1>${esc(data.category.name)}</h1><p class="lead-s">ยังไม่มีช่องในหมวดนี้ กดชื่อช่องในรายการ "ช่องแนะนำ" ทางซ้าย ระบบจะถามยืนยันแล้วสร้างช่องพร้อมสไตล์และธีมที่เหมาะให้ทันที</p></div></header>`;
 for(const [id,when,checks,open] of keep){const b=document.querySelector(`[data-unposted="${CSS.escape(id)}"]`);if(!b)continue;const w=b.querySelector('[data-when]');if(w&&when)w.value=when;if(open){const sp=b.querySelector('.up-sched'),ob=b.querySelector('[data-sched-open]');if(sp)sp.hidden=false;if(ob)ob.hidden=true;}for(const [a,on] of checks){const i=b.querySelector(`input[data-acc="${CSS.escape(a)}"]`);if(i)i.checked=on;}}
 applyClipSearch();if(sf!=null){const inp=document.querySelector('[data-clip-search]');if(inp){inp.focus();try{inp.setSelectionRange(sf,sf);}catch{}}}
}

let loadVersion=0;
const infoRequest=fetch('/api/skills',{signal:AbortSignal.timeout(15000)})
 .then(r=>{if(!r.ok)throw Error('โหลดสิทธิ์ไม่สำเร็จ');return r.json();})
 .catch(()=>({can_order:false}))
 .then(value=>{info=value;});
async function load(){
 const version=++loadVersion;
 clearTimeout(timer);
 const refresh=()=>{
  if(version!==loadVersion||!data)return;
  // Preserve edits while refreshing channels and production status independently.
  if(document.activeElement?.closest?.('#detail form'))return;
  render();
 };
 await Promise.allSettled([
  (async()=>{
   try{
    const r=await fetch('/api/categories/'+encodeURIComponent(catId),{signal:AbortSignal.timeout(30000)});
    const body=await r.json();if(!r.ok)throw Error(body.error||'โหลดไม่สำเร็จ');
    if(version!==loadVersion)return;
    data=body;refresh();
   }catch(e){if(version===loadVersion)$('detail').innerHTML=`<p>${esc(e.message)}</p>`;}
  })(),
  (async()=>{
   await infoRequest;
   if(version!==loadVersion)return;
   refresh();
   if(info.can_order){
    try{
     const r=await fetch('/api/skills/jobs',{signal:AbortSignal.timeout(15000)});
     if(!r.ok)throw Error('โหลดคิวไม่สำเร็จ');
     const body=await r.json();if(version!==loadVersion)return;
     jobs=body.jobs||[];refresh();
    }catch{/* Channel navigation remains usable when production status is unavailable. */}
   }
  })()
 ]);
 if(version===loadVersion&&(jobs.some(j=>j.state==='queued'||j.state==='running')||(data?.draft_list||[]).some(d=>['waiting_mac','queued','running'].includes(d.render_state))||document.activeElement?.closest?.('#detail form')))timer=setTimeout(load,8000);
}

// ---------- right-click a clip (library card, all-clips tile, published card): re-generate from the same script / delete ----------
const clipMenu=document.createElement('div');clipMenu.className='genre-context';clipMenu.hidden=true;clipMenu.setAttribute('role','menu');
clipMenu.innerHTML='<button type="button" role="menuitem" data-clip-regen>สร้างใหม่ (re-generate)</button><button type="button" role="menuitem" data-clip-delete>ลบคลิป</button><small role="status"></small>';
document.body.append(clipMenu);let menuClip=null;
const closeClipMenu=()=>{clipMenu.hidden=true;menuClip=null;};
document.addEventListener('contextmenu',e=>{const el=e.target.closest('#detail [data-unposted],#detail .cat-clip,#detail .done-card');if(!el)return;
 const id=el.dataset.unposted||el.dataset.play||el.querySelector('[data-play]')?.dataset.play,v=data?.clips?.find(c=>c.id===id);if(!v)return;
 e.preventDefault();menuClip=v;const regen=clipMenu.querySelector('[data-clip-regen]'),note=clipMenu.querySelector('small');
 const busy=regenOf(v);regen.disabled=!v.project||!!busy;note.textContent=busy?'กำลังสร้างใหม่อยู่ ดูสถานะบนรูปปก':v.project?'สร้างใหม่ = เรนเดอร์จากบทและเสียงเดิม ได้หน้าปกหัวข้อแบบใหม่':'คลิปนี้ทำจาก skill สร้างใหม่จากเมนูนี้ไม่ได้';
 clipMenu.hidden=false;const box=clipMenu.getBoundingClientRect();clipMenu.style.left=Math.max(8,Math.min(e.clientX,innerWidth-box.width-8))+'px';clipMenu.style.top=Math.max(8,Math.min(e.clientY,innerHeight-box.height-8))+'px';clipMenu.querySelector('button:not(:disabled)')?.focus();});
document.addEventListener('pointerdown',e=>{if(!clipMenu.hidden&&!clipMenu.contains(e.target))closeClipMenu();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!clipMenu.hidden)closeClipMenu();});
window.addEventListener('scroll',()=>{if(!clipMenu.hidden)closeClipMenu();},{passive:true});
clipMenu.querySelector('[data-clip-regen]').onclick=async()=>{const v=menuClip;if(!v?.project)return;
 if(!confirm(`สร้างคลิปใหม่จากบทและเสียงเดิม?\n"${v.title}"\n\nคลิปเดิมยังอยู่ ถ้าไม่ใช้แล้วค่อยคลิกขวาลบทีหลังได้`))return;
 const note=clipMenu.querySelector('small');note.textContent='กำลังส่งเรนเดอร์…';
 try{await mutate('POST','/api/projects/'+encodeURIComponent(v.project)+'/render',{confirmed:true});closeClipMenu();await load();}
 catch(err){note.textContent=err.message;}};
clipMenu.querySelector('[data-clip-delete]').onclick=async()=>{const v=menuClip;if(!v)return;
 const live=(data.posts||[]).filter(p=>p.job===v.id&&['queued','uploading','processing'].includes(p.state));
 if(live.length){clipMenu.querySelector('small').textContent='คลิปนี้มีโพสต์ที่กำลังส่งหรือรอคิวอยู่ ยกเลิกโพสต์ก่อนจึงลบได้';return;}
 if(!confirm(`ลบคลิปนี้?\n"${v.title}"\n\nไฟล์วิดีโอ ปก และซับไตเติลบนเซิร์ฟเวอร์จะถูกลบถาวร กู้คืนไม่ได้\nโพสต์ที่ขึ้นบนแพลตฟอร์มแล้วจะยังอยู่ที่แพลตฟอร์ม`))return;
 const note=clipMenu.querySelector('small');note.textContent='กำลังลบ…';
 try{await mutate('DELETE','/api/videos/'+encodeURIComponent(v.id));closeClipMenu();await load();}catch(err){note.textContent=err.message;}};
let connectUI=null;
const getJson=async(method,url,body)=>{if(method!=='GET')return mutate(method,url,body);const r=await fetch(url,{headers:{'x-kang-client':'studio'},signal:AbortSignal.timeout(30000)});const j=await r.json().catch(()=>null);if(!r.ok)throw Error(j?.error||`HTTP ${r.status}`);return j;};
document.addEventListener('click',async e=>{
 const cn=e.target.closest('[data-conn-id]');if(cn&&!e.metaKey&&!e.ctrlKey){e.preventDefault();
  connectUI||=mountConnect({api:getJson,onChange:()=>load(),onDone:m=>{const st=document.querySelector('.ch-connect');if(st)st.title=m;}});
  try{await connectUI.openFor(cn.dataset.connId,cn.dataset.connPlat,{single:!!cn.dataset.connPlat});}catch(err){alert(err.message);}return;}
 const lay=e.target.closest('[data-layout]');if(lay){clipLayout=lay.dataset.layout;try{localStorage.setItem('kang-clip-layout',clipLayout);}catch{}
  const body=document.querySelector('.ch-body');if(body)body.className='ch-body lay-'+clipLayout;document.querySelectorAll('[data-layout]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.layout===clipLayout)));return;}
 const sch=e.target.closest('[data-sched-open],[data-sched-close],[data-sched-reset]');if(sch){const box=sch.closest('.up-actions'),span=box.querySelector('.up-sched'),open=box.querySelector('[data-sched-open]'),inp=box.querySelector('[data-when]');
  if(sch.hasAttribute('data-sched-open')){span.hidden=false;open.hidden=true;inp.min=localNow(0);inp.focus();}
  else if(sch.hasAttribute('data-sched-close')){span.hidden=true;open.hidden=false;open.focus();}
  else{inp.value=localNow(60);inp.focus();}
  return;}
 const post=e.target.closest('[data-post-now],[data-post-at]');if(post){await postClip(post);return;}
 const tab=e.target.closest('.ch-tabs [data-view]');if(tab){view=tab.dataset.view;const q=new URLSearchParams(location.search);if(view==='library')q.delete('view');else q.set('view',view);history.replaceState(null,'',location.pathname+(q.toString()?'?'+q:'')+location.hash);render();return;}
 const cp=e.target.closest('[data-cancel-post]');if(cp){if(!confirm('ยกเลิกโพสต์นี้? คลิปจะกลับไปอยู่ในคลังให้โพสต์ใหม่ได้'))return;cp.disabled=true;try{await mutate('POST','/api/social/posts/'+encodeURIComponent(cp.dataset.cancelPost)+'/cancel',{});await load();}catch(err){alert(err.message);cp.disabled=false;}return;}
 const all=e.target.closest('[data-render-all]');if(all){const ids=all.dataset.renderAll.split(',').filter(Boolean);if(!ids.length||!confirm(`เรนเดอร์บทร่างทั้งหมด ${ids.length} คลิป?\nใช้เครดิตคลิปละ 1 (เครดิตฟรีรายวันก่อน) งานจะไปเรนเดอร์บนเครื่อง Mac ต้องเปิด worker บน Mac ไว้`))return;all.disabled=true;let ok=0;const fail=[];
  for(const [i,id] of ids.entries()){all.textContent=`กำลังส่ง ${i+1}/${ids.length}…`;try{await mutate('POST','/api/projects/'+encodeURIComponent(id)+'/render',{confirmed:true});ok++;}catch(err){fail.push(err.message);}}
  await load();if(fail.length)alert(`ส่งเรนเดอร์แล้ว ${ok} คลิป ไม่สำเร็จ ${fail.length}: ${[...new Set(fail)].join(' · ')}`);return;}
 const rend=e.target.closest('[data-render-project]');if(rend){rend.disabled=true;rend.textContent='กำลังส่ง…';try{await mutate('POST','/api/projects/'+encodeURIComponent(rend.dataset.renderProject)+'/render',{confirmed:true});await load();}catch(err){alert(err.message);rend.disabled=false;rend.textContent='เรนเดอร์';}return;}
 const retry=e.target.closest('[data-post-retry]');if(retry){if(!confirm('ส่งใหม่อีกครั้ง?\n\nเช็กที่ช่องปลายทางก่อนว่ายังไม่มีโพสต์นี้ (กันโพสต์ซ้ำ) กดตกลงถ้าเช็กแล้ว'))return;retry.disabled=true;try{await mutate('POST','/api/social/posts/'+encodeURIComponent(retry.dataset.postRetry)+'/retry',{confirmed:true});await load();}catch(err){alert(err.message);retry.disabled=false;}return;}
 const pick=e.target.closest('[data-pick]');if(pick){const [kind,id]=pick.dataset.pick.split(':');selected={kind,id};syncUrl(true);render();$('detail').scrollIntoView({block:'start'});return;}
 const make=e.target.closest('[data-make]');if(make){const c=conceptById(make.dataset.make);let name=c?.name;
  if(!c){name=prompt('ชื่อช่องใหม่');if(!name?.trim())return;}
  else if(!confirm(`สร้างช่อง "${c.name}"?\n\nสไตล์: ${skillName(c.style)}\nธีม: ${c.theme?.mood||''} · ${c.theme?.look||''}\nแพลตฟอร์ม: YouTube + TikTok + Facebook\n\nเปลี่ยนชื่อ สไตล์ หรือลบได้ภายหลัง`))return;
  make.disabled=true;
  try{const r=await mutate('POST','/api/categories/'+encodeURIComponent(catId)+'/channels',{name:name.trim(),platform:'all',...(c?{concept:c.id,style:c.style}:{style:'stickman'})});const ch=r.channels[0];selected={kind:'group',id:ch.group_id||ch.id};document.dispatchEvent(new Event('channel-list-updated'));await load();}
  catch(err){alert(err.message);make.disabled=false;}return;}
 const p=e.target.closest('[data-play]');if(p){const v=data.clips.find(x=>x.id===p.dataset.play);$('clipTitle').textContent=v.title;$('clipPlayer').src=v.video_url;$('clipPage').href=v.page_url;$('clipDialog').showModal();return;}
 const j=e.target.closest('[data-cancel],[data-retry]');if(j){j.disabled=true;try{await mutate('POST','/api/skills/jobs/'+encodeURIComponent(j.dataset.cancel||j.dataset.retry)+'/'+(j.dataset.cancel?'cancel':'retry'));}catch(err){alert(err.message);}load();}
});
$('makeAll').onclick=async()=>{const b=$('makeAll');if(!confirm(`สร้างทุกช่องแนะนำที่ยังไม่มีในหมวด "${data.category.name}"?\nแต่ละช่องได้สไตล์และธีมที่แนะนำ ลง YouTube + TikTok + Facebook\nเปลี่ยนชื่อ สไตล์ หรือลบได้ภายหลัง`))return;b.disabled=true;try{const r=await mutate('POST','/api/categories/'+encodeURIComponent(catId)+'/channels/all',{});selected=null;document.dispatchEvent(new Event('channel-list-updated'));await load();alert('สร้างแล้ว '+r.created+' ช่อง');}catch(err){alert(err.message);}finally{b.disabled=false;}};
$('closeClip').onclick=()=>$('clipDialog').close();$('clipDialog').onclose=()=>{$('clipPlayer').pause();$('clipPlayer').removeAttribute('src');$('clipPlayer').load();};
document.addEventListener('submit',async e=>{
 const f=e.target.closest('form[data-order]');if(!f)return;e.preventDefault();const g=data.groups.find(x=>x.id===f.dataset.order),note=f.querySelector('[role=status]'),btn=f.querySelector('button');btn.disabled=true;note.textContent='กำลังส่ง…';
 try{const b=Object.fromEntries(new FormData(f));await mutate('POST','/api/skills/jobs',{...b,seconds:Number(b.seconds),skill:g.style,channel:g.accounts[0].id});note.textContent='เข้าคิวแล้ว';f.topic.value='';f.topic.blur();await load();}catch(err){note.textContent=err.message;}finally{btn.disabled=false;}
});
document.addEventListener('change',async e=>{
 const s=e.target.closest('[data-style]');if(s){s.disabled=true;try{await mutate('PUT','/api/social/channel-groups/'+encodeURIComponent(s.dataset.style)+'/style',{style:s.value});s.blur();await load();}catch(err){alert(err.message);}finally{s.disabled=false;}return;}
 const m=e.target.closest('[data-move]');if(m&&m.value){const to=m.options[m.selectedIndex].text;if(!confirm('ย้ายช่องนี้ไปหมวด "'+to+'"?')){m.value='';return;}try{await mutate('POST','/api/social/channel-groups/'+encodeURIComponent(m.dataset.move)+'/move',{to:m.value});selected=null;document.dispatchEvent(new Event('channel-list-updated'));m.blur();await load();}catch(err){alert(err.message);}}
});
document.addEventListener('workspace-live-update',()=>load());
document.querySelector('.cat-bar-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(!b)return;tab=b.dataset.tab;const q=new URLSearchParams(location.search);if(tab==='all')q.delete('tab');else q.set('tab',tab);history.replaceState(null,'',location.pathname+(q.toString()?'?'+q:'')+location.hash);if(data)applyBar();});
$('chSearch').addEventListener('input',e=>{query=e.target.value;if(data)applyBar();});
document.addEventListener('input',e=>{if(e.target.matches?.('[data-clip-search]')){clipQuery=e.target.value;applyClipSearch();}});
window.addEventListener('popstate',()=>{selected=urlSel();if(data)render();});
void load();
