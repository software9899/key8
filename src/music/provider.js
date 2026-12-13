import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { probeDuration } from '../render/proc.js';
export function musicAvailable(){return !!(process.env.MINIMAX_MUSIC_API_KEY||process.env.MINIMAX_MUSIC_KEY_FILE&&fs.existsSync(process.env.MINIMAX_MUSIC_KEY_FILE));}
export function musicPayload(plan){return {model:process.env.MINIMAX_MUSIC_MODEL||'music-3.0',prompt:plan.prompt+(plan.instrumental?'\nInstrumental only. No vocals, lyrics, humming or speech.':''),...(plan.instrumental?{is_instrumental:true}:{lyrics:plan.lyrics}),output_format:'hex',audio_setting:{sample_rate:44100,bitrate:128000,format:'mp3'}};}
export async function generateMusic(plan,dir,{signal,fetcher=fetch}={}){
 const key=process.env.MINIMAX_MUSIC_API_KEY||(process.env.MINIMAX_MUSIC_KEY_FILE?fs.readFileSync(process.env.MINIMAX_MUSIC_KEY_FILE,'utf8').trim():'');
 if(!key)throw Object.assign(Error('ตั้งค่า MiniMax Music API บน worker หรือเลือก worker ที่มีบริการสร้างเพลง'),{permanent:true});
 const body=JSON.stringify(musicPayload(plan)),hash=crypto.createHash('sha256').update(body).digest('hex').slice(0,24),audio=path.join(dir,'music-'+hash+'.mp3'),pending=audio+'.pending';fs.mkdirSync(dir,{recursive:true});
 if(fs.existsSync(audio))return {audio,total:await probeDuration(audio),provider:'minimax-music',cached:true};
 if(fs.existsSync(pending))throw Object.assign(Error('คำขอเพลงก่อนหน้ายังไม่ทราบผล ตรวจบริการ/บิลก่อนสร้างซ้ำ (มีไฟล์ .pending ในโฟลเดอร์งาน)'),{permanent:true});
 fs.writeFileSync(pending,JSON.stringify({created:Date.now(),hash}),{flag:'wx',mode:0o600});
 try{
 const response=await fetcher('https://api.minimax.io/v1/music_generation',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body,signal:signal?AbortSignal.any([signal,AbortSignal.timeout(10*60000)]):AbortSignal.timeout(10*60000),redirect:'error'});
 if(!response.ok){if([400,401,403,429].includes(response.status))fs.rmSync(pending,{force:true});throw Error('Music API HTTP '+response.status);}
 let size=0;const chunks=[];for await(const chunk of response.body){size+=chunk.length;if(size>48*1024*1024)throw Error('Music response exceeds size limit');chunks.push(chunk);}
 const result=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(result.base_resp?.status_code!==0||result.data?.status!==2)throw Error('Music provider did not return a completed track');
 const hex=result.data.audio;if(typeof hex!=='string'||!hex.length||hex.length%2||!/^[a-f\d]+$/i.test(hex))throw Error('Music provider returned invalid audio');
 const tmp=audio+'.part';fs.writeFileSync(tmp,Buffer.from(hex,'hex'),{mode:0o600});
 let total;try{total=await probeDuration(tmp);if(!Number.isFinite(total)||total<=1||total>600)throw Error('เพลงต้องมีความยาว 1–600 วินาที');fs.renameSync(tmp,audio);}finally{fs.rmSync(tmp,{force:true});}
 fs.rmSync(pending,{force:true});return {audio,total,provider:'minimax-music',cached:false};
 }catch(e){throw Object.assign(Error(`สร้างเพลงไม่สำเร็จ: ${e.message?.startsWith('Music')||e.message?.startsWith('เพลง')?e.message:'ตรวจการเชื่อมต่อและสถานะคำขอที่บริการสร้างเพลง'}`),{permanent:true});}
}
