import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
process.env.DATA_DIR=fs.mkdtempSync(path.join(os.tmpdir(),'kang-usage-'));
const {measureUsage,recordUsage,projectUsage}=await import('../src/usage.js');
const db=await import('../src/store.js');
test('API tokens include cache without double counting and convert USD to THB',()=>{
 const result=measureUsage({model:'claude-sonnet-4-6',usage:{input_tokens:1000,output_tokens:500,cache_read_input_tokens:200,cache_creation_input_tokens:100,cache_creation:{ephemeral_1h_input_tokens:20}}},'api',35);
 assert.equal(result.total_tokens,1800);assert.ok(Math.abs(result.usd-.01098)<1e-9);assert.ok(Math.abs(result.thb-.3843)<1e-9);
});
test('unknown rates and missing usage are never zero-cost claims; CLI cost is API equivalent',()=>{
 assert.equal(measureUsage({}).thb,null);assert.equal(measureUsage({}).total_tokens,null);
 assert.equal(measureUsage({model:'unknown',usage:{input_tokens:1,output_tokens:2}}).thb,null);
 const cli=measureUsage({total_cost_usd:.1,usage:{input_tokens:4,output_tokens:5}},'cli',34);assert.equal(cli.thb,3.4000000000000004);assert.equal(cli.basis,'subscription_api_equivalent');
});
test('usage is owner scoped, cumulative over retries, and snapshots do not change',()=>{
 db.put('projects',{id:'p_usage',owner:'owner'});const user={id:'owner'},data={total_cost_usd:.1,usage:{input_tokens:10,output_tokens:5}};
 recordUsage({id:'other'},'p_usage',data,'cli');assert.equal(projectUsage('owner','p_usage'),null);
 recordUsage(user,'p_usage',data,'cli');const snapshot=projectUsage('owner','p_usage');recordUsage(user,'p_usage',{},'cli');recordUsage(user,'p_usage',data,'cli');
 assert.equal(snapshot.total_tokens,15);const current=projectUsage('owner','p_usage');assert.equal(current.total_tokens,30);assert.equal(current.calls,3);assert.equal(current.unknown_calls,1);assert.equal(projectUsage('other','p_usage'),null);
});

test('real API adapter records provider usage against the requested project',async()=>{
 const {config}=await import('../src/config.js');const oldKey=config.anthropicKey;config.anthropicKey='test-fixture-only';
 const original=globalThis.fetch;globalThis.fetch=async()=>Response.json({model:'claude-sonnet-4-6',usage:{input_tokens:100,output_tokens:20},content:[{type:'text',text:'ok'}]});
 try{const {askClaude}=await import('../src/script.js');db.put('projects',{id:'p_adapter',owner:'owner'});assert.equal(await askClaude('fixture',20,{user:{id:'owner'},usageProject:'p_adapter'}),'ok');const usage=projectUsage('owner','p_adapter');assert.equal(usage.total_tokens,120);assert.equal(usage.unknown_calls,0);assert.ok(usage.thb>0);}finally{globalThis.fetch=original;config.anthropicKey=oldKey;}
});
