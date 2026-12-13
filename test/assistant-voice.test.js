import test from 'node:test';
import assert from 'node:assert/strict';
import {installVoice} from '../web/assistant-voice.js';
test('voice avatar listens, submits one final transcript, speaks reply, and stops on close',()=>{
 const previous={window:globalThis.window,document:globalThis.document,SpeechSynthesisUtterance:globalThis.SpeechSynthesisUtterance,speechSynthesis:globalThis.speechSynthesis};
 const mic={},interrupt={},label={},nodes={'[data-mic]':mic,'[data-interrupt]':interrupt,'.voice-state':label},area={dataset:{},querySelector:s=>nodes[s]},events={};let recognition,spoken,started=0,cancelled=0;
 class Recognition{constructor(){recognition=this;}start(){started++;this.onstart?.();}stop(){this.onend?.();}abort(){this.onend?.();}}
 const synthesis={cancel(){cancelled++;},getVoices:()=>[{lang:'th-TH'}],speak:u=>{spoken=u;}};
 globalThis.window={SpeechRecognition:Recognition,speechSynthesis:synthesis};globalThis.speechSynthesis=synthesis;globalThis.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};globalThis.document={createElement:()=>area,addEventListener(){},hidden:false};const panel={open:true,querySelector:()=>({after(){}}),addEventListener:(name,fn)=>events[name]=fn};
 try{const requests=[];let voice;voice=installVoice(panel,{submit:text=>{requests.push(text);voice.think();}});mic.onclick();assert.equal(area.dataset.state,'listening');const partial=[{transcript:'สวัสดี'}];partial.isFinal=false;recognition.onresult({resultIndex:0,results:[partial]});assert.equal(requests.length,0);partial.isFinal=true;recognition.onresult({resultIndex:0,results:[partial]});assert.deepEqual(requests,['สวัสดี']);assert.equal(area.dataset.state,'thinking');voice.reply('สวัสดีครับ');assert.equal(area.dataset.state,'speaking');assert.equal(spoken.text,'สวัสดีครับ');spoken.onend();assert.ok(started>=2);events.close();assert.equal(area.dataset.state,'idle');assert.ok(cancelled>0);const old=spoken;voice.reply('ไมค์ปิดแล้ว');assert.equal(spoken,old);
 }finally{for(const [key,value]of Object.entries(previous)){if(value===undefined)delete globalThis[key];else globalThis[key]=value;}}
});
