const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=n=>n?new Date(n).toLocaleString('th-TH',{dateStyle:'medium',timeStyle:'short'}):'—';
const form=$('newsForm'),status=m=>{$('status').textContent=m;};
const platformName={youtube:'YouTube',tiktok:'TikTok',facebook:'Facebook',instagram:'Instagram'};
const modeName={prepare:'เตรียมคลิป (รออนุมัติ)',review:'ตรวจทุกคลิปก่อนตั้งเวลา',auto:'โพสต์อัตโนมัติ'};
async function api(url,method='GET',body){const r=await fetch(url,{method,headers:{'Content-Type':'application/json','x-kang-client':'studio'},body:body===undefined?undefined:JSON.stringify(body)});const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.error||'HTTP '+r.status);return j;}
const safeLink=u=>/^https?:\/\//i.test(u||'')?u:'#';
function quota(){const n=Number(form.news_per_day.value)||0,c=Number(form.clips_per_news.value)||0;$('quota').textContent=`ประมาณ ${n*c} คลิปต่อวัน (${n*c*30} คลิปต่อเดือน) · แต่ละคลิปเรียก Claude 2–3 ครั้ง ถ้าใช้แพ็กเกจ Claude Pro อาจใช้โควตารายสัปดาห์หมดก่อน ลองเริ่มจาก 1 ข่าวต่อวันแล้วดูโควตาใน claude.ai`;}
function render(v){
 const s=v.settings;
 $('sections').innerHTML=v.sections.map(x=>`<label><input type="checkbox" name="section" value="${esc(x.id)}"${s.sections.includes(x.id)?' checked':''}>${esc(x.name)}</label>`).join('');
 $('newsdata').textContent=v.newsdata?'(เปิดใช้อยู่)':'(ยังไม่ได้ตั้ง)';
 for(const k of ['run_at','news_per_day','clips_per_news','window_hours','max_age_hours','timing'])form[k].value=s[k];
 form.feeds.value=s.feeds.join('\n');form.blocked.value=s.blocked.join('\n');form.enabled.checked=s.enabled;form.consent.checked=false;
 $('channels').innerHTML=v.channels.length?v.channels.map(c=>`<article><label style="flex-direction:row;align-items:center"><input type="checkbox" name="channel" value="${esc(c.id)}"${s.channels.includes(c.id)?' checked':''}><strong>${esc(c.name)}</strong></label><p>${esc(platformName[c.platform]||c.platform)} · ${esc(c.category_name||'ยังไม่ระบุหมวด')}${c.connected?'':' · <b>ยังไม่เชื่อมบัญชี</b>'}</p><p>โหมด: ${esc(modeName[c.mode]||c.mode)}${c.review_required?' · ต้องอนุมัติรายคลิป':''}</p><p class="muted">เวลาโพสต์ข่าว: ${esc(c.peak.join(' · '))}</p></article>`).join(''):'<p>ยังไม่มีช่องที่รับข่าวได้ <a href="/channels">สร้างช่อง</a></p>';
 $('runs').innerHTML=v.runs.length?v.runs.map(runView).join(''):'<p class="muted">ยังไม่เคยทำงาน</p>';
 status(v.writer_ready?'พร้อมใช้งาน':'ยังไม่ได้เชื่อม Claude สำหรับเขียนบท — ดูข่าวได้แต่สร้างคิวไม่ได้');quota();
}
function runView(r){
 if(r.error)return `<article><h3>${esc(r.day)} · ไม่สำเร็จ</h3><p>${esc(r.error)}</p></article>`;
 const head=`<h3>${esc(r.day)} · ${r.dry?'ตัวอย่าง (ยังไม่สร้างคิว)':'สร้างคิวแล้ว'}</h3><p class="muted">ดึงได้ ${r.fetched} ข่าว${r.errors?.length?' · แหล่งที่ล้มเหลว: '+r.errors.map(e=>esc(e.source)).join(', '):''}</p>`;
 if(r.dry)return `<article>${head}<ol>${r.candidates.map(c=>`<li><a href="${esc(safeLink(c.link))}" target="_blank" rel="noopener noreferrer">${esc(c.title)}</a> — ${esc(c.source)} · ตรง ${c.matches} ช่อง</li>`).join('')||'<li>ไม่มีข่าวที่ตรงกับช่องที่เลือก</li>'}</ol></article>`;
 return `<article>${head}${r.stories.map(st=>`<h4><a href="${esc(safeLink(st.link))}" target="_blank" rel="noopener noreferrer">${esc(st.title)}</a> <small>${esc(st.source)}</small></h4>${st.error||st.skip_reason?`<p>${esc(st.error||'ข้าม: '+st.skip_reason)}</p>`:''}<ul>${st.queued.map(q=>`<li>${esc(date(q.publish_at))} · ${esc(q.channel_name)} (${esc(platformName[q.platform]||q.platform)}) — ${esc(q.topic)}</li>`).join('')}${st.skipped.map(q=>`<li class="muted">ไม่ได้สร้าง · ${esc(q.channel_name)} — ${esc(q.topic)}: ${esc(q.reason)}</li>`).join('')}</ul>`).join('')||'<p>ไม่มีข่าวที่ตรงกับช่องที่เลือก</p>'}</article>`;
}
function body(){const lines=t=>t.split('\n').map(x=>x.trim()).filter(Boolean);return {enabled:form.enabled.checked,consent:form.consent.checked,run_at:form.run_at.value,news_per_day:Number(form.news_per_day.value),clips_per_news:Number(form.clips_per_news.value),window_hours:Number(form.window_hours.value),max_age_hours:Number(form.max_age_hours.value),timing:form.timing.value,sections:[...form.querySelectorAll('[name=section]:checked')].map(x=>x.value),channels:[...form.querySelectorAll('[name=channel]:checked')].map(x=>x.value),feeds:lines(form.feeds.value),blocked:lines(form.blocked.value)};}
async function busy(btn,fn){const all=document.querySelectorAll('button');all.forEach(b=>b.disabled=true);try{await fn();}catch(e){status(e.message);}finally{all.forEach(b=>b.disabled=false);}}
form.addEventListener('submit',e=>{e.preventDefault();busy(null,async()=>{render(await api('/api/news','PUT',body()));status('บันทึกแล้ว');});});
form.addEventListener('input',quota);
$('preview').onclick=()=>busy(null,async()=>{status('กำลังดึงข่าว…');const b=body();await api('/api/news/preview','POST',b);const v=await api('/api/news');$('runs').innerHTML=v.runs.map(runView).join('');status('ดูผลด้านล่าง — การตั้งค่าในฟอร์มยังไม่ถูกบันทึก');});
$('runNow').onclick=()=>busy(null,async()=>{if(!confirm('ดึงข่าวและสร้างคิวคลิปตอนนี้? จะใช้ Claude และงบตามจำนวนคลิปที่ตั้งไว้'))return;await api('/api/news','PUT',body());status('กำลังดึงข่าวและวางแผนคลิป อาจใช้เวลา 1–2 นาที…');const r=await api('/api/news/run','POST',{});render(await api('/api/news'));status(`สร้างคิวแล้ว ${r.stories.reduce((n,s)=>n+s.queued.length,0)} คลิป`);});
api('/api/news').then(render).catch(e=>status(e.message));
