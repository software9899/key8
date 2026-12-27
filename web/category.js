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
if(!['all','mine','connected'].includes(tab))tab='all';
function applyBar(){
 document.querySelectorAll('.cat-bar-tabs [data-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===tab)));
 const q=query.trim().toLowerCase(),hit=el=>!q||el.textContent.toLowerCase().includes(q);
 let mineShown=0;
 document.querySelectorAll('#mineList>li').forEach(li=>{const ok=hit(li)&&(tab!=='connected'||li.dataset.connected==='1');li.hidden=!ok;if(ok)mineShown++;});
 $('mineLabel').hidden=!mineShown;
 $('sideEmpty').hidden=mineShown>0;
}
function renderSide(){
 $('sideTitle').textContent=data.category.name;$('barTitle').textContent=data.category.name;
 $('mineLabel').hidden=!data.groups.length;
 $('mineList').innerHTML=data.groups.map(g=>`<li data-connected="${g.accounts.some(a=>a.connected)?1:0}"><button type="button" data-pick="group:${esc(g.id)}" data-group-menu data-group="${esc(g.id)}" data-group-name="${esc(g.name)}" aria-pressed="${selected?.id===g.id}"><span class="cat-avatar cat-count" title="${g.clips} คลิป" aria-label="${g.clips} คลิป">${g.clips}</span><span><b>${esc(g.name)}${connIcons(g)}</b></span></button></li>`).join('');
 $('cntMine').textContent=data.groups.length;$('cntConn').textContent=data.groups.filter(g=>g.accounts.some(a=>a.connected)).length;
 applyBar();
}

/* ---------- detail: one of my channels ---------- */
function providerBadge(v){
 const ids=v.ai_providers||(v.ai_provider?[v.ai_provider]:[]),labels={claude:'Claude',anthropic:'Claude',chatgpt:'ChatGPT',openai:'OpenAI'};
 const name=ids.length?ids.map(id=>labels[String(id).toLowerCase()]||String(id)).join(' + '):v.state==='queued'?'รอเลือกค่าย':'ไม่ทราบค่าย';
 const from=v.state!=='queued'&&v.ai_switched_from,note=from?`สลับเพราะโควตา ${labels[from]||from} หมด`:'';
 const tone=ids.length===1&&['claude','chatgpt'].includes(ids[0])?ids[0]:'other';
 return `${v.news_origin?`<span class="news-origin-badge" title="ใช้ข่าวเป็นแนวคิด ไม่ใช่การรับรองเนื้อหา">หัวข้อจากข่าว${v.news_origin.publication_paused?' · รอปรับเนื้อหา / พักโพสต์':''}</span>`:''}<span class="ai-provider-badge ai-provider-${tone}" title="${esc(note||'ค่าย AI ที่ใช้ผลิตคลิปนี้')}">AI · ${esc(name)}${note?' · '+esc(note):''}</span>`;
}
function jobRow(j){const pct=Math.round((j.progress||0)*100),live=j.state==='queued'||j.state==='running';
 return `<article class="skill-job state-${esc(j.state)}"><div>${providerBadge(j)}<b>${esc(j.title||j.topic)}</b><p class="small">${esc(j.skill_name)} · ${j.seconds} วิ</p><p><span class="pill">${STATE[j.state]||j.state}</span> ${live?`<progress max="100" value="${pct}"></progress> <span class="small">${esc(j.step||'')}</span>`:''}</p>${j.error?`<p class="err">${esc(j.error)}</p>`:''}
 <div class="row">${live?`<button class="btn ghost small" data-cancel="${esc(j.id)}">ยกเลิก</button>`:''}${['error','cancelled'].includes(j.state)?`<button class="btn ghost small" data-retry="${esc(j.id)}">ลองใหม่</button><button class="btn ghost small" data-dismiss-job="${esc(j.id)}">ลบ</button>`:''}</div></div></article>`;}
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
const cover=(v,cls)=>`<button type="button" class="${cls}" data-play="${esc(v.id)}" aria-label="เล่นคลิป ${esc(v.title)}">${v.poster_url?`<img loading="lazy" src="${esc(v.poster_url)}" alt="">`:'<span class="noposter"></span>'}${regenOverlay(v)}${providerBadge(v)}<span class="play-ic" aria-hidden="true">▶</span>${v.duration?`<span class="dur">${Math.floor(Math.round(v.duration)/60)}:${String(Math.round(v.duration)%60).padStart(2,'0')}</span>`:''}</button>`;
function unpostedSection(g,ids){
 const acc=postAccounts(g),tiktok=g.accounts.some(a=>a.connected&&a.platform==='tiktok');
 const clips=unpostedClips(g,ids);
 const ideas=(data.news_ideas||[]).filter(i=>ids.includes?ids.includes(i.channel):ids.has(i.channel));
 const ideaPanel=ideas.length?`<div class="news-idea-list"><h3>หัวข้อจากข่าว · รอตรวจแนวคิด</h3><p class="small">ใช้ข่าวตั้งคำถามเพื่อสร้างเนื้อหาใหม่ ยังไม่เป็นไฟล์คลิปและยังไม่อนุมัติโพสต์</p>${ideas.map(i=>`<article class="news-idea-card"><span class="news-origin-badge">หัวข้อจากข่าว</span><b>${esc(i.topic)}</b><p>${esc(i.angle)}</p><small>แนวคิดจาก: ${esc(i.news?.title)}</small></article>`).join('')}</div>`:'';
 const make=`<button type="button" class="btn small" data-open-order="${esc(g.id)}">+ สร้างคลิป</button>`;
 if(!clips.length)return `<section class="card"><div class="drafts-head up-head"><h2>คลิปที่ยังไม่ได้โพสต์ (0)</h2>${make}</div>${ideaPanel}<p class="muted">ยังไม่มีคลิปพร้อมโพสต์ หากเพิ่งสั่งทำ ให้ดูสถานะในรายการงานผลิตด้านบน</p></section>`;
 const none=!acc.length?`<p class="note">ยังไม่ได้เชื่อมบัญชีของช่องนี้ <a href="/channels">เชื่อมบัญชี</a> ก่อนจึงจะโพสต์ได้</p>`:'';
 return `<section class="card"><div class="drafts-head up-head"><h2>คลิปที่ยังไม่ได้โพสต์ (${clips.length})</h2>${make}</div>${ideaPanel}${none}${tiktok?'<p class="small">TikTok ต้องตรวจตัวเลือกของบัญชีทีละคลิป ตั้งโพสต์ TikTok ได้ที่ <a href="/channels">หน้าช่องและโพสต์</a></p>':''}
 <div class="unposted-list">${clips.map(v=>{const todo=acc.filter(a=>!postOf(v,a)),done=acc.filter(a=>postOf(v,a));return `<article class="unposted" data-unposted="${esc(v.id)}">
  ${cover(v,'up-thumb')}
  <div class="up-body"><b>${esc(v.title)}</b>
   ${done.length?`<p class="small">${done.map(a=>{const p=postOf(v,a);return `${esc(PLAT[a.platform])}: ${esc(POST_STATE[p.state]||p.state)}${p.state!=='published'?' '+esc(new Date(p.scheduled_at).toLocaleString('th-TH',{dateStyle:'short',timeStyle:'short'})):''}${p.url?` <a href="${esc(p.url)}" target="_blank" rel="noopener">เปิดโพสต์</a>`:''}${p.error&&p.state!=='published'?`<br><span class="up-err">${esc(p.error)}</span>`:''}${['failed','review','held'].includes(p.state)?` <button type="button" class="btn ghost small" data-post-retry="${esc(p.id)}">ส่งใหม่</button>`:''}`;}).join('<br>')}</p>`:''}
   ${v.news_origin?.publication_paused?'<p class="note">หัวข้อจากข่าว · รอปรับเนื้อหาและเจ้าของอนุมัติ ยังโพสต์ไม่ได้</p>':todo.length?`<div class="up-to"><span class="small">โพสต์ไป:</span>${todo.map(a=>`<label><input type="checkbox" data-acc="${esc(a.id)}" checked> ${esc(PLAT[a.platform])}${a.name&&a.name.startsWith('@')?' '+esc(a.name):''}</label>`).join('')}
    ${todo.some(a=>a.platform==='youtube')?'<label class="small">ผู้ชม YouTube <select data-yt-privacy><option value="public">สาธารณะ</option><option value="unlisted">ไม่เป็นสาธารณะ</option><option value="private">ส่วนตัว</option></select></label>':''}</div>
   <div class="up-actions"><button type="button" class="btn small" data-post-now>โพสต์ทันที</button><span class="up-or">หรือ</span><button type="button" class="btn ghost small" data-sched-open>ตั้งเวลา</button><span class="up-sched" hidden><input type="datetime-local" data-when value="${localNow(60)}" min="${localNow(0)}" aria-label="วันเวลาที่จะโพสต์"><button type="button" class="btn small" data-post-at>ยืนยันเวลา</button><button type="button" class="btn ghost small" data-sched-reset title="กลับเป็นอีก 1 ชั่วโมงจากตอนนี้">รีเซ็ต</button><button type="button" class="btn ghost small up-x" data-sched-close aria-label="ปิดการตั้งเวลา" title="ปิด">✕</button></span></div>`:''}
   <p class="small up-status" role="status"></p></div></article>`;}).join('')}</div></section>`;
}
async function postClip(btn){
 const box=btn.closest('[data-unposted]'),v=data.clips.find(c=>c.id===box.dataset.unposted),st=box.querySelector('.up-status');
 const accounts=data.groups.flatMap(g=>g.accounts),chosen=[...box.querySelectorAll('input[data-acc]:checked')].map(i=>accounts.find(a=>a.id===i.dataset.acc)).filter(Boolean);
 if(!v)return;if(v.news_origin?.publication_paused){st.textContent='พักโพสต์หัวข้อจากข่าว รอเจ้าของอนุมัติ';return;}if(!chosen.length){st.textContent='เลือกบัญชีที่จะโพสต์ก่อน';return;}
 const now=btn.hasAttribute('data-post-now');let at=new Date();
 if(!now){const w=box.querySelector('[data-when]').value;if(!w){st.textContent='เลือกวันเวลาก่อน';return;}at=new Date(w);if(!(at>Date.now())){st.textContent='เวลาต้องอยู่ในอนาคต';return;}}
 const where=chosen.map(a=>PLAT[a.platform]+(a.name?.startsWith('@')?' '+a.name:'')).join(', ');
 if(!confirm(`${now?'โพสต์ทันที':'ตั้งเวลาโพสต์ '+at.toLocaleString('th-TH',{dateStyle:'medium',timeStyle:'short'})}\n"${v.title}"\nไปที่: ${where}\n\nกดตกลง = ยืนยันว่าตรวจคลิปแล้ว และอนุญาตให้โพสต์ (ติดป้ายว่าสร้างด้วย AI)`))return;
 box.querySelectorAll('button,input,select').forEach(el=>el.disabled=true);st.textContent='กำลังตั้งคิว…';
 const privacy=box.querySelector('[data-yt-privacy]')?.value||'public',fail=[];
 for(const a of chosen){try{await mutate('POST','/api/social/posts',{channel:a.id,job:v.id,title:String(v.title||'คลิป').slice(0,100),description:'',privacy:a.platform==='youtube'?privacy:'public',scheduled_at:at.toISOString(),consent:true,ai_generated:true,made_for_kids:catId==='kids'});}catch(e){fail.push(`${PLAT[a.platform]}: ${e.message}`);}}
 await load();
 const again=document.querySelector(`[data-unposted="${CSS.escape(v.id)}"] .up-status`);
 const msg=fail.length?`ไม่สำเร็จ: ${fail.join(' · ')}`:now?'เข้าคิวโพสต์ทันทีแล้ว ตรวจสถานะที่แท็บ คิวโพสต์ / ตั้งเวลา (ยังไม่ถือว่าโพสต์สำเร็จ)':'ตั้งเวลาแล้ว';
 if(again)again.textContent=msg;else if(!fail.length)alert(msg);else alert(msg);
}

// ---------- channel tabs: clips in the library / scheduled posts / drafts (?view=library|scheduled|drafts) ----------
let view=new URLSearchParams(location.search).get('view')||'published';
// clip search (left of the tabs) and grid/list layout (right); the layout is a per-viewer preference
let clipQuery='',clipLayout='grid';try{clipLayout=localStorage.getItem('kang-clip-layout')==='list'?'list':'grid';}catch{}
const SEARCH_ITEMS='.ch-body .skill-job,.ch-body .unposted,.ch-body .cat-clip,.ch-body .done-card,.ch-body .post-list li,.ch-body .drafts li,.ch-body .stats-table tbody tr';
function applyClipSearch(){
 const q=clipQuery.trim().toLowerCase();let shown=0,total=0;
 document.querySelectorAll(SEARCH_ITEMS).forEach(el=>{total++;const hit=(!q||el.textContent.toLowerCase().includes(q))&&(!commentsOnly||view!=='published'||el.dataset.hasComments!=='false');el.hidden=!hit;if(hit)shown++;});
 updateBulkButton();
 const note=document.querySelector('.ch-search-none');if(note)note.hidden=!((q||commentsOnly)&&total&&!shown);
}
const VIEWS=['library','scheduled','published','drafts'];
const PLATS_ORDER=['facebook','instagram','youtube','tiktok'];
const when=t=>new Date(t).toLocaleString('th-TH',{dateStyle:'medium',timeStyle:'short'});
let statsBusy=false,statsProgress='',commentsOnly=false,statsPlatform=new URLSearchParams(location.search).get('platform')||'all',analysisBatch=null;
function bulkPosts(){return [...new Set([...document.querySelectorAll('.stats-table tr[data-stats-post]:not([hidden])')].map(el=>el.dataset.statsPost))];}
function updateBulkButton(){const b=document.querySelector('[data-analyze-all]');if(!b)return;const n=bulkPosts().length;b.textContent=`วิเคราะห์ทั้งหมด (${n} โพสต์)`;b.disabled=!n||analysisBatch?.state==='running';}
function batchPanel(){const b=analysisBatch;return `<div class="batch-analysis"><button type="button" class="btn" data-analyze-all>วิเคราะห์ทั้งหมด</button>${b?.state==='running'?'<button type="button" class="btn ghost small" data-stop-analysis>หยุดคิวหลังโพสต์ปัจจุบัน</button>':''}<span role="status">${b?`${b.state==='running'?'กำลังวิเคราะห์':b.state==='done'?'คิวเสร็จแล้ว':b.state==='cancelled'?'หยุดคิวแล้ว':'คิวหยุด'} · สำเร็จ ${b.done}/${b.total} · ข้าม ${b.skipped} · ไม่สำเร็จ ${b.failed}`:''}${b?.error?' · '+esc(b.error):''}</span><small>ใช้ AI ที่เลือก ทีละโพสต์ · ผลเดิมที่สถิติไม่เปลี่ยนไม่เรียก AI ซ้ำ · ปิดหน้านี้แล้วคิวยังทำงานต่อ</small></div>`;}
function metricWarning(a){
 const m=a.metrics||{},missing=[['views','ยอดดู'],['likes','ยอดถูกใจ'],['comments','ความคิดเห็น'],['shares','ยอดแชร์']].filter(([key])=>!Number.isFinite(m[key])).map(([,label])=>label);
 if(!a.error&&!a.warnings?.length)return '';
 return missing.length?missing.join(' / ')+' ยังดึงไม่ได้ · ค่าที่มีตัวเลขยังใช้งานได้':'อัปเดตบางส่วนไม่สำเร็จ · แสดงค่าที่เก็บล่าสุด';
}
function analysisCell(p){const a=p.engagement?.analysis,running=a?.state==='running',stale=a?.state==='done'&&a.metrics_at!==p.engagement?.collected_at;return `<div class="post-analysis">${a?.text?`<details><summary>${stale?'ผลเดิม · มีสถิติใหม่':'ดูผลวิเคราะห์'}</summary><p>${esc(a.text)}</p><small>${esc(a.provider==='chatgpt'?'ChatGPT':a.provider==='claude'?'Claude':a.provider)} · ${esc(when(a.updated))}</small></details>`:''}${a?.error?`<small class="up-err">${esc(a.error)}</small>`:''}<button type="button" class="btn ghost small" data-analyze-post="${esc(p.id)}" ${running?'disabled':''}>${running?'กำลังวิเคราะห์…':a?.state==='done'&&!stale?'อ่านผลเดิม':'AI วิเคราะห์'}</button><small data-analysis-status></small></div>`;}
function engagementCard(p){
 const a=p.engagement||{},m=a.metrics||{},n=k=>Number.isFinite(m[k])?m[k].toLocaleString('th-TH'):'—';
 return `<div class="clip-engagement${m.views===0?' stats-zero':''}"><b>${esc(PLAT[p.platform]||p.platform)}</b><div class="engagement-numbers"><span>ยอดดู (Views) <strong>${n('views')}</strong></span><span>ถูกใจ (Likes) <strong>${n('likes')}</strong></span><span>ความคิดเห็น <strong>${n('comments')}</strong>${m.comments>0&&p.url?` <a href="${esc(p.url)}" target="_blank" rel="noopener">อ่าน ↗</a>`:''}</span><span>แชร์ <strong>${n('shares')}</strong></span></div><small>${m.views===0?'ยอดดูเป็น 0':m.views>0?'มีคนดูแล้ว':'ยังไม่มียอดดูจาก API'} · ${a.collected_at?'อัปเดต '+esc(when(a.collected_at)):'ยังไม่ได้เก็บสถิติ'}</small>${a.error?`<small class="up-err">อัปเดตไม่สำเร็จ: ${esc(a.error)}</small>`:''}${a.warnings?.length?`<details><summary>${esc(metricWarning(a))}</summary><small>${esc(a.warnings.map(w=>/Analytics HTTP (400: 10|403: 200)$/.test(w)?(p.platform==='facebook'?'ต้องเชื่อม Facebook ใหม่พร้อมสิทธิ์ read_insights':'แอปยังไม่มีสิทธิ์อ่าน Instagram Insights ต้องเปิดสิทธิ์ Insights ใน Meta และเชื่อมบัญชีใหม่'):/shares: Analytics HTTP 400: 100/.test(w)?'API ของโพสต์นี้ไม่ส่งยอดแชร์':w).join(' · '))}</small></details>`:''}${analysisCell(p)}</div>`;
}
function statsTable(done,title){
 return `<div class="stats-table-scroll" role="region" aria-label="ตารางสถิติคลิป เลื่อนแนวนอนได้" tabindex="0"><table class="stats-table"><caption>สถิติแยกตามคลิปและแพลตฟอร์ม</caption><thead><tr><th scope="col">คลิป / ค่าย AI</th><th scope="col">แพลตฟอร์ม</th><th scope="col">Views</th><th scope="col">Likes</th><th scope="col">ความคิดเห็น</th><th scope="col">แชร์</th><th scope="col">อัปเดตล่าสุด</th><th scope="col">โพสต์</th><th scope="col">AI วิเคราะห์</th></tr></thead><tbody>${done.flatMap(e=>{const v=data.clips.find(c=>c.id===e.job);return e.posts.map(p=>{const a=p.engagement||{},m=a.metrics||{},n=k=>Number.isFinite(m[k])?m[k].toLocaleString('th-TH'):'—';return `<tr data-stats-post="${esc(p.id)}" data-has-comments="${m.comments>0}" class="${m.views===0?'stats-zero':''}"><th scope="row"><div class="stats-title">${v?`<button type="button" class="stats-play" data-play="${esc(v.id)}" aria-label="เล่นคลิป ${esc(v.title)}">${v.poster_url?`<img src="${esc(v.poster_url)}" alt="" loading="lazy">`:'▶'}</button>`:''}<div><span>${esc(v?.title||title(p))}</span>${providerBadge(v||{})}</div></div></th><td>${esc(PLAT[p.platform]||p.platform)}</td>${['views','likes','comments','shares'].map(k=>`<td class="stats-number">${k==='comments'&&m.comments>0&&p.url?`<a href="${esc(p.url)}" target="_blank" rel="noopener" title="เปิดโพสต์เพื่ออ่านความคิดเห็น">${n(k)} · อ่าน ↗</a>`:n(k)}${k==='views'&&m.views===0?'<small>ยังไม่มียอดดู</small>':''}</td>`).join('')}<td><small>${a.collected_at?esc(when(a.collected_at)):'ยังไม่มีข้อมูล'}</small>${a.error?'<small class="up-err">อัปเดตไม่สำเร็จ · แสดงค่าที่เก็บล่าสุด</small>':''}${a.warnings?.length?`<small class="muted">${esc(metricWarning(a))}</small>`:''}</td><td>${p.url?`<a href="${esc(p.url)}" target="_blank" rel="noopener">เปิด ↗</a>`:'—'}</td><td>${analysisCell(p)}</td></tr>`;});}).join('')}</tbody></table></div>`;
}
function channelTabs(g,ids,clips,live){
 if(!['all',...PLATS_ORDER].includes(statsPlatform))statsPlatform='all';
 const d=(data.draft_list||[]).filter(x=>ids.has(x.channel)),can=d.filter(x=>x.ready&&(!x.render_state||x.render_state==='error'));
 const posts=(data.posts||[]).filter(p=>ids.has(p.channel)),title=p=>data.clips.find(c=>c.id===p.job)?.title||'คลิป';
 // real posts (you pressed post / schedule) vs calendar ideas the library planner drafted (state 'planned': never sent by itself)
 const upcoming=posts.filter(p=>!['published','planned'].includes(p.state)).sort((a,b)=>a.scheduled_at-b.scheduled_at),plans=posts.filter(p=>p.state==='planned').sort((a,b)=>a.scheduled_at-b.scheduled_at),published=posts.filter(p=>p.state==='published'&&(statsPlatform==='all'||p.platform===statsPlatform)).sort((a,b)=>b.scheduled_at-a.scheduled_at);
 if(!VIEWS.includes(view))view='published';
 const unposted=unpostedClips(g,ids);
 const localAssets=(data.assets||[]).filter(a=>ids.has(a.channel)), availableAssets=(data.assets||[]).filter(a=>!a.channel);
 // published posts grouped per clip (one clip can be on several platforms)
 const done=[];for(const p of published){let e=done.find(x=>x.job===p.job);if(!e)done.push(e={job:p.job,posts:[],at:p.scheduled_at});e.posts.push(p);}
 // one row per clip: the same clip sent to several platforms shows once, with a logo per platform (grey = waiting, colour + Done = posted)
 const sent=[];for(const p of upcoming){if(!sent.some(x=>x.job===p.job))sent.push({job:p.job,posts:posts.filter(q=>q.job===p.job&&q.state!=='planned').sort((a,b)=>PLATS_ORDER.indexOf(a.platform)-PLATS_ORDER.indexOf(b.platform))});}
 const tabs=[['library','คลิปในคลัง',unposted.length+live.length+localAssets.length],['scheduled','คิวโพสต์ / ตั้งเวลา',sent.length],['published','สถิติ / สำเร็จ',done.length],['drafts','แบบร่าง',d.length]];
 const ic={grid:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg>',list:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="3" rx="1.5"/><rect x="4" y="10.5" width="16" height="3" rx="1.5"/><rect x="4" y="16" width="16" height="3" rx="1.5"/></svg>'};
 const nav=`<div class="ch-bar"><label class="ch-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="m20 20-3.5-3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input type="search" data-clip-search placeholder="ค้นหาคลิป" aria-label="ค้นหาคลิปในช่องนี้" autocomplete="off" value="${esc(clipQuery)}"></label>
 <nav class="ch-tabs" role="tablist" aria-label="คลิปของช่อง">${tabs.map(([id,label,n])=>`<button type="button" role="tab" data-view="${id}" aria-selected="${view===id}">${label} <span class="cnt">${n}</span></button>`).join('')}</nav>
 <div class="ch-layout" role="group" aria-label="รูปแบบการแสดง">${['grid','list'].map(m=>`<button type="button" data-layout="${m}" aria-pressed="${clipLayout===m}" title="${m==='grid'?'แบบตาราง':'แบบรายการ'}" aria-label="${m==='grid'?'แสดงแบบตาราง':'แสดงแบบรายการ'}">${ic[m]}</button>`).join('')}</div></div>`;
 let body='';
 if(view==='library'){
  body=(live.length?`<section class="card" aria-label="สถานะการผลิตคลิป"><h2>งานผลิตคลิป (${live.length})</h2><p class="small">งานที่สั่งจะแสดงที่นี่ระหว่างรอคิวและผลิต เมื่อเสร็จแล้วจะปรากฏในคลิปที่ยังไม่ได้โพสต์</p><div class="skill-jobs">${live.map(jobRow).join('')}</div></section>`:'')+unpostedSection(g,ids)+`<section class="card"><div class="drafts-head"><h2>ไฟล์วิดีโอในคลังของช่อง (${localAssets.length})</h2>${availableAssets.length?`<label class="small">เพิ่มไฟล์จากคลัง <select data-asset-select aria-label="เลือกไฟล์จากคลัง"><option value="">เลือกไฟล์</option>${availableAssets.map(a=>`<option value="${esc(a.id)}">${esc(a.title)}</option>`).join('')}</select> <button type="button" class="btn small" data-asset-attach="${esc(g.id)}">ผูกเป็นแบบร่าง</button></label>`:''}</div>${localAssets.length?`<ul class="post-list">${localAssets.map(a=>`<li><span><b>${esc(a.title)}</b><small>ไฟล์เดิมในคลัง · ${a.duration?esc(a.duration)+' วินาที · ':''}ยังไม่ตั้งเวลาและยังไม่เผยแพร่</small><video controls preload="none" style="max-width:220px;max-height:300px" src="${esc(a.asset_url)}"></video></span><button type="button" class="btn ghost small" data-asset-detach="${esc(g.id)}:${esc(a.id)}">ถอดออกจากช่อง</button></li>`).join('')}</ul>`:'<p class="muted">ยังไม่มีไฟล์วิดีโอผูกกับช่องนี้</p>'}</section>`;
 }else if(view==='scheduled'){
  const row=(p,cancel)=>`<li><span><b>${esc(title(p))}</b><small>${esc(PLAT[p.platform]||p.platform)} · ${esc(POST_STATE[p.state]||p.state)} · ${esc(when(p.scheduled_at))}</small>${p.error?`<small class="up-err">${esc(p.error)}</small>`:''}</span><span class="row">${p.url?`<a href="${esc(p.url)}" target="_blank" rel="noopener">เปิดโพสต์</a>`:''}${['failed','review','held'].includes(p.state)?`<button type="button" class="btn ghost small" data-post-retry="${esc(p.id)}">ส่งใหม่</button>`:''}${cancel&&['planned','queued','held','review'].includes(p.state)?`<button type="button" class="btn ghost small" data-cancel-post="${esc(p.id)}">ยกเลิก</button>`:''}</span></li>`;
  const chip=p=>{const done=p.state==='published',err=['failed','review','held'].includes(p.state),t=`${PLAT[p.platform]||p.platform} · ${POST_STATE[p.state]||p.state}${p.error&&!done?' · '+p.error:''}`;
   const inner=`<svg viewBox="0 0 24 24" aria-hidden="true">${logos[p.platform]||''}</svg>${done?'<span>Done</span>':''}`,cls=`ps${done?' done':err?' err':''}`;
   return p.url?`<a class="${cls}" href="${esc(p.url)}" target="_blank" rel="noopener" title="${esc(t)} · เปิดโพสต์">${inner}</a>`:`<span class="${cls}" title="${esc(t)}">${inner}</span>`;};
  const grow=x=>{const wait=x.posts.filter(p=>p.state!=='published'),at=Math.min(...wait.map(p=>p.scheduled_at)),states=[...new Set(wait.map(p=>POST_STATE[p.state]||p.state))];
   const errs=wait.filter(p=>['failed','review','held'].includes(p.state)),can=wait.filter(p=>['queued','held','review'].includes(p.state));
   return `<li><span><b>${esc(title(x.posts[0]))}</b><small>${esc(when(at))} · ${esc(states.join(' / '))}</small>${errs.map(p=>`<small class="up-err">${esc(PLAT[p.platform])}: ${esc(p.error||'')}</small>`).join('')}</span>
   <span class="ps-list">${x.posts.map(chip).join('')}</span>
   <span class="row">${errs.map(p=>`<button type="button" class="btn ghost small" data-post-retry="${esc(p.id)}">ส่งใหม่ ${esc(PLAT[p.platform])}</button>`).join('')}${can.length?`<button type="button" class="btn ghost small" data-cancel-post="${esc(can.map(p=>p.id).join(','))}">ยกเลิก</button>`:''}</span></li>`;};
  body=`<section class="card"><h2>รอโพสต์ (${sent.length})</h2>${sent.length?`<ul class="post-list">${sent.map(grow).join('')}</ul>`:'<p class="muted">ยังไม่มีโพสต์ที่ตั้งเวลาไว้ ไปที่แท็บ "คลิปในคลัง" เพื่อโพสต์ทันทีหรือตั้งเวลา</p>'}</section>
  ${plans.length?`<section class="card"><details><summary><b>แผนโพสต์ที่ระบบร่างไว้ (${plans.length})</b> <span class="muted">ยังไม่ส่งจริง ระบบจะไม่โพสต์เอง</span></summary><p class="small">ระบบจัดคลิปลงปฏิทินตามเวลาโพสต์ของช่องไว้เป็นไอเดีย ถ้าอยากโพสต์จริง ไปที่แท็บ "คลิปในคลัง" แล้วกดโพสต์ทันทีหรือตั้งเวลา · ลบแผนที่ไม่ใช้ได้ด้วยปุ่มยกเลิก</p><ul class="post-list">${plans.map(p=>row(p,true)).join('')}</ul></details></section>`:''}
`;
 }else if(view==='published'){
  body=`<section class="card"><h2>โพสต์สำเร็จ (${done.length})</h2><nav class="stats-platform-tabs" aria-label="แพลตฟอร์มสถิติ">${['all',...PLATS_ORDER].map(pl=>`<button type="button" data-stats-platform="${pl}" aria-pressed="${statsPlatform===pl}">${pl==='all'?'ทุกแพลตฟอร์ม':PLAT[pl]} <span>${posts.filter(p=>p.state==='published'&&(pl==='all'||p.platform===pl)).length}</span></button>`).join('')}</nav>${batchPanel()}<label class="stats-filter"><input type="checkbox" data-comments-only ${commentsOnly?'checked':''}> เฉพาะคลิปที่มีความคิดเห็น (${published.filter(p=>(p.engagement?.metrics?.comments||0)>0).length} โพสต์)</label><button type="button" class="btn" data-refresh-stats ${statsBusy?'disabled':''}>อัปเดตยอดดู / ถูกใจ</button><p class="small" role="status" data-stats-progress>${esc(statsProgress)}</p><p class="small muted">— = ยังไม่มีข้อมูล ไม่ใช่ 0 · แสดงแยกแพลตฟอร์ม เพราะวิธีนับยอดดูต่างกัน · ดึงสถิติไม่ใช้ AI token · ปุ่ม AI วิเคราะห์ใช้โควตา AI ที่เลือกและเก็บผลไว้ ไม่วิเคราะห์อัตโนมัติ · สีแดง = ยอดดู 0 ที่รายงานล่าสุด</p>${done.length?`<div class="done-grid">${done.map(e=>{const v=data.clips.find(c=>c.id===e.job);
   return `<article class="done-card" data-has-comments="${e.posts.some(p=>(p.engagement?.metrics?.comments||0)>0)}">${v?cover(v,'done-thumb'):'<div class="done-thumb gone"><span class="small">ไฟล์หมดอายุแล้ว</span></div>'}<b>${esc(v?.title||title(e.posts[0]))}</b>
   <p class="small">${e.posts.map(p=>`${esc(PLAT[p.platform]||p.platform)} · ${esc(when(p.published_at||p.scheduled_at))}${p.url?` <a href="${esc(p.url)}" target="_blank" rel="noopener">เปิดโพสต์</a>`:''}`).join('<br>')}</p>${e.posts.map(engagementCard).join('')}</article>`;}).join('')}</div>${statsTable(done,title)}`:'<p class="muted">ยังไม่มีโพสต์ที่ขึ้นแล้ว</p>'}</section>`;
 }else{
  body=d.length?`<section class="card"><div class="drafts-head"><h2>บทร่างที่ยังไม่เป็นวิดีโอ (${d.length})</h2>${can.length?`<button type="button" class="btn" data-render-all="${esc(can.map(x=>x.id).join(','))}">เรนเดอร์ทั้งหมด (${can.length})</button>`:''}</div><ul class="drafts">${d.map(x=>`<li><a href="/studio?project=${encodeURIComponent(x.id)}">${esc(x.title)}</a> <span class="pill">${x.render_state==='waiting_mac'?'รอเครื่อง Mac เรนเดอร์':x.render_state==='running'||x.render_state==='queued'?'กำลังเรนเดอร์':x.job_state==='running'?'กำลังทำเป็นวิดีโอ':x.job_state==='queued'?'รอคิวทำวิดีโอ':x.render_state==='error'||x.job_state==='error'?'ทำไม่สำเร็จ':x.ready?'พร้อมเรนเดอร์':'ยังไม่สั่งทำ'}</span>${x.render_state==='running'&&x.render_step?` <span class="small">${esc(x.render_step)}</span>`:x.job_step&&x.job_state!=='done'&&!x.render_state?` <span class="small">${esc(x.job_step)}</span>`:''}${x.render_error?` <span class="small up-err">${esc(x.render_error)}</span>`:''}${x.ready&&(!x.render_state||x.render_state==='error')?` <button type="button" class="btn small" data-render-project="${esc(x.id)}">เรนเดอร์</button>`:''}</li>`).join('')}</ul></section>`:'<section class="card"><p class="muted">ไม่มีแบบร่างค้าง</p></section>';
 }
 return `${nav}<div class="ch-body lay-${clipLayout}"><p class="muted ch-search-none" hidden>ไม่พบคลิปที่ตรงกับคำค้น</p>${body}</div>`;
}
function groupDetail(g){
 const concept=conceptById(g.concept),legacy=g.style.startsWith('legacy:'),skill=data.skills.find(s=>s.id===g.style),ids=new Set(g.accounts.map(a=>a.id));
 const clips=data.clips.filter(v=>ids.has(v.channel)),live=jobs.filter(j=>ids.has(j.channel)&&j.state!=='done');
 return `<header class="cat-head"><div><h1 data-group-menu data-group="${esc(g.id)}" data-group-name="${esc(g.name)}" title="คลิกขวาเพื่อเปลี่ยนชื่อหรือลบ">${esc(g.name)}</h1>
  <div class="ch-connect">${['facebook','instagram','youtube','tiktok'].map(pl=>{const a=g.accounts.find(x=>x.platform===pl),href=a?`/channels?connect=${encodeURIComponent(a.id)}`:`/channels?connect=${encodeURIComponent(g.accounts[0].id)}&platform=${pl}`;
   return `<a class="ch-conn${a?.connected?' on':''}" href="${href}" data-conn-id="${esc(a?a.id:g.accounts[0].id)}" data-conn-plat="${esc(pl)}" title="${a?.connected?'เปลี่ยน token / ดูวันหมดอายุ':'เชื่อมบัญชี'}"><svg viewBox="0 0 24 24" aria-hidden="true">${logos[pl]||''}</svg>${a?.connected?'✓ ':''}${esc(PLAT[pl])}${a?.connected?'':' · เชื่อม'}</a>`;}).join('')}</div>${concept?`<p class="lead-s">${esc(concept.concept)}</p>`:''}</div>
  <div class="ch-head-actions"><button type="button" class="btn ghost small" data-open-settings="${esc(g.id)}">⚙ ตั้งค่า</button><a class="btn ghost small" href="/create/${esc(g.legacy_type)}?channel=${encodeURIComponent(g.accounts[0].id)}">โพสต์และปฏิทิน</a></div></header>
 ${channelTabs(g,ids,clips,live)}`;
}
function orderBlock(g){const concept=conceptById(g.concept),legacy=g.style.startsWith('legacy:'),skill=data.skills.find(x=>x.id===g.style);
return legacy?`<p class="small">ช่องนี้ใช้สไตล์ระบบเดิม สร้างคลิปได้ในสตูดิโอ หรือเปลี่ยนเป็นสไตล์จาก Skill ด้านบน</p><a class="btn small" href="${g.style==='legacy:music'?'/music?':'/studio?visual='+esc(g.style.slice(7))+'&'}channel=${encodeURIComponent(g.accounts[0].id)}">เปิดสตูดิโอ</a>`
  :!info.can_order?'<p class="small">การสั่งทำคลิปด้วย Skill เปิดเฉพาะบัญชีเจ้าของระบบ</p>'
  :`<form class="order" data-order="${esc(g.id)}"><label class="grow">หัวข้อคลิปใหม่ <span class="small muted">(เว้นว่าง = ให้ AI คิดหัวข้อให้)</span><input name="topic" list="topicList" maxlength="600" placeholder="เว้นว่างได้ · เช่น ${esc(concept?.topics?.[0]||'พิมพ์หัวข้อ')}"><datalist id="topicList">${(concept?.topics||[]).map(t=>`<option value="${esc(t)}">`).join('')}</datalist></label>
   <div class="order-row"><label data-ai-count>จำนวนเรื่อง (AI คิด)<select name="count"><option value="1">1 เรื่อง</option><option value="2">2 เรื่อง</option><option value="3" selected>3 เรื่อง</option><option value="5">5 เรื่อง</option><option value="10">10 เรื่อง</option></select></label>
   <label>ความยาว<select name="seconds"><option value="30">30 วิ</option><option value="45">45 วิ</option><option value="60" selected>1 นาที</option><option value="90">1.5 นาที</option></select></label>
   ${skill?.landscape?'<label>สัดส่วน<select name="aspect"><option value="9:16">9:16</option><option value="16:9">16:9</option></select></label>':''}
   <label>เสียง<select name="voice"><option value="th-TH-NiwatNeural"${voiceFor(concept?.theme)==='th-TH-NiwatNeural'?' selected':''}>ชาย</option><option value="th-TH-PremwadeeNeural"${voiceFor(concept?.theme)==='th-TH-PremwadeeNeural'?' selected':''}>หญิง</option></select></label></div>
   <button class="btn" type="submit">สั่งทำคลิป</button><span class="small" role="status"></span></form>
   <p class="small worker">${info.worker_online?'เครื่องผลิตบน Mac ออนไลน์':'เครื่องผลิตบน Mac ยังไม่ออนไลน์ งานจะรอในคิว (npm run skill-worker)'}</p>`;
}
// ---------- popups: settings (style, theme, category, accounts) and "make a clip"; they live outside #detail so the 8 s refresh never closes them ----------
function settingsHtml(g){const concept=conceptById(g.concept);
 return `<h2>ตั้งค่าช่อง · ${esc(g.name)}</h2><div class="row"><label class="grow">สไตล์<select data-style="${esc(g.id)}">${styleOptions(g.style,concept?[concept.style,...concept.alt]:[])}</select></label>
  <label>ย้ายหมวด<select data-move="${esc(g.id)}"><option value="">—</option>${data.all_categories.filter(c=>c.id!==catId).map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></label></div>
  ${themeBlock(concept?.theme)||'<p class="small muted">ยังไม่มีธีมของช่องนี้</p>'}
  <p class="small">บัญชีโซเชียล: <button type="button" class="btn ghost small" data-conn-id="${esc(g.accounts[0].id)}">เชื่อม / เปลี่ยน token</button></p>`;}
function orderHtml(g){return `<h2>สร้างคลิป · ${esc(g.name)}</h2>${orderBlock(g)}`;}
const popup=(id)=>{let d=document.getElementById(id);if(!d){d=document.createElement('dialog');d.id=id;d.className='channel-dialog ch-popup';d.innerHTML='<button type="button" class="ch-popup-x" aria-label="ปิด" data-close-popup>✕</button><div class="ch-popup-body"></div>';document.body.append(d);}return d;};
function openPopup(kind,gid){const g=data.groups.find(x=>x.id===gid);if(!g)return;const d=popup(kind==='order'?'orderPopup':'settingsPopup');d.dataset.group=gid;
 d.querySelector('.ch-popup-body').innerHTML=kind==='order'?orderHtml(g):settingsHtml(g);if(!d.open)d.showModal();d.querySelector(kind==='order'?'input[name=topic],a.btn':'select')?.focus();}
document.addEventListener('click',e=>{const o=e.target.closest('[data-open-order]');if(o){openPopup('order',o.dataset.openOrder);return;}
 const st=e.target.closest('[data-open-settings]');if(st){openPopup('settings',st.dataset.openSettings);return;}
 const x=e.target.closest('[data-close-popup]');if(x){x.closest('dialog').close();return;}
 if(e.target.matches?.('dialog.ch-popup'))e.target.close();}); // click on the backdrop closes

function render(){
 document.title=data.category.name+' · '+(window.businessName||'ก้างวิดีโอ');
 if(!selected||!data.groups.some(g=>g.id===selected.id))selected=data.groups.length?{kind:'group',id:data.groups[0].id}:null;
 syncUrl(false);
 renderSide();
 const keep=[...document.querySelectorAll('[data-unposted]')].map(b=>[b.dataset.unposted,b.querySelector('[data-when]')?.value,[...b.querySelectorAll('input[data-acc]')].map(i=>[i.dataset.acc,i.checked]),b.querySelector('.up-sched')?.hidden===false]);
 const sf=document.activeElement?.matches?.('[data-clip-search]')?document.activeElement.selectionStart:null;
 $('detail').innerHTML=selected?groupDetail(data.groups.find(g=>g.id===selected.id)):`<header class="cat-head"><div><h1>${esc(data.category.name)}</h1><p class="lead-s">ยังไม่มีช่องในหมวดนี้ ใช้ปุ่ม + ช่องใหม่ เพื่อสร้างช่องเมื่อต้องการ</p></div></header>`;
 for(const [id,when,checks,open] of keep){const b=document.querySelector(`[data-unposted="${CSS.escape(id)}"]`);if(!b)continue;const w=b.querySelector('[data-when]');if(w&&when)w.value=when;if(open){const sp=b.querySelector('.up-sched'),ob=b.querySelector('[data-sched-open]');if(sp)sp.hidden=false;if(ob)ob.hidden=true;}for(const [a,on] of checks){const i=b.querySelector(`input[data-acc="${CSS.escape(a)}"]`);if(i)i.checked=on;}}
 {const sp=document.getElementById('settingsPopup');if(sp?.open){const g=data.groups.find(x=>x.id===sp.dataset.group);if(g)sp.querySelector('.ch-popup-body').innerHTML=settingsHtml(g);else sp.close();}}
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
  (async()=>{try{const r=await fetch('/api/social/analysis-batch',{signal:AbortSignal.timeout(15000)});if(r.ok){const b=await r.json();if(version===loadVersion){analysisBatch=b.batch;refresh();}}}catch{}})(),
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
 if(version===loadVersion&&(analysisBatch?.state==='running'||(data?.posts||[]).some(p=>p.engagement?.analysis?.state==='running')||jobs.some(j=>j.state==='queued'||j.state==='running')||(data?.draft_list||[]).some(d=>['waiting_mac','queued','running'].includes(d.render_state))||document.activeElement?.closest?.('#detail form')))timer=setTimeout(load,8000);
 else if(version===loadVersion&&info.can_order)timer=setTimeout(load,15000);
}

// ---------- right-click a clip (library card, all-clips tile, published card): re-generate from the same script / delete ----------
const clipMenu=document.createElement('div');clipMenu.className='genre-context';clipMenu.hidden=true;clipMenu.setAttribute('role','menu');
clipMenu.innerHTML='<button type="button" role="menuitem" data-clip-regen>สร้างใหม่ (re-generate)</button><button type="button" role="menuitem" data-clip-delete>ลบคลิป</button><small role="status"></small>';
document.body.append(clipMenu);let menuClip=null;
const closeClipMenu=()=>{clipMenu.hidden=true;menuClip=null;};
document.addEventListener('contextmenu',e=>{const el=e.target.closest('#detail [data-unposted],#detail .cat-clip,#detail .done-card');if(!el)return;
 const id=el.dataset.unposted||el.dataset.play||el.querySelector('[data-play]')?.dataset.play,v=data?.clips?.find(c=>c.id===id);if(!v)return;
 e.preventDefault();menuClip=v;const regen=clipMenu.querySelector('[data-clip-regen]'),note=clipMenu.querySelector('small');
 const busy=regenOf(v),newer=v.project&&data.clips.some(c=>c.project===v.project&&c.created>v.created);regen.disabled=!v.project||!!busy||newer;note.textContent=busy?'กำลังสร้างใหม่อยู่ ดูสถานะบนรูปปก':newer?'มีคลิปเวอร์ชันใหม่กว่าจากบทเดียวกันแล้ว คลิปนี้เป็นของเก่า ลบได้ถ้าไม่ใช้':v.project?'สร้างใหม่ = เรนเดอร์จากบทและเสียงเดิม ได้หน้าปกหัวข้อแบบใหม่':'คลิปนี้ทำจาก skill สร้างใหม่จากเมนูนี้ไม่ได้';
 clipMenu.hidden=false;const box=clipMenu.getBoundingClientRect();clipMenu.style.left=Math.max(8,Math.min(e.clientX,innerWidth-box.width-8))+'px';clipMenu.style.top=Math.max(8,Math.min(e.clientY,innerHeight-box.height-8))+'px';clipMenu.querySelector('button:not(:disabled)')?.focus();});
document.addEventListener('pointerdown',e=>{if(!clipMenu.hidden&&!clipMenu.contains(e.target))closeClipMenu();});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!clipMenu.hidden)closeClipMenu();});
for(const ev of ['wheel','touchmove'])window.addEventListener(ev,e=>{if(!clipMenu.hidden&&!clipMenu.contains(e.target))closeClipMenu();},{passive:true});
clipMenu.querySelector('[data-clip-regen]').onclick=async()=>{const v=menuClip;if(!v?.project)return;
 if(!confirm(`สร้างคลิปใหม่จากบทและเสียงเดิม?\n"${v.title}"\n\nคลิปเดิมยังอยู่ ถ้าไม่ใช้แล้วค่อยคลิกขวาลบทีหลังได้`))return;
 const note=clipMenu.querySelector('small');note.textContent='กำลังส่งเรนเดอร์…';
 try{await mutate('POST','/api/projects/'+encodeURIComponent(v.project)+'/render',{confirmed:true});closeClipMenu();await load();}
 catch(err){note.textContent=/already rendered/.test(err.message)?'คลิปนี้เรนเดอร์ด้วยแบบล่าสุดอยู่แล้ว ไม่มีอะไรให้สร้างใหม่':err.message;}};
clipMenu.querySelector('[data-clip-delete]').onclick=async()=>{const v=menuClip;if(!v)return;
 const live=(data.posts||[]).filter(p=>p.job===v.id&&['queued','uploading','processing'].includes(p.state));
 if(live.length){clipMenu.querySelector('small').textContent='คลิปนี้มีโพสต์ที่กำลังส่งหรือรอคิวอยู่ ยกเลิกโพสต์ก่อนจึงลบได้';return;}
 if(!confirm(`ลบคลิปนี้?\n"${v.title}"\n\nไฟล์วิดีโอ ปก และซับไตเติลบนเซิร์ฟเวอร์จะถูกลบถาวร กู้คืนไม่ได้\nโพสต์ที่ขึ้นบนแพลตฟอร์มแล้วจะยังอยู่ที่แพลตฟอร์ม`))return;
 const note=clipMenu.querySelector('small');note.textContent='กำลังลบ…';
 try{await mutate('DELETE','/api/videos/'+encodeURIComponent(v.id));closeClipMenu();await load();}catch(err){note.textContent=err.message;}};
let connectUI=null;
const getJson=async(method,url,body)=>{if(method!=='GET')return mutate(method,url,body);const r=await fetch(url,{headers:{'x-kang-client':'studio'},signal:AbortSignal.timeout(30000)});const j=await r.json().catch(()=>null);if(!r.ok)throw Error(j?.error||`HTTP ${r.status}`);return j;};
document.addEventListener('click',async e=>{
 const platform=e.target.closest('[data-stats-platform]');if(platform){statsPlatform=platform.dataset.statsPlatform;const q=new URLSearchParams(location.search);if(statsPlatform==='all')q.delete('platform');else q.set('platform',statsPlatform);history.replaceState(null,'',location.pathname+'?'+q);render();return;}
 const bulk=e.target.closest('[data-analyze-all]');if(bulk){const posts=bulkPosts();if(!posts.length)return;bulk.disabled=true;try{const r=await mutate('POST','/api/social/analysis-batch',{posts});analysisBatch=r.batch;await load();}catch(err){alert(err.message);bulk.disabled=false;}return;}
 const stop=e.target.closest('[data-stop-analysis]');if(stop){stop.disabled=true;try{const r=await mutate('POST','/api/social/analysis-batch/stop',{});analysisBatch=r.batch;await load();}catch(err){alert(err.message);stop.disabled=false;}return;}

 const analyze=e.target.closest('[data-analyze-post]');if(analyze){
  const p=data.posts.find(p=>p.id===analyze.dataset.analyzePost);if(!p)return;
  if(p.engagement?.analysis?.state==='done'&&p.engagement.analysis.metrics_at===p.engagement.collected_at){const detail=analyze.parentElement.querySelector('details');if(detail)detail.open=true;return;}
  analyze.disabled=true;const status=analyze.parentElement.querySelector('[data-analysis-status]');
  try{await mutate('POST','/api/social/posts/'+encodeURIComponent(p.id)+'/analyze',{});await load();}catch(err){status.textContent=err.message;analyze.disabled=false;}return;
 }

 const stats=e.target.closest('[data-refresh-stats]');if(stats){
  if(statsBusy)return;const g=data.groups.find(g=>g.id===selected?.id);if(!g)return;
  const ids=new Set(g.accounts.map(a=>a.id)),posts=data.posts.filter(p=>ids.has(p.channel)&&p.state==='published'&&(statsPlatform==='all'||p.platform===statsPlatform));
  statsBusy=true;stats.disabled=true;let failed=0;
  try{for(let i=0;i<posts.length;i++){
   statsProgress=`กำลังเก็บสถิติ ${i+1}/${posts.length}`;const status=document.querySelector('[data-stats-progress]');if(status)status.textContent=statsProgress;
   try{const result=await mutate('POST','/api/social/posts/'+encodeURIComponent(posts[i].id)+'/metrics',{});if(result.error)failed++;}catch{failed++;}
  }}finally{statsBusy=false;statsProgress=`อัปเดตแล้ว ${posts.length-failed}/${posts.length} โพสต์${failed?' · ดึงไม่ได้ '+failed+' โพสต์':''}`;await load();}return;
 }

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
 const tab=e.target.closest('.ch-tabs [data-view]');if(tab){view=tab.dataset.view;const q=new URLSearchParams(location.search);q.set('view',view);history.replaceState(null,'',location.pathname+(q.toString()?'?'+q:'')+location.hash);render();return;}
 const attach=e.target.closest('[data-asset-attach]');if(attach){const id=document.querySelector('[data-asset-select]')?.value;if(!id){alert('เลือกไฟล์ในคลังก่อน');return;}attach.disabled=true;try{await mutate('POST',`/api/social/channel-groups/${encodeURIComponent(attach.dataset.assetAttach)}/assets/${encodeURIComponent(id)}`,{});await load();}catch(err){alert(err.message);attach.disabled=false;}return;}
 const detach=e.target.closest('[data-asset-detach]');if(detach){const [gid,id]=detach.dataset.assetDetach.split(':');detach.disabled=true;try{await mutate('DELETE',`/api/social/channel-groups/${encodeURIComponent(gid)}/assets/${encodeURIComponent(id)}`);await load();}catch(err){alert(err.message);detach.disabled=false;}return;}
 const cp=e.target.closest('[data-cancel-post]');if(cp){if(!confirm('ยกเลิกโพสต์นี้? คลิปจะกลับไปอยู่ในคลังให้โพสต์ใหม่ได้'))return;cp.disabled=true;try{for(const id of cp.dataset.cancelPost.split(','))await mutate('POST','/api/social/posts/'+encodeURIComponent(id)+'/cancel',{});await load();}catch(err){alert(err.message);cp.disabled=false;}return;}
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
 const dj=e.target.closest('[data-dismiss-job]');if(dj){if(!confirm('ลบงานนี้ออกจากรายการ?'))return;dj.disabled=true;try{await mutate('POST','/api/skills/jobs/'+encodeURIComponent(dj.dataset.dismissJob)+'/dismiss');}catch(err){alert(err.message);dj.disabled=false;}load();return;}
 const j=e.target.closest('[data-cancel],[data-retry]');if(j){j.disabled=true;try{await mutate('POST','/api/skills/jobs/'+encodeURIComponent(j.dataset.cancel||j.dataset.retry)+'/'+(j.dataset.cancel?'cancel':'retry'));}catch(err){alert(err.message);}load();}
});
$('closeClip').onclick=()=>$('clipDialog').close();$('clipDialog').onclose=()=>{$('clipPlayer').pause();$('clipPlayer').removeAttribute('src');$('clipPlayer').load();};
function showOrderedLibrary(g){
 selected={kind:'group',id:g.id};view='library';clipQuery='';syncUrl(false);
 const q=new URLSearchParams(location.search);q.set('view','library');history.replaceState(null,'',location.pathname+'?'+q+location.hash);
}
document.addEventListener('submit',async e=>{
 const f=e.target.closest('form[data-order]');if(!f)return;e.preventDefault();const g=data.groups.find(x=>x.id===f.dataset.order),note=f.querySelector('[role=status]'),btn=f.querySelector('button');btn.disabled=true;note.textContent='กำลังส่ง…';
 try{const {count,...b}=Object.fromEntries(new FormData(f)),job=t=>mutate('POST','/api/skills/jobs',{...b,topic:t,seconds:Number(b.seconds),skill:g.style,channel:g.accounts[0].id});
  if(!b.topic.trim()){
   const ids=new Set(g.accounts.map(a=>a.id)),avoid=[...data.clips.filter(v=>ids.has(v.channel)).map(v=>v.title),...jobs.filter(j=>ids.has(j.channel)).map(j=>j.title||j.topic)].filter(Boolean);
   note.textContent='AI กำลังคิดหัวข้อ…';
   const r=await mutate('POST','/api/ideas',{count:Number(count)||3,channel:g.accounts[0].id,seconds:Number(b.seconds),avoid});
   const topics=(r.topics||[]).map(t=>String(t.topic||t).trim()).filter(Boolean);if(!topics.length)throw Error('AI ไม่ได้ส่งหัวข้อกลับมา ลองใหม่อีกครั้ง');
   const fail=[];for(const [i,t] of topics.entries()){note.textContent=`สั่งทำ ${i+1}/${topics.length}: ${t}`;try{await job(t);}catch(err){fail.push(t+': '+err.message);}}
   await load();note.textContent=`เข้าคิวแล้ว ${topics.length-fail.length} คลิป: ${topics.join(' · ')}${fail.length?` · ไม่สำเร็จ ${fail.length}: ${fail.join(' · ')}`:''}`;
   if(topics.length>fail.length){showOrderedLibrary(g);render();}
   if(!fail.length)setTimeout(()=>f.closest('dialog')?.close(),2500);return;}
  await job(b.topic.trim());showOrderedLibrary(g);note.textContent='เข้าคิวแล้ว';f.topic.value='';f.topic.blur();await load();setTimeout(()=>f.closest('dialog')?.close(),900);}catch(err){note.textContent=err.message;}finally{btn.disabled=false;}
});
document.addEventListener('change',async e=>{
 const s=e.target.closest('[data-style]');if(s){s.disabled=true;try{await mutate('PUT','/api/social/channel-groups/'+encodeURIComponent(s.dataset.style)+'/style',{style:s.value});s.blur();await load();}catch(err){alert(err.message);}finally{s.disabled=false;}return;}
 const m=e.target.closest('[data-move]');if(m&&m.value){const to=m.options[m.selectedIndex].text;if(!confirm('ย้ายช่องนี้ไปหมวด "'+to+'"?')){m.value='';return;}try{await mutate('POST','/api/social/channel-groups/'+encodeURIComponent(m.dataset.move)+'/move',{to:m.value});selected=null;document.dispatchEvent(new Event('channel-list-updated'));m.blur();await load();}catch(err){alert(err.message);}}
});
document.addEventListener('workspace-live-update',()=>load());
document.querySelector('.cat-bar-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(!b)return;tab=b.dataset.tab;const q=new URLSearchParams(location.search);if(tab==='all')q.delete('tab');else q.set('tab',tab);history.replaceState(null,'',location.pathname+(q.toString()?'?'+q:'')+location.hash);if(data)applyBar();});
$('chSearch').addEventListener('input',e=>{query=e.target.value;if(data)applyBar();});
document.addEventListener('change',e=>{if(e.target.matches?.('[data-comments-only]')){commentsOnly=e.target.checked;applyClipSearch();}});
document.addEventListener('input',e=>{if(e.target.matches?.('[data-clip-search]')){clipQuery=e.target.value;applyClipSearch();}});
window.addEventListener('popstate',()=>{selected=urlSel();view=new URLSearchParams(location.search).get('view')||'published';statsPlatform=new URLSearchParams(location.search).get('platform')||'all';if(data)render();});
void load();
