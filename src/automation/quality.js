import { run } from '../render/proc.js';
import { config } from '../config.js';
export function scriptQuality(script,settings={}){
 const lines=(script?.shots||[]).flatMap(s=>(s.lines||[]).map(l=>String(l.say||l.t||'').trim()));
 const issues=[];if(lines.length<2)issues.push('บทสั้นเกินไปหรือไม่มีเนื้อหา');
 if(lines.some(l=>l.length>220))issues.push('มีประโยคยาวเกิน 220 ตัวอักษร');
 if(lines.some(l=>/https?:\/\/|\{\{|\[TODO\]|<script/i.test(l)))issues.push('บทมีข้อความ placeholder หรือ URL ที่อาจถูกอ่านออกเสียง');
 if(new Set(lines).size<lines.length*.7)issues.push('บทมีประโยคซ้ำมากเกินไป');
 const text=lines.join(' ');for(const word of settings.forbidden||[])if(text.toLowerCase().includes(word.toLowerCase()))issues.push('พบคำหรือหัวข้อที่ช่องไม่อนุญาต: '+word);
 return {passed:issues.length===0,issues,checks:['nonempty','length','placeholders','repetition','forbidden'],unchecked:['ความถูกต้องของข้อเท็จจริง','สิทธิ์ในเนื้อหา','คุณภาพการออกเสียงเชิงภาษา']};
}
export async function mediaQuality(file,expectedDuration){
 const json=JSON.parse(await run(config.ffprobe,['-v','error','-protocol_whitelist','file,pipe','-show_streams','-show_format','-of','json',file],{timeout:30000}));
 const video=json.streams.find(s=>s.codec_type==='video'),audio=json.streams.find(s=>s.codec_type==='audio'),duration=Number(json.format?.duration);const issues=[];
 if(!video||video.codec_name!=='h264')issues.push('วิดีโอต้องเป็น H.264');if(!audio)issues.push('ไม่มีเสียงพากย์');
 if(!Number.isFinite(duration)||duration<=1||duration>600)issues.push('ความยาวไม่ถูกต้อง');
 if(video&&video.height<=video.width)issues.push('ต้องเป็นวิดีโอแนวตั้ง');
 if(expectedDuration&&Math.abs(duration-expectedDuration)>Math.max(2,expectedDuration*.1))issues.push('ความยาวไฟล์ไม่ตรงกับเสียงและซับ');
 // ffmpeg validates decoding as well as measuring silence/black frames. No semantic quality claims.
 let decoded='';try{decoded=await run(config.ffmpeg,['-hide_banner','-nostats','-v','info','-i',file,'-vf','blackdetect=d=2:pix_th=0.05','-af','silencedetect=n=-45dB:d=3,volumedetect','-f','null','-'],{timeout:180000,captureStderr:true});}catch{issues.push('ถอดรหัสไฟล์วิดีโอไม่สำเร็จ');}
 const silence=[...decoded.matchAll(/silence_duration: ([\d.]+)/g)].reduce((n,m)=>n+Number(m[1]),0);
 const black=[...decoded.matchAll(/black_duration:([\d.]+)/g)].reduce((n,m)=>n+Number(m[1]),0);
 if(duration&&silence/duration>.25)issues.push('ช่วงเงียบเกิน 25% ของคลิป');
 if(duration&&black/duration>.2)issues.push('ภาพมืดเกิน 20% ของคลิป');
 return {passed:!issues.length,issues,duration,width:video?.width,height:video?.height,silence_seconds:silence,black_seconds:black,checks:['decode','duration','portrait','audio','silence','black'],unchecked:['การออกเสียง','ความตรงของภาพกับบท','ความถูกต้องของเนื้อหา']};
}
export function timelineQuality(timeline,total,{allowEmpty=false}={}){const issues=[];if(!Number.isFinite(total)||total<=1||total>600)issues.push('ความยาวเสียงไม่ถูกต้อง');if(!Array.isArray(timeline))return {passed:false,issues:['ไม่มีซับ']};let end=0;for(const l of timeline||[]){if(!Number.isFinite(l.start)||!Number.isFinite(l.end)||l.start<end||l.end<=l.start||l.end>total+.1)issues.push('เวลาซับซ้อนทับหรือเกินความยาวไฟล์');if(!String(l.text||'').trim())issues.push('ซับว่าง');end=l.end;}if(!timeline?.length&&!allowEmpty)issues.push('ไม่มีซับ');return {passed:!issues.length,issues:[...new Set(issues)]};}
