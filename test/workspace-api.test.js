import test from 'node:test';
import assert from 'node:assert/strict';
import {mutate} from '../web/workspace-api.js';
const original=globalThis.fetch;
test.afterEach(()=>globalThis.fetch=original);
test('all library write routes send the authenticated studio header and JSON body',async()=>{
 const requests=[];globalThis.fetch=async(url,options)=>{requests.push({url,...options});return Response.json({ok:true});};
 for(const route of ['finance','finance/ensure','production'])await mutate('POST','/api/library/'+route);
 assert.equal(requests.length,3);for(const request of requests){assert.equal(request.headers['x-kang-client'],'studio');assert.equal(request.headers['Content-Type'],'application/json');assert.equal(request.method,'POST');assert.deepEqual(JSON.parse(request.body),{});assert.ok(request.signal);}
});
test('preserves the real server failure instead of incorrectly asking for deployment',async()=>{
 globalThis.fetch=async()=>Response.json({error:'missing x-kang-client header'},{status:403});await assert.rejects(mutate('POST','/api/library/finance'),/missing x-kang-client header/);
 globalThis.fetch=async()=>new Response('Not found',{status:404});await assert.rejects(mutate('POST','/api/library/finance'),/HTTP 404/);
});
