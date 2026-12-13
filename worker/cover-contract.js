import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';
const exec=(bin,args)=>{const r=spawnSync(bin,args,{encoding:'utf8',timeout:180000,maxBuffer:4*1024*1024});if(r.error||r.status!==0)throw Error('Cover validation: '+(r.error?.message||r.stderr||bin).slice(-500));return r;};
const probe=file=>JSON.parse(exec('ffprobe',['-v','error','-show_streams','-show_format','-of','json',file]).stdout);
export const stickmanContract=`For stickman, keep the SAME genhaha-stickman visual language regardless of AI provider: use the shipped scene kit, consistent channel character, flat cream/sky/night backgrounds, thick outlined subtitles, white title boxes with red accent, and channel eyebrow on the cover. Use the channel's saved theme when present. Vary scenes to fit the topic without inventing a replacement template. Deliver the actual rendered cover as out/video.jpg. Keep a readable 1–2-line cover title at the skill's documented title size; split long titles instead of shrinking to tiny text. Do not turn cover.seconds off or omit the cover as a renderer/sandbox workaround. The worker enforces the cover on the first 0.1 seconds of the video without shifting narration or subtitles. A JPEG alone is not sufficient delivery. Do not claim a frame inspection you did not perform.`;
export function coverSimilarity(video,poster,at=0){const r=exec('ffmpeg',['-nostdin','-v','info','-ss',String(at),'-i',video,'-i',poster,'-filter_complex','[0:v]trim=end_frame=1,setpts=PTS-STARTPTS,scale=270:480,format=yuv420p[v];[1:v]scale=270:480,format=yuv420p[c];[v][c]ssim','-frames:v','1','-f','null','-']);const m=r.stderr.match(/All:([0-9.]+)/);if(!m)throw Error('Cannot compare cover to opening frame');return Number(m[1]);}
const audioHash=video=>exec('ffmpeg',['-nostdin','-v','error','-i',video,'-map','0:a:0','-c','copy','-f','hash','-hash','sha256','-']).stdout.trim();
export function finalizeCover({video,poster,style}){
 if(!fs.existsSync(poster)||fs.statSync(poster).size<100)throw Error('ต้องส่งปก video.jpg ที่อ่านได้ก่อนส่งมอบคลิป');
 const before=probe(video),v=before.streams.find(s=>s.codec_type==='video'),image=probe(poster).streams.find(s=>s.codec_type==='video');
 if(!v||!image||image.codec_name!=='mjpeg'||image.width!==v.width||image.height!==v.height)throw Error('ปก JPEG ต้องมีขนาดตรงกับวิดีโอ');
 if(String(style).replace(/^genhaha-/,'')!=='stickman')return {version:1,poster_valid:true,applied:false};
 const initial=[coverSimilarity(video,poster),coverSimilarity(video,poster,.066)];if(initial.every(x=>x>=.985))return {version:1,poster_valid:true,applied:false,cover_seconds:.1,similarity:initial};
 const output=path.join(path.dirname(video),'video.cover-verified.mp4');if(fs.existsSync(output))throw Error('มีไฟล์ตรวจปกค้างอยู่ ต้องตรวจงานก่อนทำซ้ำ');
 const hash=audioHash(video);
 exec('ffmpeg',['-nostdin','-v','error','-i',video,'-i',poster,'-filter_complex',`[1:v]scale=${v.width}:${v.height},setsar=1,format=yuv420p[c];[0:v][c]overlay=0:0:enable='lt(t,0.1)',format=yuv420p[v]`,'-map','[v]','-map','0:a:0','-c:v','libx264','-crf','18','-preset','veryfast','-c:a','copy','-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-movflags','+faststart',output]);
 const after=probe(output),a=after.streams.find(s=>s.codec_type==='video');const similarity=[coverSimilarity(output,poster),coverSimilarity(output,poster,.066)];
 if(a.width!==v.width||a.height!==v.height||Math.abs(Number(after.format.duration)-Number(before.format.duration))>.05||audioHash(output)!==hash||similarity.some(x=>x<.985))throw Error('แก้ปกแล้วไฟล์ไม่ผ่านการตรวจภาพ เสียง หรือความยาว');
 const backup=path.join(path.dirname(video),'video.before-cover-'+Date.now()+'.mp4');fs.renameSync(video,backup);fs.renameSync(output,video);
 return {version:1,poster_valid:true,applied:true,cover_seconds:.1,similarity,audio_unchanged:true,duration_unchanged:true,backup};
}
