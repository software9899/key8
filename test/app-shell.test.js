import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {renderShell,MENU} from '../src/app-shell.js';
const pages={'create.html':'/create/stickman','studio.html':'/studio','my.html':'/my','auto.html':'/auto','admin.html':'/admin','channels.html':'/channels','automation.html':'/automation','dashboard.html':'/dashboard','login.html':'/login','watch.html':'/my'};
for(const [file,route]of Object.entries(pages))test(`shared left sidebar: ${file}`,()=>{
 const html=renderShell(fs.readFileSync(new URL('../web/'+file,import.meta.url),'utf8'),route);
 assert.equal((html.match(/<aside class="sb"/g)||[]).length,1);
 const nav=html.match(/<nav class="sb-nav"[^>]*>([\s\S]*?)<\/nav>/)?.[1];assert.ok(nav);
 for(const [href,label]of MENU){assert.ok(nav.includes(`href="${href}"`));assert.ok(nav.includes(label));}
 const selected=(nav.match(/aria-current="page"/g)||[]).length;assert.equal(selected,route==='/login'?0:1);
 if(['/studio','/auto','/channels','/automation'].includes(route)){
  const parent=route==='/auto'?'/studio':route==='/automation'?'/channels':route;
  assert.ok(nav.includes(`href="${parent}" aria-current="page"`));
  assert.ok(!nav.includes('href="/auto"'));assert.ok(!nav.includes('href="/automation"'));
  const tabs=html.match(/<nav class="sb-section-tabs"[^>]*>([\s\S]*?)<\/nav>/)?.[1];assert.ok(tabs);
  assert.equal((tabs.match(/aria-current="page"/g)||[]).length,1);assert.ok(tabs.includes(`href="${route}" aria-current="page"`));
 }
 const markup=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'');const ids=[...markup.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length,'duplicate DOM id');
 for(const script of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))new vm.Script(script[1]);
 assert.ok(html.includes('src="/app-shell.js"'));
 if(file==='studio.html')for(const id of ['keyBox','key','saveKey','aiBtn','who','credits','loginLink','logoutBtn','myLink','adminLink'])assert.ok(ids.includes(id),id);
});

test('home is a landing page without sidebar',()=>{const html=renderShell(fs.readFileSync(new URL('../web/home.html',import.meta.url),'utf8'),'/');assert.ok(!html.includes('<aside'));assert.ok(!html.includes('sb-app'));assert.ok(html.includes('href="/dashboard"'));});

test('creation submenu lists every researched category and marks the open one',()=>{
 const tax=JSON.parse(fs.readFileSync(new URL('../web/channel-taxonomy.json',import.meta.url),'utf8'));
 const html=renderShell('<html><head></head><body></body></html>','/category/finance');
 for(const c of tax.categories)assert.ok(html.includes(`href="/category/${c.id}"`),c.id);
 assert.ok(html.includes('href="/category/finance" data-active="true"'));assert.ok(html.includes('href="/skills"'));
 assert.ok(!html.includes('sb-section-tabs'));
});
for(const type of ['english','kids','music','chat','illustration','stickman'])test('type workspace sidebar '+type,()=>{const html=renderShell(fs.readFileSync(new URL('../web/create.html',import.meta.url),'utf8'),'/create/'+type);assert.equal((html.match(/<aside /g)||[]).length,2);assert.ok(html.includes('class="channel-selector channel-sidebar"'));assert.ok(html.includes('class="channel-detail"'));assert.ok(html.includes('id="postCalendar"'));});

test('type workspace has linked accessible tabs and a project popup',()=>{
 const html=fs.readFileSync(new URL('../web/create.html',import.meta.url),'utf8');
 for(const [tab,panel] of [['Latest','Latest'],['Queue','Queue'],['Calendar','Calendar'],['Settings','Settings']]){assert.ok(html.includes(`id="tab${tab}"`));assert.ok(html.includes(`aria-controls="panel${panel}"`));assert.ok(html.includes(`aria-labelledby="tab${tab}"`));}
 assert.ok(html.includes('id="projectDialog"'));assert.ok(html.includes('id="projectFrame"'));assert.ok(html.includes('id="dailyForm"'));assert.ok(html.includes('id="generateForm"'));
});
