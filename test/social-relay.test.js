import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import {relayPost,signedRelayUrl} from '../mac/social-relay.js';
test('relay permits only consented, queued local Instagram snapshots and rejects paths/symlinks',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'relay-test-'));
 try{
 const dir=path.join(root,'data-local');fs.mkdirSync(path.join(dir,'social_posts'),{recursive:true});fs.mkdirSync(path.join(dir,'files/social'),{recursive:true});
 const id='sp_test1234',record=path.join(dir,'social_posts',id+'.json'),file=path.join(dir,'files/social',id+'.mp4');
 const post={id,platform:'instagram',local_manual:true,state:'queued',consent_at:Date.now()};
 fs.writeFileSync(file,'video');fs.writeFileSync(record,JSON.stringify(post));
 assert.equal(relayPost(root,id).bytes,5);
 for(const patch of [{state:'published'},{state:'cancelled'},{local_manual:false},{consent_at:null},{platform:'facebook'}]){
 fs.writeFileSync(record,JSON.stringify({...post,...patch}));assert.throws(()=>relayPost(root,id));
 }
 assert.throws(()=>relayPost(root,'../../secret'));
 fs.writeFileSync(record,JSON.stringify(post));fs.unlinkSync(file);fs.symlinkSync(record,file);assert.throws(()=>relayPost(root,id));
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
test('relay signs path and expiry using nginx secure-link format',()=>{
 const c={origin:'https://media.example.com',secret:'a'.repeat(64)},name='b'.repeat(64)+'.mp4',exp=1800000000;
 const u=new URL(signedRelayUrl(c,name,exp));
 assert.equal(u.searchParams.get('md5'),crypto.createHash('md5').update(`${exp}${u.pathname} ${c.secret}`).digest('base64url'));
 assert.notEqual(signedRelayUrl(c,name,exp),signedRelayUrl(c,name,exp+1));
 assert.throws(()=>signedRelayUrl(c,'../secret',exp));
 assert.throws(()=>signedRelayUrl({...c,origin:'http://localhost'},name,exp));
});
