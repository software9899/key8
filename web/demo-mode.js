(() => {
 const key='kang-demo-mode',planKey='kang-demo-plans-v1';
 const params=new URLSearchParams(location.search);
 if(params.get('demo')==='1')sessionStorage.setItem(key,'1');
 if(params.get('demo')==='0')sessionStorage.removeItem(key);
 if(location.pathname==='/create/stickman'&&params.get('demo')!=='1')sessionStorage.removeItem(key);
 const active=sessionStorage.getItem(key)==='1';
 const paths=['/create/english','/create/stickman','/create/illustration','/create/kids','/create/music','/create/chat','/dashboard','/music','/channels','/automation','/my','/studio','/auto'];
 const page=location.pathname.replace(/\.html$/,'');
 if(!active||!paths.includes(page))return;
 window.KANG_DEMO=true;
 // Legacy Studio saves draft/key preferences in localStorage. Keep those isolated too.
 const memory=new Map();const originalGet=Storage.prototype.getItem,originalSet=Storage.prototype.setItem,originalRemove=Storage.prototype.removeItem;
 Storage.prototype.getItem=function(k){return this===localStorage?(memory.get(String(k))??null):originalGet.call(this,k);};
 Storage.prototype.setItem=function(k,v){if(this===localStorage)memory.set(String(k),String(v));else originalSet.call(this,k,v);};
 Storage.prototype.removeItem=function(k){if(this===localStorage)memory.delete(String(k));else originalRemove.call(this,k);};
 let plans={};try{plans=JSON.parse(sessionStorage.getItem(planKey)||'{}');}catch{}
 const dataset=import('/demo-data.js').then(m=>m.createDemo({plans}));
 const originalFetch=window.fetch.bind(window);
 const protectedURL=url=>url.origin===location.origin&&/^\/(api(?:\/|$)|auth(?:\/|$)|oauth(?:\/|$)|mcp(?:\/|$))/.test(url.pathname);
 window.fetch=async(input,options={})=>{
  const url=new URL(typeof input==='string'||input instanceof URL?input:input.url,location.href);
  if(!protectedURL(url))return originalFetch(input,options);
  const method=String(options.method||(input instanceof Request?input.method:'GET')).toUpperCase();
  try{let body={};if(options.body)body=JSON.parse(options.body);else if(input instanceof Request&&method!=='GET')body=JSON.parse(await input.clone().text()||'{}');
   const demo=await dataset,result=demo.request(method,url.href,body);
   if(method==='PUT')sessionStorage.setItem(planKey,JSON.stringify(demo.plans));
   return Response.json(result,{headers:{'X-Kang-Demo':'1','Cache-Control':'no-store'}});
  }catch(e){return Response.json({error:e.message,demo:true},{status:409});}
 };
 // Channels uses XHR for MP4 upload; do not let it bypass the fetch boundary.
 const open=XMLHttpRequest.prototype.open;
 XMLHttpRequest.prototype.open=function(method,url,...rest){if(protectedURL(new URL(url,location.href)))throw Error('โหมดตัวอย่าง: ไม่อัปโหลดไฟล์หรือเรียกบัญชีจริง');return open.call(this,method,url,...rest);};
 function exit(){sessionStorage.removeItem(key);location.href='/dashboard?demo=0';}
 document.addEventListener('DOMContentLoaded',()=>{
  const banner=document.createElement('section');banner.className='demo-banner';banner.setAttribute('aria-label','โหมดข้อมูลตัวอย่าง');
  banner.innerHTML='<strong>ข้อมูลตัวอย่าง · 9 ช่องจำลอง</strong><span>ยอดคลิป สถิติ ภาพปก และสถานะทั้งหมดเป็นตัวอย่าง ไม่ได้เชื่อมบัญชีหรือโพสต์จริง</span><a href="/dashboard?demo=1">ดู Dashboard</a><button type="button" id="exitDemo">กลับข้อมูลจริง</button>';
  (document.querySelector('.sb-main')||document.body).prepend(banner);document.getElementById('exitDemo').onclick=exit;
 });
 document.addEventListener('click',e=>{if(e.target.closest('#logoutBtn')){e.preventDefault();e.stopImmediatePropagation();exit();}else if(e.target.closest('[data-preview]')){e.preventDefault();e.stopImmediatePropagation();window.open('/demo-preview.html','_blank','noopener');}},true);
})();
