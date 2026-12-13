import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createDemo} from '../web/demo-data.js';
import {renderShell} from '../src/app-shell.js';
const now=Date.UTC(2026,10,10,14);
test('nine fictional channels share consistent stock, history and queued posts',()=>{
 const d=createDemo({now}),overview=d.request('GET','/api/automation/dashboard?year=2026');
 assert.equal(overview.channels.length,9);assert.equal(overview.totals.stock,78);assert.equal(overview.totals.scheduled,27);assert.equal(overview.totals.in_production,18);
 for(const c of overview.channels){const runs=d.request('GET','/api/automation/channels/'+c.id).runs;assert.equal(runs.filter(r=>['ready','needs_review'].includes(r.state)).length,c.stock);assert.equal(runs.filter(r=>r.state==='scheduled').length,c.scheduled);assert.equal(d.videos.filter(v=>v.channel===c.id).length,c.months.reduce((n,m)=>n+m.produced,0));assert.ok(c.demo);assert.ok(!c.credentials);}
 assert.equal(d.request('GET','/api/projects').projects.length,d.videos.length);
 assert.ok(d.request('GET','/api/social/suggestions').items.every(i=>i.matches.every(m=>m.can_schedule===false)));
});
test('demo plan changes stay in passed fixture state and can be reloaded',()=>{
 const plans={},d=createDemo({now,plans}),id=d.channels[0].id;
 d.request('PUT',`/api/automation/channels/${id}/annual-plan`,{year:2027,targets:Array(12).fill(99),notes:'ทดลอง'});
 assert.equal(createDemo({now,plans}).request('GET','/api/automation/dashboard?year=2027').channels[0].months[0].target,99);
 assert.notEqual(createDemo({now}).request('GET','/api/automation/dashboard?year=2027').channels[0].months[0].target,99);
 assert.throws(()=>d.request('PUT',`/api/automation/channels/${id}/annual-plan`,{year:2027,targets:Array(12).fill(-1)}),/ไม่ถูกต้อง/);
});
test('sample metrics are explicitly tagged, publication and credentials are blocked',()=>{
 const d=createDemo({now});const workspace=d.request('GET','/api/automation/channels/demo_channel_0');assert.ok(workspace.metrics.length);assert.ok(workspace.metrics.every(m=>m.source==='demo'));assert.equal(workspace.global.stopped,true);
 for(const [method,path]of [['POST','/api/social/posts'],['POST','/api/social/assets'],['POST','/api/automation/worker/claim'],['POST','/api/social/channels/demo_channel_0/connect'],['DELETE','/api/videos/demo_video'],['POST','/auth/logout']])assert.throws(()=>d.request(method,path,{}),/โหมดข้อมูลตัวอย่าง/);
 assert.throws(()=>d.request('GET','/api/real-unknown'),/โหมดตัวอย่าง/);
});
test('browser boundary never sends protected requests and isolates legacy localStorage',async()=>{
 class Storage{constructor(){this.values=new Map();}getItem(k){return this.values.get(k)??null;}setItem(k,v){this.values.set(k,String(v));}removeItem(k){this.values.delete(k);}}
 const localStorage=new Storage(),sessionStorage=new Storage();localStorage.setItem('kang-key','real-secret');localStorage.setItem('kang-studio-draft','real-draft');let network=0,xhr=0;
 class XHR{open(){xhr++;}}
 const browser={URL,URLSearchParams,Request,Response,Storage,localStorage,sessionStorage,XMLHttpRequest:XHR,location:{href:'https://example.test/dashboard?demo=1',search:'?demo=1',origin:'https://example.test',pathname:'/dashboard'},document:{addEventListener(){}},createDemo,fetch:async()=>{network++;return Response.json({real:true});}};browser.window=browser;
 // Inject the actual fixture module in place of dynamic import; keep the browser boundary otherwise unchanged.
 const code=fs.readFileSync(new URL('../web/demo-mode.js',import.meta.url),'utf8').replace("import('/demo-data.js')",'Promise.resolve({createDemo})');vm.runInNewContext(code,browser);
 const response=await browser.fetch('/api/automation/dashboard?year=2026');assert.equal(response.headers.get('X-Kang-Demo'),'1');assert.equal((await response.json()).channels.length,9);
 assert.equal((await browser.fetch('/api/social/posts',{method:'POST',body:'{}'})).status,409);assert.equal((await browser.fetch('/api/unhandled')).status,409);assert.equal(network,0);
 assert.throws(()=>new XHR().open('POST','/api/social/assets'),/โหมดตัวอย่าง/);assert.equal(xhr,0);
 assert.equal(localStorage.getItem('kang-key'),null);localStorage.setItem('kang-key','demo-key');localStorage.removeItem('kang-studio-draft');assert.equal(localStorage.values.get('kang-key'),'real-secret');assert.equal(localStorage.values.get('kang-studio-draft'),'real-draft');
 await browser.fetch('/img/sample-1.jpg');assert.equal(network,1);
});
test('demo interception loads before page scripts and home still has no sidebar',()=>{
 for(const name of ['dashboard','channels','automation','my','studio','auto']){const html=renderShell(fs.readFileSync(new URL('../web/'+name+'.html',import.meta.url),'utf8'),'/'+name);assert.ok(html.indexOf('/demo-mode.js')<html.indexOf('</head>'));assert.ok(html.includes('/dashboard?demo=1'));}
 const home=renderShell(fs.readFileSync(new URL('../web/home.html',import.meta.url),'utf8'),'/');assert.ok(!home.includes('<aside'));assert.ok(home.includes('/dashboard?demo=1'));
});
