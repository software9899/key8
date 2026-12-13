import { generateVoice } from '../src/tts/index.js';
import { generateMusic } from '../src/music/provider.js';
import { musicLayout } from '../src/music/layout.js';
import { isMusic } from '../src/content.js';
import { config } from '../src/config.js';
export async function produceMedia(task,dir,{signal,onProgress,voiceGenerator=generateVoice,musicGenerator=generateMusic}={}){
 let voice,data;
 if(isMusic(task.content_type)){
  if(!task.music_plan)throw Object.assign(Error('ไม่มีแผนเพลง'),{permanent:true});
  const track=await musicGenerator(task.music_plan,dir,{signal});voice={...track,timeline:[]};data=musicLayout(task.music_plan,task.script,track.total,task.captions!==false);voice.timeline=data.timeline;
 }else{
  if(config.ttsProvider==='espeak'&&voiceGenerator===generateVoice)throw Object.assign(Error('Configure macos, google or mms TTS for Thai narration'),{permanent:true});
  const script=structuredClone(task.script);for(const sh of script.shots)for(const line of sh.lines){let say=line.say||line.t;for(const pair of task.pronunciations||[])say=say.split(pair.from).join(pair.to);line.say=say;}
  voice=await voiceGenerator(script,{lang:task.language||'th',speed:1,maxSeconds:600,dir,onProgress});
  if(voice.total>task.seconds*1.2)throw Object.assign(Error('บทพากย์ยาวเกินแผน 20% กรุณาย่อบทใน Studio แล้วลองใหม่'),{permanent:true});
  data={presenter:task.presenter||null,visual_style:task.visual_style||'stickman',captions:task.captions!==false,script:{title:voice.script.title,shots:voice.script.shots.map(s=>({...s,speakers:s.lines.map(l=>l.speaker||''),lines:s.lines.map(l=>l.t)}))},timeline:voice.timeline,total:voice.total};
 }
 if(signal?.aborted)throw Error('Lease was cancelled');return {voice,data};
}
