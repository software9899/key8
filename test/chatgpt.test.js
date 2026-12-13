import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
// A fake `codex` binary: login (callback server on a random port), login --device-auth, login status, logout, exec --json.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kang-chatgpt-test-'));
process.env.DATA_DIR = path.join(dir, 'data');
process.env.CLAUDE_CLI = 'off';
const flag = path.join(dir, 'logged-in'), argsLog = path.join(dir, 'exec-args.json'), fake = path.join(dir, 'codex');
fs.writeFileSync(fake, `#!${process.execPath}
const fs=require('fs'),http=require('http');const a=process.argv.slice(2),flag=${JSON.stringify(flag)};
if(a[0]==='login'&&a[1]==='status'){if(fs.existsSync(flag)){console.log('Logged in using ChatGPT');process.exit(0);}console.error('Not logged in');process.exit(1);}
if(a[0]==='logout'){fs.rmSync(flag,{force:true});console.log('Successfully logged out');process.exit(0);}
if(a[0]==='login'&&a[1]==='--device-auth'){console.log('1. Open this link\\n   https://auth.openai.com/codex/device\\n2. Enter this one-time code\\n   ABCD-12345');setTimeout(()=>{fs.writeFileSync(flag,'1');process.exit(0);},300);}
else if(a[0]==='login'){const s=http.createServer((q,r)=>{const u=new URL(q.url,'http://x');if(u.pathname==='/auth/callback'&&u.searchParams.get('code')==='good'&&u.searchParams.get('state')==='st8'){fs.writeFileSync(flag,'1');r.end('ok');s.close();setTimeout(()=>process.exit(0),50);}else{r.statusCode=400;r.end('bad');}}).listen(0,'127.0.0.1',()=>{const p=s.address().port;console.log('Starting local login server on http://localhost:'+p+'.\\n\\nhttps://auth.openai.com/oauth/authorize?response_type=code&client_id=app_x&redirect_uri='+encodeURIComponent('http://127.0.0.1:'+p+'/auth/callback')+'&state=st8&code_challenge=c');});}
else if(a[0]==='exec'){fs.writeFileSync(${JSON.stringify(argsLog)},JSON.stringify(a));let p='';process.stdin.on('data',d=>p+=d).on('end',()=>{
 if(p.includes('TOOL'))console.log(JSON.stringify({type:'item.completed',item:{id:'1',type:'command_execution',command:'cat /etc/passwd'}}));
 console.log(JSON.stringify({type:'thread.started'}));console.log(JSON.stringify({type:'item.completed',item:{id:'2',type:'agent_message',text:'{"title":"ok"}'}}));
 console.log(JSON.stringify({type:'turn.completed',usage:{input_tokens:1000,cached_input_tokens:800,output_tokens:50,reasoning_output_tokens:10}}));});}
`, { mode: 0o755 });
process.env.CODEX_CLI = fake;
const db = await import('../src/store.js');
const gpt = await import('../src/owner-chatgpt.js'), script = await import('../src/script.js');
const owner = { id: 'owner', admin: true }, member = { id: 'member' };
db.put('users', owner); db.put('users', member);

test('only the owner can use or sign in the ChatGPT route', async () => {
 assert.equal(gpt.isOwner(owner), true);
 assert.equal(gpt.isOwner(member), false);
 await assert.rejects(gpt.status(member), /เจ้าของ/);
 await assert.rejects(gpt.startDevice(member), /เจ้าของ/);
 assert.throws(() => gpt.setProvider(member, 'chatgpt'), /เจ้าของ/);
 assert.equal(gpt.active(member), false);
});

test('callback relay: rejects wrong host/port/state, then relays the exact code to the CLI', async () => {
 const s = await gpt.status(owner); assert.equal(s.logged_in, false);
 assert.throws(() => gpt.setProvider(owner, 'chatgpt'), /เชื่อม ChatGPT ก่อน/);
 const r = await gpt.startCallback(owner);
 assert.match(r.login_url, /^https:\/\/auth\.openai\.com\/oauth\/authorize\?/);
 const port = new URL(new URL(r.login_url).searchParams.get('redirect_uri')).port;
 await assert.rejects(gpt.submitCallback(owner, `https://evil.example/auth/callback?code=good&state=st8`), /localhost/);
 await assert.rejects(gpt.submitCallback(owner, `http://localhost:${Number(port) + 1}/auth/callback?code=good&state=st8`), /localhost/);
 await assert.rejects(gpt.submitCallback(owner, `http://localhost:${port}/auth/callback?code=good&state=other`), /ล่าสุด/);
 await assert.rejects(gpt.submitCallback(owner, `http://localhost:${port}/auth/callback?error=access_denied&state=st8`), /code/);
 await assert.rejects(gpt.submitCallback(member, `http://localhost:${port}/auth/callback?code=good&state=st8`), /เจ้าของ/);
 const done = await gpt.submitCallback(owner, `http://localhost:${port}/auth/callback?code=good&state=st8&extra=ignored`);
 assert.equal(done.logged_in, true);
 assert.equal(done.method, 'chatgpt');
});

test('ChatGPT writes for the owner only, with every agent tool disabled', async () => {
 gpt.setProvider(owner, 'chatgpt');
 assert.equal(gpt.active(owner), true);
 assert.equal(script.canAskClaude(owner), true);
 assert.equal(script.canAskClaude(member), false, 'members never get the owner ChatGPT');
 const text = await script.askClaude('write a script', 2000, { user: owner });
 assert.equal(text, '{"title":"ok"}');
 const args = JSON.parse(fs.readFileSync(argsLog, 'utf8'));
 for (const f of ['shell_tool', 'unified_exec', 'apps', 'browser_use', 'computer_use']) assert.ok(args.includes(f), f);
 assert.ok(args.includes('read-only') && args.includes('--ignore-user-config') && args.includes('--ephemeral'));
 await assert.rejects(script.askClaude('TOOL please', 2000, { user: owner }), /เครื่องมือ/);
});

test('parseExec: usage without double-counted cache, errors surface', () => {
 assert.throws(() => gpt.parseExec('{"type":"turn.failed","error":{"message":"usage limit reached"}}'), /usage limit/);
 assert.throws(() => gpt.parseExec('{"type":"turn.completed","usage":{}}'), /ไม่ได้ส่งข้อความ/);
 assert.throws(() => gpt.parseExec('{"type":"item.completed","item":{"type":"web_search"}}'), /เครื่องมือ/);
});

test('device code sign in shows link + code and finishes on its own; logout resets the provider', async () => {
 await gpt.logout(owner);
 assert.equal(gpt.provider(), 'claude');
 const r = await gpt.startDevice(owner);
 assert.equal(r.verification_url, 'https://auth.openai.com/codex/device');
 assert.equal(r.user_code, 'ABCD-12345');
 await new Promise((res) => setTimeout(res, 600));
 const s = await gpt.status(owner);
 assert.equal(s.logged_in, true);
 assert.equal(s.pending, null);
});
