(() => {
 if(window.self!==window.top&&new URLSearchParams(location.search).get('embed')==='1')document.body.classList.add('embedded-studio');
 const sidebar=document.querySelector('.sb'),toggle=sidebar?.querySelector('.sb-toggle');if(!sidebar)return;
 if(!document.body.classList.contains('embedded-studio')){
  const shortcuts=document.createElement('nav');
  shortcuts.className='team-quick-nav';
  shortcuts.setAttribute('aria-label','รายงานทีม AI และปัญหาช่อง');
  shortcuts.innerHTML='<a href="/dashboard/team">รายงานทีม AI</a><a href="/dashboard/priorities#channelActions">ปัญหาช่อง / งานที่ต้องทำ</a>';
  const style=document.createElement('style');
  style.textContent='.team-quick-nav{display:flex;flex-wrap:wrap;gap:8px;padding:10px 16px;background:#18213d;position:sticky;top:0;z-index:100;justify-content:center;box-sizing:border-box;width:100%}.team-quick-nav a{display:block;padding:9px 16px;border:2px solid #ffe14d;border-radius:9px;background:#ffe14d;color:#18213d;font:600 16px/1.5 system-ui,sans-serif;text-decoration:none;text-align:center}.team-quick-nav a:focus-visible{outline:3px solid #fff;outline-offset:2px}@media(max-width:520px){.team-quick-nav{padding:8px;gap:6px}.team-quick-nav a{flex:1 1 140px;padding:8px;font-size:14px}}';
  document.head.append(style);document.body.prepend(shortcuts);
 }
 toggle?.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')!=='true';toggle.setAttribute('aria-expanded',String(open));sidebar.classList.toggle('sb-open',open);});
 sidebar.addEventListener('keydown',e=>{if(e.key==='Escape'){sidebar.classList.remove('sb-open');toggle?.setAttribute('aria-expanded','false');toggle?.focus();}});
 // Preserve the chosen channel when switching between account/posting and automation tabs.
 document.querySelector('.sb-section-tabs')?.addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;const url=new URL(a.href,location.origin);if(!['/channels','/automation'].includes(url.pathname))return;const channel=new URLSearchParams(location.search).get('channel');if(channel)url.searchParams.set('channel',channel);else url.searchParams.delete('channel');a.href=url.pathname+url.search;});
 const submenuToggle=sidebar.querySelector('.sb-submenu-toggle');
 submenuToggle?.addEventListener('click',()=>{const open=submenuToggle.getAttribute('aria-expanded')!=='true';submenuToggle.setAttribute('aria-expanded',String(open));document.getElementById(submenuToggle.getAttribute('aria-controls')).hidden=!open;submenuToggle.textContent=open?'⌃':'⌄';});
 const logout=sidebar.querySelector('#logoutBtn');
 if(logout&&!logout.onclick)logout.onclick=async()=>{logout.disabled=true;try{const r=await fetch('/auth/logout',{method:'POST',headers:{'x-kang-client':'shell'}});if(!r.ok)throw Error('ออกจากระบบไม่สำเร็จ');localStorage.removeItem('kang-studio-draft');location.href='/';}catch(e){logout.disabled=false;const who=document.getElementById('who');if(who)who.textContent=e.message;}};
 // Shared header app launcher and account disclosure, including category headers.
 const headerActions=document.querySelector('.app-bar-actions,.cat-bar-actions');
 if(headerActions){
  const icon=body=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  const grid=icon([5,12,19].flatMap(x=>[5,12,19].map(y=>`<circle cx="${x}" cy="${y}" r="1.5" fill="currentColor" stroke="none"/>`)).join(''));
  const person=icon('<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>');
  const apps=[['/dashboard','ภาพรวม','<path d="M3 13h7v8H3zM14 3h7v18h-7zM3 3h7v6H3z"/>'],['/dashboard?view=plan','แผนงานและงบ','<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 11h18"/>'],['/dashboard/team','ทีม AI','<circle cx="8" cy="8" r="3"/><circle cx="18" cy="9" r="2"/><path d="M2 21v-3a6 6 0 0 1 12 0v3m2-6a4 4 0 0 1 6 3v3"/>'],['/studio','สร้างคลิป','<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m10 8 6 4-6 4z"/>'],['/channels','ช่องและโพสต์','<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'],['/my','คลังคลิป','<path d="M3 6h7l2 3h9v12H3z"/>']];
  const box=document.createElement('div');box.className='header-tools';box.innerHTML=`<button type="button" class="header-icon" id="headerAppsButton" title="แอปทั้งหมด" aria-label="แอปทั้งหมด" aria-expanded="false" aria-controls="headerApps">${grid}</button><nav class="header-popup header-apps" id="headerApps" aria-label="แอปทั้งหมด" hidden>${apps.map(([href,label,shape])=>`<a href="${href}">${icon(shape)}<span>${label}</span></a>`).join('')}</nav><div id="headerAiSessions" class="header-ai-sessions" aria-label="AI ที่ล็อกอินอยู่"></div><button type="button" class="header-icon header-avatar" id="headerProfileButton" title="โปรไฟล์" aria-label="โปรไฟล์" aria-expanded="false" aria-controls="headerProfile">${person}</button><section class="header-popup header-profile" id="headerProfile" aria-label="บัญชีของฉัน" hidden><strong id="headerAccountName">บัญชีของฉัน</strong><p id="headerAccountStatus">กำลังตรวจบัญชี…</p><a href="/dashboard/team#businessSettings">ตั้งค่าธุรกิจ</a><a href="/dashboard/team#roles">บทบาทและหน้าที่ AI</a><a href="/studio">Studio / เชื่อม ChatGPT</a><a href="/login" id="headerLogin">เข้าสู่ระบบ</a><button type="button" id="headerLogout" hidden>ออกจากระบบ</button></section>`;
  headerActions.append(box);
  const foot=sidebar.querySelector('.sb-foot'),profile=box.querySelector('#headerProfile');
  if(foot){
   const ai=foot.querySelector('#aiBtn');if(ai){box.insertBefore(ai,box.querySelector('#headerAiSessions'));box.querySelector('#headerAiSessions').hidden=true;}
   for(const node of [...foot.children])profile.append(node);
   foot.remove();
   for(const id of ['headerAccountName','headerLogin','headerLogout'])box.querySelector('#'+id).hidden=true;
  }
  const demo=document.createElement('a');demo.href='/dashboard?demo=1';demo.textContent='ลองดูข้อมูลตัวอย่าง 9 ช่อง';box.querySelector('#headerApps').append(demo);
  let aiBusy=false;async function refreshAi(){if(aiBusy||document.hidden)return;aiBusy=true;const host=box.querySelector('#headerAiSessions');try{const specs=[['ChatGPT','/api/chatgpt/owner'],['Claude','/api/claude/owner']];const results=await Promise.all(specs.map(async([name,path])=>{try{const r=await fetch(path,{signal:AbortSignal.timeout(12000)});return {name,allowed:![401,403].includes(r.status),data:r.ok?await r.json():null};}catch{return {name,allowed:true,data:null};}}));host.replaceChildren();for(const r of results.filter(r=>r.data?.logged_in)){const a=document.createElement('a');a.href='/studio';a.textContent=r.name+(results.some(x=>x.data?.provider===r.name.toLowerCase())?' · ใช้งาน':'');a.title=r.name+' ล็อกอินอยู่ (ไม่ยืนยันว่าโควตายังเหลือ)';host.append(a);}if(!host.childNodes.length&&results.some(r=>r.allowed)){const n=document.createElement('small');n.textContent=results.some(r=>!r.data)?'ตรวจ AI ไม่สำเร็จ':'ยังไม่มี AI ล็อกอิน';host.append(n);}}finally{aiBusy=false;}}
  refreshAi();setInterval(refreshAi,60000);document.addEventListener('visibilitychange',refreshAi);

  const buttons=[box.querySelector('#headerAppsButton'),box.querySelector('#headerProfileButton')];
  const close=()=>buttons.forEach(b=>{b.setAttribute('aria-expanded','false');document.getElementById(b.getAttribute('aria-controls')).hidden=true;});
  buttons.forEach(b=>b.addEventListener('click',()=>{const open=b.getAttribute('aria-expanded')!=='true';close();if(open){b.setAttribute('aria-expanded','true');document.getElementById(b.getAttribute('aria-controls')).hidden=false;}const results=document.getElementById('appSearchResults');if(results){results.hidden=true;document.getElementById('appSearch')?.setAttribute('aria-expanded','false');}}));
  document.addEventListener('click',e=>{if(!box.contains(e.target))close();});
  document.addEventListener('focusin',e=>{if(!box.contains(e.target))close();});
  box.addEventListener('keydown',e=>{if(e.key==='Escape'){const b=buttons.find(b=>b.getAttribute('aria-expanded')==='true');close();b?.focus();}});
  const status=box.querySelector('#headerAccountStatus'),signout=box.querySelector('#headerLogout');
  fetch('/api/me',{signal:AbortSignal.timeout(15000)}).then(async r=>{if(r.status===401){status.textContent='ยังไม่ได้เข้าสู่ระบบ';return;}if(!r.ok)throw Error();const me=await r.json();box.querySelector('#headerAccountName').textContent=me.name||'บัญชีของฉัน';status.textContent=me.admin?'ผู้ดูแลระบบ':'เข้าสู่ระบบแล้ว';box.querySelector('#headerLogin').hidden=true;signout.hidden=!!foot;}).catch(()=>{status.textContent='ตรวจบัญชีไม่สำเร็จ กรุณาโหลดหน้าใหม่';});
  signout.onclick=async()=>{signout.disabled=true;try{const r=await fetch('/auth/logout',{method:'POST',headers:{'x-kang-client':'shell'}});if(!r.ok)throw Error();localStorage.removeItem('kang-studio-draft');location.href='/';}catch{status.textContent='ออกจากระบบไม่สำเร็จ ลองอีกครั้ง';signout.disabled=false;}};
 }

 // Top bar search: jump to any of my channels (shown once signed in; the list loads on first focus).
 const search=document.getElementById('appSearch'),results=document.getElementById('appSearchResults');
 if(search&&results){
  let groups=null,active=-1;const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const PLAT={youtube:'YouTube',tiktok:'TikTok',facebook:'Facebook',instagram:'Instagram'};
  const loadGroups=async()=>{if(groups)return groups;try{const r=await fetch('/api/social',{headers:{'x-kang-client':'shell'},signal:AbortSignal.timeout(15000)});if(!r.ok)throw 0;const d=await r.json();const names=new Map((d.groups||[]).map(g=>[g.id,g.name])),by=new Map();
   for(const c of d.channels||[]){if(c.mock||c.library)continue;const key=c.group_id||(c.template_id?'template_'+c.template_id:c.id);const g=by.get(key)||{key,name:names.get(c.group_id)||c.name,cat:c.genre_id||c.category||'uncategorized',plats:[]};if(c.connected)g.plats.push(PLAT[c.platform]||c.platform);by.set(key,g);}
   groups=[...by.values()];}catch{groups=[];}return groups;};
  const close=()=>{results.hidden=true;search.setAttribute('aria-expanded','false');active=-1;};
  const show=async()=>{const q=search.value.trim().toLowerCase(),all=await loadGroups(),hits=all.filter(g=>!q||g.name.toLowerCase().includes(q)).slice(0,8);active=-1;
   results.innerHTML=hits.length?hits.map(g=>`<a role="option" href="/category/${encodeURIComponent(g.cat)}?channel=${encodeURIComponent(g.key)}"><span>${esc(g.name)}</span><small>${g.plats.length?'✓ '+esc(g.plats.join(', ')):'ยังไม่เชื่อม'}</small></a>`).join(''):`<p>${all.length?'ไม่พบช่องที่ชื่อตรงกัน':'ยังไม่มีช่อง'}</p>`;
   results.hidden=false;search.setAttribute('aria-expanded','true');};
  search.addEventListener('focus',show);search.addEventListener('input',show);
  search.addEventListener('keydown',e=>{const items=[...results.querySelectorAll('a')];if(e.key==='Escape'){close();return;}
   if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!items.length)return;active=(active+(e.key==='ArrowDown'?1:-1)+items.length)%items.length;items.forEach((a,i)=>a.setAttribute('aria-selected',String(i===active)));}
   if(e.key==='Enter'&&items.length){e.preventDefault();location.href=(items[active]||items[0]).href;}});
  document.addEventListener('click',e=>{if(!e.target.closest('.app-search'))close();});
  fetch('/api/me',{signal:AbortSignal.timeout(15000)}).then(r=>{if(r.ok)search.closest('.app-search').hidden=false;}).catch(()=>{});
 }
 // Studio handles cookie/API-key authentication itself. Preserve that state.
 if(location.pathname==='/studio'||location.pathname==='/studio.html')return;
 fetch('/api/me',{signal:AbortSignal.timeout(15000)}).then(async r=>{
  if(!r.ok)return;const me=await r.json();const admin=sidebar.querySelector('#adminLink');if(admin)admin.hidden=!me.admin;
  const who=document.getElementById('who');if(who)who.textContent=me.name;
  const credits=document.getElementById('credits');if(credits&&me.credits)credits.textContent=me.credits.unlimited?'แพ็กเกจไม่จำกัด (Unlimited)':`เครดิตฟรี ${me.credits.free_today.left}/${me.credits.free_today.of} · กระเป๋า ${me.credits.wallet}`;
  const login=document.getElementById('loginLink');if(login)login.hidden=true;if(logout)logout.hidden=false;
 }).catch(()=>{});
})();
