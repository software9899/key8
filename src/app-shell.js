import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const catalogFile=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','web','skill-catalog.json');
let skillCache;function skillCatalog(){try{const m=fs.statSync(catalogFile).mtimeMs;if(!skillCache||skillCache.m!==m)skillCache={m,data:JSON.parse(fs.readFileSync(catalogFile,'utf8'))};return skillCache.data;}catch{return {groups:[],skills:[]};}}
const taxonomyFile=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','web','channel-taxonomy.json');
let taxCache;function categoryList(){try{const m=fs.statSync(taxonomyFile).mtimeMs;if(!taxCache||taxCache.m!==m)taxCache={m,data:JSON.parse(fs.readFileSync(taxonomyFile,'utf8')).categories.map(({id,name})=>({id,name}))};return taxCache.data;}catch{return [];}}
const escapeMenu=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={home:'<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/>',studio:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>',auto:'<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z"/>',my:'<path d="M4 8a9 9 0 1 1-1 8M3 3v6h6M12 7v5l3 2"/>',channels:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',admin:'<circle cx="9" cy="8" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M17 4a4 4 0 0 1 0 8M18 15a5 5 0 0 1 3 5"/>'};
const svg=id=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[id]}</svg>`;
export const MENU=[['/dashboard','ภาพรวมและแผนรายปี','home'],['/channels','ช่องและโพสต์','channels'],['/studio','ช่องทั้งหมด','studio'],['/my','คลังคลิป','my'],['/admin','ผู้ดูแลระบบ','admin']];
const sections={
 '/studio':[['/studio','สร้างทีละคลิป'],['/auto','สร้างหลายคลิป'],['/skills','สไตล์จาก Skill']],
 '/channels':[['/channels','บัญชีและคิวโพสต์'],['/automation','ระบบอัตโนมัติของช่อง'],['/news','ข่าวรายวันอัตโนมัติ'],['/workflow','Workflow และต้นทุน']],
};
const parentRoute=route=>route?.startsWith('/create/')||route?.startsWith('/category/')?'/studio':({'/skills':'/studio','/music':'/studio','/auto':'/studio','/automation':'/channels','/news':'/channels','/workflow':'/channels'}[route]||route);
function sectionTabs(active){if(active==='/music'||active?.startsWith('/create/')||active?.startsWith('/category/'))return '';const links=sections[parentRoute(active)];if(!links)return '';return `<nav class="sb-section-tabs" aria-label="ส่วนงาน${parentRoute(active)==='/studio'?'สร้างคลิป':'ช่องและโพสต์'}">${links.map(([href,label])=>`<a href="${href}"${href===active?' aria-current="page"':''}>${label}</a>`).join('')}</nav>`;}
// Top app bar on every signed-in page: page title · pill tabs (this area's sections, else the main menu) · channel search + create.
// Category pages draw their own bar (title · channel tabs · search), and the login page has none.
const SEARCH_ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="m20 20-3.5-3.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
function pageTitle(route){const parent=parentRoute(route);if(route?.startsWith('/create/'))return 'สร้างคลิป';if(route==='/music')return 'เพลง';
 return MENU.find(([href])=>href===parent)?.[1]||Object.values(sections).flat().find(([href])=>href===route)?.[1]||'ก้างวิดีโอ';}
function topBar(active){
 if(!active||active==='/login'||active.startsWith('/category/'))return '';
 const links=sections[parentRoute(active)];
 const tabs=links&&!active.startsWith('/create/')&&active!=='/music'
  ?`<nav class="sb-section-tabs" aria-label="ส่วนงาน${parentRoute(active)==='/studio'?'สร้างคลิป':'ช่องและโพสต์'}">${links.map(([href,label])=>`<a href="${href}"${href===active?' aria-current="page"':''}>${label}</a>`).join('')}</nav>`
  :`<nav class="app-bar-tabs" aria-label="ไปที่">${MENU.filter(([,,icon])=>icon!=='admin').map(([href,label])=>`<a href="${href}"${parentRoute(active)===href?' aria-current="page"':''}>${label}</a>`).join('')}</nav>`;
 return `<header class="app-bar"><div class="app-bar-title"><span class="app-bar-logo">${svg('studio')}</span><span>${escapeMenu(pageTitle(active))}</span></div>${tabs}
<div class="app-bar-actions"><div class="app-search" hidden><label class="app-search-pill">${SEARCH_ICON}<input type="search" id="appSearch" placeholder="ค้นหาช่อง" aria-label="ค้นหาช่อง" autocomplete="off" aria-controls="appSearchResults" aria-expanded="false"></label><div class="app-search-results" id="appSearchResults" role="listbox" hidden></div></div><a class="app-bar-new" href="/studio">+ สร้างคลิป</a></div></header>`;
}
const totalChannels=(c,keys)=>[...keys].reduce((n,id)=>n+(c?.[id]?.channels||0),0);
const countBadge=c=>c?`<span class="sb-channel-count" aria-label="${c.channels} ช่อง">${c.channels}</span>`:'';
const countAttrs=c=>c?` data-channel-count="${c.channels}" data-clip-count="${c.clips}" data-video-count="${c.videos||0}"`:'';
export function sidebar(active,footer='',variant='stickman',{clipGenres=[],genrePreferences=[],selectedGenre,menuCounts=null}={}){
 const route=active;active=parentRoute(active);
 const children=[...categoryList().map(c=>['/category/'+c.id,c.name,c.id]),...[]];
 const prefs=new Map(genrePreferences.map(p=>[p.type,p]));
 const visibleKeys=new Set([...children.filter(([, ,type])=>type!=='uncategorized'&&!prefs.get(type)?.hidden&&!prefs.get(type)?.sidebar_hidden).map(([, ,id])=>id),...clipGenres.filter(g=>g.id!=='uncategorized'&&!g.sidebar_hidden).map(g=>g.id)].filter(id=>Number(menuCounts?.[id]?.channels||0)>0).sort((a,b)=>(menuCounts?.[b]?.videos||0)-(menuCounts?.[a]?.videos||0)||a.localeCompare(b)));
 const custom=clipGenres.map(g=>`<li${visibleKeys.has(g.id)?'':' hidden'}><a${g.sidebar_hidden?' data-sidebar-hidden="true"':''} data-custom-genre="${escapeMenu(g.id)}" href="/category/${escapeMenu(g.id)}"${route==='/category/'+g.id?' data-active="true"':''}${countAttrs(menuCounts?.[g.id])}>${escapeMenu(g.name)}${countBadge(menuCounts?.[g.id])}</a></li>`).join('');
 const submenu='<ul id="createClipSubmenu" class="sb-submenu" aria-label="หมวดหมู่ช่อง">'+children.filter(([, ,type])=>!prefs.get(type)?.hidden).map(([href,label,type])=>`<li${visibleKeys.has(type)?'':' hidden'}><a${prefs.get(type)?.sidebar_hidden?' data-sidebar-hidden="true"':''} href="${href}"${route==='/category/'+type?' data-active="true" aria-current="page"':''}${countAttrs(menuCounts?.[type])}>${escapeMenu(prefs.get(type)?.name||label)}${countBadge(menuCounts?.[type])}</a></li>`).join('')+custom+'</ul>';
 const nav=MENU.filter(([href])=>href!=='/my').map(([href,label,icon])=>`${icon==='admin'?'<p class="sb-label">ผู้ดูแล</p>':''}<a class="sb-link" href="${href}"${icon==='admin'?' id="adminLink" hidden':icon==='my'?' id="myLink"':''}${active===href?' aria-current="page"':''}>${svg(icon)}<span>${label}</span>${icon==='studio'&&menuCounts?`<span class="sb-channel-count sb-total" id="channelTotal" aria-label="รวม ${totalChannels(menuCounts,visibleKeys)} ช่อง">${totalChannels(menuCounts,visibleKeys)}</span>`:''}</a>${icon==='studio'?'<button type="button" id="sidebarCategorySettings" class="sb-category-settings" aria-label="ตั้งค่าหมวดหมู่ที่แสดง" title="ตั้งค่าหมวดหมู่">⚙</button>'+submenu:''}`).join('');
 const standard='<div class="sb-foot"><span class="sb-who" id="who"></span><span id="credits" class="small"></span><a class="btn ghost small" id="loginLink" href="/login">เข้าสู่ระบบ / สมัครสมาชิก</a><button class="btn ghost small" id="logoutBtn" type="button" hidden>ออกจากระบบ</button></div>';
 return `<aside class="sb" aria-label="เมนูหลัก"><a class="sb-brand" href="/"><span class="sb-logo">${svg('studio')}</span>ก้างวิดีโอ</a><button class="sb-toggle" type="button" aria-expanded="false" aria-controls="sharedSidebarNav">เมนู</button><nav class="sb-nav" id="sharedSidebarNav" aria-label="เมนูหลัก">${nav}</nav>${footer||standard}</aside>`;
}
export function renderShell(html,active,{visual='stickman',clipGenres=[],genrePreferences=[],selectedGenre,menuCounts=null}={}){
 const variant=['stickman','illustration','chat','kids'].includes(visual)?visual:'stickman';
 if(active==='/')return html; // Public landing page keeps its own top navigation.
 html=html.replace('<head>','<head><script src="/demo-mode.js"></script>');
 if(!html.includes('href="/site.css"'))html=html.replace('<head>','<head><link rel="stylesheet" href="/site.css">');
 if(!html.includes('href="/shell.css"'))html=html.replace('</head>','<link rel="stylesheet" href="/shell.css"></head>');
 const pattern=/<aside\b[^>]*class="sb"[^>]*>([\s\S]*?)<\/aside>/;
 if(pattern.test(html))html=html.replace(pattern,(_,inside)=>{const i=inside.indexOf('<div class="sb-foot">');return sidebar(active,i>=0?inside.slice(i):'',variant,{clipGenres,genrePreferences,selectedGenre,menuCounts});});
 else html=html.replace(/<body([^>]*)>/,`<body$1><div class="sb-app">${sidebar(active,'',variant,{clipGenres,genrePreferences,selectedGenre,menuCounts})}<div class="sb-main">`).replace('</body>','</div></div></body>');
 html=html.replace(/<(?:main|div) class="sb-main"[^>]*>/,match=>match+(topBar(active)||sectionTabs(active)));
 return html.replace('</body>','<script src="/app-shell.js"></script><script type="module" src="/clip-genres.js"></script><script src="/assistant.js"></script></body>');
}
