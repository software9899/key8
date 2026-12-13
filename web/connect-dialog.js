/* Connect dialog (one profile per platform inside a channel group), shared by /channels and the category page.
   It talks to the same endpoints as before: GET /api/social, POST /api/social/channels, POST /api/social/channels/:id/connect,
   GET /api/social/channels/:id/token. */
import {tokenLabel} from './channel-cards.js';
const MARKUP=`<dialog class="channel-dialog" id="connectDialog"><form id="connect"><h2>เชื่อมช่อง</h2><p id="connectName"></p><p class="small" id="connectSaved" hidden></p><p class="small" style="margin:0" id="connectPlatHint">จะเชื่อมแพลตฟอร์มไหน กดเลือกได้เลย (ช่องเดียวกัน):</p><div class="seg2" id="connectPlat" role="group" aria-label="เลือกแพลตฟอร์มที่จะเชื่อม"></div><input name="id" type="hidden"><div class="token-line" id="connectToken" hidden><span id="connectTokenText"></span> <button type="button" class="btn ghost small" id="connectTokenCheck">เช็กตอนนี้</button><details id="connectTokenRaw" hidden><summary>ผลที่ Meta ตอบมา</summary><dl id="connectTokenFacts"></dl></details></div>

<fieldset class="plat" data-plat="instagram" hidden><h3>Instagram ต้องกรอก</h3>
<p class="small">บัญชี IG ต้องเป็นบัญชีมืออาชีพ (Creator หรือ Business) ก่อน · เลือกว่าได้ token มาจากทางไหน</p>
<div class="seg2" role="radiogroup" aria-label="ได้ token มาจากทางไหน">
<label><input type="radio" name="api" value="instagram" checked><strong>Instagram Login</strong><br>token ขึ้นต้นด้วย <code>IG</code></label>
<label><input type="radio" name="api" value="facebook"><strong>ผ่าน Facebook Page</strong><br>token ขึ้นต้นด้วย <code>EAA</code></label>
</div>
<div data-ig="instagram">
<ol class="need"><li>Access token (กรอกอันเดียวพอ)</li></ol>
<label class="cf"><span class="cf-l">1. Access token</span><input name="access_token" type="password" autocomplete="off" required><span class="cf-h">Meta for Developers → แอปของคุณ → Instagram → API setup with Instagram login → Generate access tokens → Add account → Generate token (ขึ้นต้นด้วย IG)</span></label>
<label class="cf"><span class="cf-l">2. วันหมดอายุ <em>(ไม่บังคับ · เว้นว่างได้)</em></span><input name="expires_at" type="datetime-local"><span class="cf-h">เว้นว่างได้ ระบบนับ 60 วันจากวันนี้ให้เอง (token จากปุ่ม Generate token อายุ 60 วัน) · ระบบจะต่ออายุให้เองก่อนหมด 7 วัน</span></label>
</div>
<div data-ig="facebook" hidden>
<ol class="need"><li>Access token (กรอกอันเดียวพอ ระบบหาบัญชี IG ที่ผูกกับเพจให้เอง)</li></ol>
<label class="cf"><span class="cf-l">1. Access token</span><input name="access_token" type="password" autocomplete="off" required><span class="cf-h">Graph API Explorer → เลือกแอป → ติ๊กสิทธิ์ instagram_basic, instagram_content_publish, pages_show_list, pages_read_engagement → Generate Access Token (ขึ้นต้นด้วย EAA)</span></label>
<label class="cf"><span class="cf-l">2. Instagram account ID <em>(ไม่บังคับ · เว้นว่างได้ ระบบหาให้เอง)</em></span><input name="ig_user_id" type="text" autocomplete="off" inputmode="numeric" pattern="[0-9]{5,30}"><span class="cf-h">ใน Graph API Explorer เรียก <code>me/accounts?fields=name,instagram_business_account</code> แล้วเอาเลข id ใน instagram_business_account (มักขึ้นต้นด้วย 1784) · ใส่เฉพาะตอนเพจมี IG หลายบัญชี · ห้ามใส่ ID ผู้ใช้หรือ ID เพจ Facebook</span></label>
</div></fieldset>

<fieldset class="plat" data-plat="facebook" hidden><h3>Facebook Page ต้องกรอก</h3>
<ol class="need"><li>Page access token</li><li>Page ID</li></ol>
<label class="cf"><span class="cf-l">1. Page access token</span><input name="access_token" type="password" autocomplete="off" required><span class="cf-h">Graph API Explorer → ติ๊กสิทธิ์ pages_manage_posts, pages_read_engagement, pages_show_list → Generate Access Token → เรียก <code>me/accounts</code> แล้วคัดลอก access_token ของเพจ (ไม่ใช่ token ด้านบนของหน้า)</span></label>
<label class="cf"><span class="cf-l">2. Page ID</span><input name="page_id" type="text" autocomplete="off" required inputmode="numeric"><span class="cf-h">เลข id ของเพจเดียวกันในผลลัพธ์ <code>me/accounts</code></span></label>
</fieldset>

<fieldset class="plat" data-plat="youtube" hidden><h3>YouTube ต้องกรอก</h3>
<ol class="need"><li>Access token</li><li>(ไม่บังคับ) ชุดต่ออายุ: Refresh token, Client ID, Client secret, วันหมดอายุ</li></ol>
<label class="cf"><span class="cf-l">1. Access token</span><input name="access_token" type="password" autocomplete="off" required><span class="cf-h">Google OAuth (เช่น OAuth Playground) ที่ขอสิทธิ์ youtube.upload และ youtube.readonly (ขึ้นต้นด้วย ya29.)</span></label>
<details><summary>ชุดต่ออายุอัตโนมัติ (ไม่บังคับ)</summary><p class="cf-h">ใส่ชุดนี้ถ้าอยากให้ระบบต่ออายุ token เอง ไม่ใส่ก็ได้ แต่ต้องกลับมาเชื่อมใหม่เมื่อ token หมดอายุ</p>
<label class="cf"><span class="cf-l">Refresh token <em>(ไม่บังคับ)</em></span><input name="refresh_token" type="password" autocomplete="off"><span class="cf-h">ได้มาพร้อม access token ตอนขอสิทธิ์แบบ offline</span></label>
<label class="cf"><span class="cf-l">Client ID <em>(ไม่บังคับ)</em></span><input name="client_id" type="text" autocomplete="off"><span class="cf-h">Google Cloud Console → Credentials → OAuth client</span></label>
<label class="cf"><span class="cf-l">Client secret <em>(ไม่บังคับ)</em></span><input name="client_secret" type="password" autocomplete="off"><span class="cf-h">OAuth client เดียวกัน</span></label>
<label class="cf"><span class="cf-l">วันหมดอายุของ access token <em>(ไม่บังคับ)</em></span><input name="expires_at" type="datetime-local"><span class="cf-h">ปกติ 1 ชั่วโมงหลังออก token</span></label>
</details></fieldset>

<fieldset class="plat" data-plat="tiktok" hidden><h3>TikTok ต้องกรอก</h3>
<ol class="need"><li>Access token</li><li>(ไม่บังคับ) ชุดต่ออายุ: Refresh token, Client key, Client secret, วันหมดอายุ</li></ol>
<label class="cf"><span class="cf-l">1. Access token</span><input name="access_token" type="password" autocomplete="off" required><span class="cf-h">TikTok for Developers → แอปที่มี Content Posting API + สิทธิ์ video.publish (ขึ้นต้นด้วย act.) · token จาก Meta ใช้ที่นี่ไม่ได้</span></label>
<details><summary>ชุดต่ออายุอัตโนมัติ (ไม่บังคับ)</summary><p class="cf-h">ใส่ชุดนี้ถ้าอยากให้ระบบต่ออายุ token เอง ไม่ใส่ก็ได้ แต่ต้องกลับมาเชื่อมใหม่เมื่อ token หมดอายุ</p>
<label class="cf"><span class="cf-l">Refresh token <em>(ไม่บังคับ)</em></span><input name="refresh_token" type="password" autocomplete="off"><span class="cf-h">ได้มาพร้อม access token</span></label>
<label class="cf"><span class="cf-l">Client key <em>(ไม่บังคับ)</em></span><input name="client_id" type="text" autocomplete="off"><span class="cf-h">TikTok for Developers → แอปของคุณ</span></label>
<label class="cf"><span class="cf-l">Client secret <em>(ไม่บังคับ)</em></span><input name="client_secret" type="password" autocomplete="off"><span class="cf-h">แอปเดียวกัน</span></label>
<label class="cf"><span class="cf-l">วันหมดอายุของ access token <em>(ไม่บังคับ)</em></span><input name="expires_at" type="datetime-local"><span class="cf-h">ปกติ 24 ชั่วโมงหลังออก token</span></label>
</details></fieldset>

<p class="small">ระบบจะตรวจบัญชีกับแพลตฟอร์มก่อนบันทึก</p><div class="row"><button class="btn" id="connectSubmit" type="submit" disabled>ตรวจและเชื่อม</button><button type="button" id="closeConnect">ปิด</button></div><p id="connectStatus" role="status"></p></form></dialog>`;
const names={youtube:'YouTube',tiktok:'TikTok',facebook:'Facebook Page',instagram:'Instagram'};
const PLATS=['instagram','facebook','youtube','tiktok'];
const escH=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/** api(method,url,body) → json; getData() → the /api/social payload (or null to fetch it); onChange() runs after a connect / new platform; onDone(msg) after a successful connect. */
export function mountConnect({api,getData=()=>null,onChange=async()=>{},onDone=()=>{}}){
 if(!document.getElementById('connectDialog'))document.body.insertAdjacentHTML('beforeend',MARKUP);
 const $=id=>document.getElementById(id);let data=null,connectFor=null,single=false,baseline='',submitting=false;
 const formSnapshot=()=>JSON.stringify([...new FormData($('connect'))].map(([k,v])=>[k,String(v).trim()]));
 function updateSubmit(){const changed=formSnapshot()!==baseline;const b=$('connectSubmit');b.disabled=submitting||!changed||!$('connect').checkValidity();b.title=submitting?'กำลังตรวจและเชื่อม':!changed?'ยังไม่มีการเปลี่ยนแปลง':b.disabled?'กรอกข้อมูลที่จำเป็นให้ครบ':'';}
 $('connect').addEventListener('input',updateSubmit);
 const fresh=async()=>{data=getData()||await api('GET','/api/social');return data;};
 const refetch=async()=>{await onChange();data=getData()||await api('GET','/api/social');return data;};
 function showConnectFields(platform){const ig=$('connect').querySelector('input[name="api"]:checked')?.value||'instagram';
  document.querySelectorAll('#connect [data-plat]').forEach(box=>{const on=box.dataset.plat===platform;box.hidden=!on;box.querySelectorAll('input,select').forEach(el=>{el.disabled=!on;});});
  document.querySelectorAll('#connect [data-ig]').forEach(box=>{const on=platform==='instagram'&&box.dataset.ig===ig;box.hidden=!on;box.querySelectorAll('input').forEach(el=>{el.disabled=!on;});});}
 $('connect').addEventListener('change',e=>{if(e.target.name==='api')showConnectFields('instagram');updateSubmit();});
 function showToken(c){const box=$('connectToken');box.hidden=!c.connected;if(!c.connected)return;const t=c.token,tl=tokenLabel(t);
  const when=t?.checked_at?` · เช็กล่าสุด ${new Date(t.checked_at).toLocaleString('th-TH',{dateStyle:'short',timeStyle:'short'})}`:'';
  const src=t?.source==='saved'?' (จากวันที่กรอกตอนเชื่อม)':t?.source==='platform'?' (Meta ยืนยัน)':'';
  const dt=v=>v?new Date(v).toLocaleString('th-TH',{dateStyle:'medium',timeStyle:'short'}):'—',facts=t&&t.source==='platform'?[['app_id',t.app_id||'—'],['ประเภท token',t.type||'—'],['ใช้ได้ (is_valid)',t.valid?'true':'false'],['ออกเมื่อ (issued_at)',dt(t.issued_at)],['หมดอายุ (expires_at)',t.expires_at===0?'ไม่หมดอายุ (0)':dt(t.expires_at)],['สิทธิ์เข้าถึงข้อมูลหมด',dt(t.data_access_expires_at)],['สิทธิ์ (scopes)',(t.scopes||[]).join(', ')||'—'],['เช็กเมื่อ',dt(t.checked_at)]]:null;
  $('connectTokenRaw').hidden=!facts;if(facts)$('connectTokenFacts').innerHTML=facts.map(([k,v])=>`<dt>${k}</dt><dd>${escH(v)}</dd>`).join('');
  $('connectTokenText').textContent=tl?`token ปัจจุบัน: ${tl.text}${tl.text.startsWith('หมด ')?src:''}${when}`:`token ปัจจุบัน: ยังไม่ทราบวันหมดอายุ${when}`;box.classList.toggle('warn',!!tl?.warn);}
 function open(c){if(!c)return;connectFor=c;$('connect').reset();$('connect').elements.id.value=c.id;$('connectName').textContent=c.name+' · '+names[c.platform];
  const sib=p=>p===c.platform?c:c.group_id?data.channels.find(x=>x.group_id===c.group_id&&x.platform===p):null;
  $('connectPlat').innerHTML=PLATS.map(p=>{const x=sib(p);return `<button type="button" data-connect-plat="${p}" aria-pressed="${p===c.platform}">${names[p]}<small>${x?(x.connected?'เชื่อมแล้ว':'ยังไม่เชื่อม'):'+ เพิ่มให้ช่องนี้'}</small></button>`;}).join('');
  $('connectPlat').hidden=$('connectPlatHint').hidden=single;
  const saved=c.connection||{},form=$('connect');
  if(c.platform==='instagram'&&['facebook','instagram'].includes(saved.api)){form.querySelector(`input[name="api"][value="${saved.api}"]`).checked=true;}
  const box=form.querySelector(`[data-plat="${c.platform}"]`);
  const fill=(name,value)=>{const el=box?.querySelector(`[name="${name}"]`);if(el)el.value=value||'';};
  if(c.platform==='facebook')fill('page_id',saved.page_id||(c.connected?c.external_id:''));
  if(c.platform==='instagram')fill('ig_user_id',saved.ig_user_id||(c.connected?c.external_id:''));
  fill('client_id',saved.client_id);
  const savedText=$('connectSaved');savedText.hidden=!c.connected;
  savedText.textContent=c.connected?`ข้อมูลที่บันทึกไว้ · ${c.platform==='facebook'?'Page ID':c.platform==='instagram'?'Instagram account ID':'Account ID'}: ${c.external_id||saved.page_id||saved.ig_user_id||'—'}${saved.expires_at?' · token เดิมหมดอายุ '+new Date(saved.expires_at).toLocaleString('th-TH'):''} · เพื่อความปลอดภัย token และ client secret ไม่แสดงกลับมา กรุณากรอก token ใหม่เฉพาะเมื่อต้องการเชื่อมใหม่`:'';
  showConnectFields(c.platform);baseline=formSnapshot();updateSubmit();$('connectStatus').textContent='';showToken(c);if(!$('connectDialog').open)$('connectDialog').showModal();}
 async function switchTo(p){const c=connectFor;if(!c||p===c.platform)return;let x=c.group_id?data.channels.find(y=>y.group_id===c.group_id&&y.platform===p):null;
  if(!x){$('connectStatus').textContent=`กำลังเพิ่ม ${names[p]} ให้ช่องนี้…`;try{const made=await api('POST','/api/social/channels',{name:c.name,niche:c.niche||'',description:c.description||'',platform:p,...(c.group_id?{group_id:c.group_id}:{})});x=made[0];await refetch();}catch(e){$('connectStatus').textContent=e.message;return;}}
  open(data.channels.find(y=>y.id===x.id)||x);}
 $('connectTokenCheck').onclick=async()=>{const c=connectFor;if(!c)return;const b=$('connectTokenCheck');b.disabled=true;$('connectTokenText').textContent='กำลังเช็กกับแพลตฟอร์ม…';
  try{const t=await api('GET',`/api/social/channels/${c.id}/token`);c.token=t;await refetch();const f=data.channels.find(x=>x.id===c.id)||c;connectFor=f;showToken(f);if(t.error)$('connectStatus').textContent=t.error;}
  catch(e){$('connectTokenText').textContent=e.message;}finally{b.disabled=false;}};
 $('connectPlat').addEventListener('click',e=>{const b=e.target.closest('[data-connect-plat]');if(b)switchTo(b.dataset.connectPlat);});
 $('closeConnect').onclick=()=>{$('connect').reset();$('connectDialog').close();};
 $('connect').onsubmit=async e=>{e.preventDefault();updateSubmit();if($('connectSubmit').disabled)return;submitting=true;updateSubmit();const b=Object.fromEntries(new FormData(e.target));if(b.expires_at)b.expires_at=new Date(b.expires_at).toISOString();$('connectStatus').textContent='กำลังตรวจบัญชี…';
  try{await api('POST',`/api/social/channels/${b.id}/connect`,b);e.target.reset();$('connectDialog').close();await refetch();onDone('เชื่อมช่องสำเร็จ');}catch(e){$('connectStatus').textContent=e.message;}finally{submitting=false;updateSubmit();}};
 /** Open the dialog for a profile id, optionally switching to (or adding) another platform of the same channel. */
 /** opts.single: this popup is for that one platform only (no platform switcher). */
 async function openFor(id,platform,opts={}){single=!!opts.single;await fresh();const c=data.channels.find(x=>x.id===id);if(!c)throw new Error('ไม่พบโปรไฟล์ช่องนี้');open(c);if(platform&&platform!==c.platform&&PLATS.includes(platform))await switchTo(platform);}
 return {open:c=>{single=false;data=getData()||data;open(c);},openFor,switchTo,get current(){return connectFor;}};
}
