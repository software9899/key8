import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import assert from 'node:assert/strict';
const root=fs.mkdtempSync(path.join(os.tmpdir(),'team-worker-test-')),repo=path.join(root,'repo'),work=path.join(root,'work');fs.mkdirSync(repo);fs.mkdirSync(work);for(const dir of ['src','web','test','node_modules'])fs.mkdirSync(path.join(repo,dir));
fs.writeFileSync(path.join(repo,'package.json'),'{"type":"module"}');fs.writeFileSync(path.join(repo,'web','original.js'),'export const original = 1;\n');
let result=null,qaStage=false;
globalThis.buildMocks={repo,work,api:async(route,b)=>{if(b.action==='done')result=b;if(b.stage==='qa')qaStage=true;},agent:async(dir,prompt,readonly)=>{if(!readonly){fs.writeFileSync(path.join(dir,'web','feature.js'),'export const value = 2;\n');fs.writeFileSync(path.join(dir,'test','ai-team-fixture.test.js'),"import {test} from 'node:test';import assert from 'node:assert/strict';import {value} from '../web/feature.js';test('feature',()=>assert.equal(value,2));\n");return {usage:{input_tokens:1,output_tokens:2},text:'done'};}return {usage:{input_tokens:1,output_tokens:2},text:JSON.stringify({passed:true,summary:'Fixture QA'}),commands:[{command:'node --test test/ai-team-fixture.test.js',exit_code:0,output:'pass 1'}]};}};
let source=fs.readFileSync(new URL('../worker/business-team.js',import.meta.url),'utf8');
source=source.replace(/const repo=[^;]+;/,'const repo=globalThis.buildMocks.repo;');
source=source.replace(/const base=[\s\S]+?const wait=ms/,"const workRoot=globalThis.buildMocks.work;const wait=ms");
source=source.replace(/async function api\([\s\S]+?\nfunction command/, 'const api=globalThis.buildMocks.api;\nfunction command');
source=source.replace(/async function agent\([\s\S]+?\nasync function build/, 'const agent=globalThis.buildMocks.agent;\nasync function build');
source=source.slice(0,source.indexOf("console.log('Business team worker ready"))+'\nexport {build};';
const {build}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
await build({id:'fixture',lease:'test',title:'fixture',spec:'fixture',acceptance:['fixture']});
assert(qaStage);assert(result.qa.passed);assert(result.patch.includes('web/feature.js'));assert(result.patch.includes('test/ai-team-fixture.test.js'));assert.equal(fs.readFileSync(path.join(repo,'web/original.js'),'utf8'),'export const original = 1;\n');assert(!fs.existsSync(path.join(repo,'web/feature.js')));assert.equal(result.base_manifest['web/feature.js'],null);
console.log('PASS isolated source copy, real git patch, real syntax validation, independent QA handoff, original repo unchanged');

fs.rmSync(root,{recursive:true,force:true});
