// Host-side bridge: only an approved local Instagram post can expose its snapshot.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const run=promisify(execFile);
const SSH=['-o','BatchMode=yes','-o','ConnectTimeout=10'];
export function signedRelayUrl(config,name,expires=Math.floor(Date.now()/1000)+6*3600){
 if(!/^[a-f0-9]{64}\.mp4$/.test(name)||!/^https:\/\/[^/]+$/.test(config.origin)||! /^[a-f0-9]{64}$/.test(config.secret))throw Error('Invalid relay configuration');
 const uri='/local-social/'+name;
 const md5=crypto.createHash('md5').update(`${expires}${uri} ${config.secret}`).digest('base64url');
 return `${config.origin}${uri}?md5=${md5}&expires=${expires}`;
}
export function relayPost(root,id){
 if(!/^sp_[\w-]{6,40}$/.test(id))throw Error('Invalid post ID');
 const base=path.join(root,'data-local');
 const p=JSON.parse(fs.readFileSync(path.join(base,'social_posts',id+'.json'),'utf8'));
 if(p.id!==id||p.platform!=='instagram'||p.local_manual!==true||p.state!=='queued'||!p.consent_at)throw Error('Post is not approved for local Instagram publishing');
 const file=path.join(base,'files','social',id+'.mp4');
 const stat=fs.lstatSync(file);
 if(!stat.isFile()||stat.size===0||stat.size>200*1024*1024)throw Error('Invalid relay video (maximum 200 MB)');
 return {file,bytes:stat.size};
}
export async function relayVideo(root,id){
 const {file,bytes}=relayPost(root,id);
 let c;try{c=JSON.parse(fs.readFileSync(path.join(root,'data','local-social-relay.json'),'utf8'));}catch{throw Error('ยังไม่ได้ตั้งค่าช่องอัปโหลดไฟล์จาก local ไป Droplet');}
 if(!/^[a-zA-Z0-9_.@-]+$/.test(c.host)||!/^\/mnt\/[a-zA-Z0-9_/-]+$/.test(c.directory))throw Error('Invalid relay destination');
 const name=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')+'.mp4';
 const url=signedRelayUrl(c,name);
 const opts={timeout:300000,maxBuffer:65536};
 const {stdout}=await run('ssh',[...SSH,c.host,`df -Pk ${c.directory}`],opts);
 const available=Number(stdout.trim().split('\n').at(-1).trim().split(/\s+/)[3])*1024;
 if(!Number.isFinite(available)||available<bytes+100*1024*1024)throw Error('พื้นที่ Droplet ไม่พอสำหรับส่งคลิป (ต้องเหลือสำรอง 100 MB)');
 const temporary=c.directory+'/'+name+'.'+crypto.randomBytes(8).toString('hex')+'.part';
 await run('scp',[...SSH,file,`${c.host}:${temporary}`],opts);
 await run('ssh',[...SSH,c.host,`chmod 644 ${temporary} && mv ${temporary} ${c.directory}/${name}`],opts);
 // Check the actual public path; never submit a URL that only this Mac can read.
 const check=await fetch(url,{method:'HEAD',redirect:'error',signal:AbortSignal.timeout(30000)});
 if(!check.ok||Number(check.headers.get('content-length'))!==bytes)throw Error('Droplet รับไฟล์แล้ว แต่ตรวจดาวน์โหลด HTTPS ไม่ผ่าน');
 return {url,bytes,expires_at:Number(new URL(url).searchParams.get('expires'))*1000};
}
