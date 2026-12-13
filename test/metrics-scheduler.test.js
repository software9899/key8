import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('scheduler reads metric history once per owner and yields while scanning recent posts',async()=>{
 const now=Date.now(),posts=Array.from({length:100},(_,i)=>({id:'p'+i,owner:i%2?'alice':'bob',channel:'c',state:'published',published_at:now-86400000}));
 const reads=[],calls=[];let yielded=false;
 const store={get(kind){if(kind==='settings')return {analytics:true};return null;},list(kind,owner){reads.push([kind,owner]);return posts.filter(p=>p.owner===owner).flatMap(p=>[{post:p.id,collected_at:now},{post:p.id,collected_at:1}]);}};
 const db={list:()=>posts,get:()=>{throw Error('Recent metrics must skip provider collection');}};
 const source=fs.readFileSync(new URL('../src/automation/metrics.js',import.meta.url),'utf8').replace(/^import .*;\n/gm,'').replaceAll('export ','');
 const make=new Function('store','db','igApi','credentialsFor',source+'\nreturn {tick};');
 const scheduler=make(store,db,()=>{},()=>calls.push('credentials'));
 setImmediate(()=>{yielded=true;});
 await scheduler.tick();
 assert.equal(yielded,true);assert.deepEqual(reads,[['metrics','bob'],['metrics','alice']]);assert.deepEqual(calls,[]);
 await scheduler.tick();assert.equal(reads.length,4,'cache refreshes for each scheduler run');
});
