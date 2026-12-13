'use strict';
const stages=[
['รับข่าวตามเวลา','free','ตั้งเวลา Feed','Timer ตรวจเวลา Asia/Bangkok แล้วดึง Google News RSS / RSS ที่กำหนด เลือก NewsData ได้เมื่อกำหนด key','RSS ไม่เรียก LLM; NewsData อาจมีค่าแพ็กเกจแยก ค่า network/server ยังมี','ใช้ RSS และดึงครั้งเดียวต่อวัน แคชผล แทนการให้ AI ค้นข่าวใหม่ทุกคลิป','src/news/engine.js · tick() / src/news/sources.js','รายการข่าว + URL + วันที่'],
['กรองข่าวและจับคู่ช่อง','free','คัดข่าวด้วยกฎ','ตัดข่าวเก่า ข่าวซ้ำ คำต้องห้าม แล้วให้คะแนนด้วย keyword และหมวดช่อง ไม่เรียก AI','0 input / 0 output; ข่าวที่ไม่ผ่านจบที่ขั้นนี้','กรองก่อนเรียก AI และใช้ preview ข่าวซึ่งไม่เรียก Claude','src/news/engine.js · rank() / run({dry:true})','ข่าวที่เหมาะกับช่อง'],
['แตกมุมเล่าและเลือกช่อง','paid','หนึ่ง call ต่อหนึ่งข่าว','ส่งพาดหัว สรุปข่าว และรายชื่อช่อง ให้ AI แตกหลายหัวข้อพร้อมช่องปลายทาง อาจตอบ skip ได้','input สมมติ 1,800; output 100 + 160 ต่อคลิป โดย API จำกัด output 3,000 ต่อ call — ไม่ใช่ใช้เต็มทุกครั้ง','ลดจำนวนช่องใน prompt และแตกหลายคลิปใน call เดียว; planner นี้ยังไม่รวมใน projectUsage','src/news/engine.js · plan()','หัวข้อ + angle + channel ID'],
['จองเวลาและงบผลิต','free','Schedule การผลิต','หา slot ว่างตาม peak/เวลาช่อง ภายในอายุข่าว สำรองงบ แล้วสร้าง run สถานะ queued','ไม่เรียก LLM; reserve_per_clip เป็นงบกันไว้ ไม่ใช่ค่าใช้จริง','ลด clips_per_news เมื่อช่วงเวลาว่างไม่พอ จะได้ไม่จ่าย planner สำหรับหัวข้อที่เข้าคิวไม่ได้','src/automation/engine.js · prepare() / nextSlot()','queued + publish_at + settings snapshot'],
['เขียนบทและ storyboard','paid','1 call ต่อคลิป + retry','AI สร้าง title, shots, lines, scene props และกล้อง ตรวจบทด้วยกฎ ถ้าไม่ผ่านให้เขียนแก้ รวมไม่เกิน 2 attempts','ตัวอย่าง 2,500 input / 1,800 output ต่อ call; API output cap 4,000 ไม่ใช่ usage จริง','ให้ brief กระชับและล็อกความยาวบท ลดการสร้างซ้ำทั้งคลิป','src/script.js · writeScript() / automation advance()','บทที่ผ่าน scriptQuality'],
['สร้างภาพประกอบ SVG','paid','แบ่งครั้งละไม่เกิน 4 ฉาก','AI เขียนโค้ด SVG เป็นข้อความ ไม่ใช่ image API; แต่ละ batch ส่งเรื่องทั้งเรื่อง automation ค่าเริ่มต้นวาดใหม่','สมมติ input 2,200/batch และ output 850/ภาพ; API output cap 8,000/batch คลังเดิมยังเรียก AI เลือกภาพ','ใช้ art:false กับ stickman หรือ fresh:false สำหรับ reuse; illustration/kids ไม่ใช้คลังเดิมในโค้ดนี้','src/script.js · drawArt() / src/service.js','SVG + script พร้อมส่ง worker'],
['สร้างเสียงพากย์','free','Worker / TTS','สร้างเสียงทีละบรรทัดและแคชตามข้อความ เสียง ความเร็ว และ provider พร้อมวัดเวลาเสียง','0 LLM tokens; macOS/MMS ประมวลผลในเครื่อง ไม่มีค่าต่อ call; Edge ไม่มี API charge ใน integration นี้แต่พึ่งบริการภายนอก; Google TTS มีค่าบริการแยก','ใช้ cache เสียงและเสียงในเครื่อง ใส่ค่า TTS เพิ่มเองในค่าอื่นหากใช้ provider แบบชำระเงิน','src/tts/index.js / worker/produce.js','audio + timeline'],
['ตัดต่อ ใส่ซับ และ render','free','Chromium + FFmpeg','นำฉาก เสียง ซับตาม timeline และเอฟเฟกต์กล้องมาประกอบเป็น MP4 แล้วอัปโหลดกลับ server','0 LLM tokens; ใช้ CPU เวลาเครื่อง ไฟฟ้า storage และ bandwidth','แก้หรือ render ใหม่จากบท/ภาพเดิม ไม่ต้องเรียก AI ซ้ำ; ลดงาน render ที่ไม่ผ่านตรวจบท','worker/start.js / worker/produce.js','MP4 + metadata + subtitles'],
['ตรวจไฟล์และอนุมัติ','review','QA + คนตรวจ','ตรวจ duration / timeline / media ด้วยโค้ด งานที่ไม่ผ่านหรืออยู่โหมด review ต้องให้คนตรวจ ช่องการเงิน สุขภาพ และ editorial_style=news ต้องตรวจเสมอ','0 LLM tokens สำหรับ technical QA; คนตรวจมีต้นทุนเวลา การแก้บทหรือวาดใหม่จึงเกิด token เพิ่ม','แยก technical QA ออกจากการตรวจข้อเท็จจริง ไม่สร้างทุกอย่างใหม่เพื่อแก้จุดเดียว','src/automation/engine.js · checking / src/automation/quality.js','needs_review หรือ ready'],
['ตั้งเวลาโพสต์คลิป','free','Schedule การเผยแพร่','สร้าง social asset และ social post ในคิว ตรวจ slot ซ้ำและวันหมดอายุข่าว บันทึก post ID กันโพสต์ซ้ำ','0 LLM tokens; ค่าบริการโฮสต์/แพลตฟอร์มแยกต่างหาก ไม่รับรองว่าทุกแพลตฟอร์มฟรีทั้งหมด','ใช้คิวเดิมและ idempotency; TikTok ใน flow นี้ต้องตรวจและส่งผ่านหน้าช่องและโพสต์','src/automation/engine.js · ready / social.schedule()','scheduled + social post ID'],
['ส่งคลิปและติดตามผล','free','Upload → processing → published','เมื่อถึงเวลาคิวเรียก provider เพื่อลงคลิป ติดตามผลจน published; failed/held/review กลับให้ตรวจ','0 LLM tokens สำหรับการอัปโหลดและตรวจสถานะโพสต์','retry เฉพาะ upload/check โดยเก็บไฟล์เดิม ไม่ผลิตคลิปใหม่โดยไม่จำเป็น','src/social/providers.js / automation scheduled','published หรือ needs_review'],
['เก็บผลเพื่อวางแผนรอบถัดไป','free','Feedback loop','เก็บสถานะและข้อมูลผลลัพธ์ ฟังก์ชันวิเคราะห์สูตรในระบบใช้โค้ด; การเรียก AI คิดหัวข้อใหม่เป็นต้นทุนอีกรอบ','0 LLM tokens สำหรับกฎวิเคราะห์; suggestTopics ของคิวทั่วไปเป็นคนละ call กับ planner ข่าว และไม่รวมในแบบจำลองข่าวนี้','รวมข้อมูลสรุปแทนส่งประวัติทั้งหมด แยกต้นทุน news planner จาก auto replenish','src/automation/learning.js / replenish()','ข้อมูลปรับแผน → รอบ Feed ถัดไป']
];
const defaults={planIn:1800,planBase:100,planEach:160,scriptIn:2500,scriptOut:1800,artIn:2200,artOut:850,reuseOut:30,catalogIn:1500};
const labels={planIn:'Planner input / ข่าว',planBase:'Planner output ตั้งต้น',planEach:'Planner output / หัวข้อ',scriptIn:'บท input / call',scriptOut:'บท output / call',artIn:'ภาพ input / batch',artOut:'ภาพ output / ภาพใหม่',reuseOut:'ภาพ output / ภาพใช้ซ้ำ',catalogIn:'คลังภาพ input เพิ่ม / batch'};
const $=id=>document.getElementById(id),fmt=n=>n.toLocaleString('th-TH',{maximumFractionDigits:0}),baht=n=>'฿'+n.toLocaleString('th-TH',{minimumFractionDigits:2,maximumFractionDigits:2});
const rates={sonnet:[2,10],haiku:[.1,.5],opus:[4,20]};
let selected=2;
function calculate(v,a){
 const clips=v.news*v.clips,batches=Math.ceil(v.shots/4),r=rates[v.model],usd=(i,o)=>(i*r[0]+o*r[1])/1e6*v.fx;
 const planIn=v.news*a.planIn,planOut=v.news*Math.min(3000,a.planBase+v.clips*a.planEach),calls=clips*(1+v.retry/100);
 const scriptIn=calls*a.scriptIn,scriptOut=calls*Math.min(4000,a.scriptOut),reuse=v.art==='reuse'?.75:0;
 const artCalls=v.art==='kit'?0:clips*batches,artIn=artCalls*(a.artIn+(reuse?a.catalogIn:0));
 // Apply the API output cap to each batch, including a partial final batch.
 let artPerClip=0;for(let i=0;i<v.shots;i+=4)artPerClip+=Math.min(8000,Math.min(4,v.shots-i)*((1-reuse)*a.artOut+reuse*a.reuseOut));
 const artOut=v.art==='kit'?0:clips*artPerClip;
 const rows=[{stage:2,calls:v.news,input:planIn,output:planOut},{stage:4,calls,input:scriptIn,output:scriptOut},{stage:5,calls:artCalls,input:artIn,output:artOut}].map(x=>({...x,cost:usd(x.input,x.output)}));
 const cost=rows.reduce((n,x)=>n+x.cost,0),tokens=rows.reduce((n,x)=>n+x.input+x.output,0);
 return {clips,rows,cost,tokens,monthly:cost*30+v.fixed,saving:rows[2].cost*30};
}
if(typeof module!=='undefined')module.exports={calculate,defaults};
if(typeof document!=='undefined'){
$('assumptions').innerHTML=Object.keys(defaults).map(k=>`<label>${labels[k]}<input id="${k}" type="number" min="0" max="50000" value="${defaults[k]}"></label>`).join('');
function number(id){const el=$(id),raw=Number(el.value);return Math.min(Number(el.max),Math.max(Number(el.min),Number.isFinite(raw)?raw:0));}
let diagramScale=1,autoFit=true;
function sizeDiagram(){
 const svg=$('flow').querySelector('svg');if(!svg)return;
 if(autoFit)diagramScale=Math.max(innerWidth<650?.65:.45,Math.min(1,($('flow').clientWidth-24)/1620));
 svg.style.width=(1620*diagramScale)+'px';svg.style.height=(1340*diagramScale)+'px';$('zoomValue').textContent=Math.round(diagramScale*100)+'%';
}
function drawDiagram(result){
 const positions=[[80,140],[480,140],[880,140],[1280,140],[1280,560],[880,560],[480,560],[80,560],[80,920],[480,920],[880,920],[1280,920]];
 const line=(d,kind='main')=>`<path class="edge ${kind}" d="${d}" marker-end="url(#arrow-${kind})"/>`;
 const label=(x,y,text,kind='')=>`<text class="edge-label ${kind}" x="${x}" y="${y}" text-anchor="middle">${text}</text>`;
 const gate=(x,y,a,b)=>`<g class="gate"><path d="M${x} ${y-48} L${x+52} ${y} L${x} ${y+48} L${x-52} ${y}Z"/><text x="${x}" y="${y-5}" text-anchor="middle">${a}<tspan x="${x}" dy="23">${b}</tspan></text></g>`;
 const stop=(x,y,w,title,sub='')=>`<g class="exception"><rect x="${x}" y="${y}" width="${w}" height="${sub?70:46}" rx="18"/><text x="${x+w/2}" y="${y+29}" text-anchor="middle">${title}${sub?`<tspan x="${x+w/2}" dy="25">${sub}</tspan>`:''}</text></g>`;
 let edges=line('M330 230H480')+line('M730 230H753')+line('M857 230H880')+line('M1130 230H1280')+line('M1405 320V560');
 edges+=line('M1280 650H1257')+line('M1153 650H1130')+line('M880 650H730')+line('M480 650H330')+line('M205 740V920');
 edges+=line('M330 1010H353')+line('M457 1010H480')+line('M730 1010H880')+line('M1130 1010H1280');
 edges+=line('M805 278V345','retry')+line('M1205 602V530H1405V560','retry');
 edges+=line('M1205 698V755','retry');
 edges+=line('M405 1058V1140','retry')+line('M255 1175H205V1100','retry');
 edges+=line('M1005 1100V1140','retry')+line('M855 1175H605V1100','retry');
 edges+=line('M1405 1100V1290H30V230H80','feedback');
 const costs=stages.map((s,i)=>{
  const [x,y]=positions[i],row=result.rows.find(r=>r.stage===i),paid=row&&(row.input+row.output)>0,type=paid?'paid':s[1]==='review'?'review':'free';
  return `<foreignObject x="${x}" y="${y}" width="250" height="180"><div xmlns="http://www.w3.org/1999/xhtml" class="diagram-node-wrap"><button class="node diagram-node ${type}-node" data-step="${i}" aria-pressed="${selected===i}" aria-controls="detail"><small>${String(i+1).padStart(2,'0')} / ${['FEED','FILTER','AI PLANNER','SCHEDULE','AI SCRIPT','AI ART','VOICE','EDIT / RENDER','QA / REVIEW','POST QUEUE','PUBLISH','FEEDBACK'][i]}</small><b>${s[0]}</b><span class="${type}">${paid?'ใช้ token · '+baht(row.cost)+'/วัน':'ฟรีค่า LLM · 0 token'}</span><span class="amount">${paid?fmt(row.input+row.output)+' tokens/วัน':i===6?'TTS อาจมีค่าบริการแยก':i===7?'ใช้เครื่อง / ไฟ / Storage':i===8?'คนตรวจมีต้นทุนเวลา':'ทำงานด้วยโค้ด'}</span></button></div></foreignObject>`;
 }).join('');
 $('flow').innerHTML=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1620 1340" aria-labelledby="diagramTitle diagramDesc"><title id="diagramTitle">Workflow ข่าวถึงคลิปพร้อมต้นทุน</title><desc id="diagramDesc">ข่าว ผ่านตัวกรองและ AI วางแผน เข้าคิวผลิต เขียนบท ตรวจบท สร้างภาพ เสียง ตัดต่อ ตรวจคุณภาพ ตั้งเวลาโพสต์ ส่งคลิป และเก็บผล เส้นประสีส้มแสดงการข้ามหรือแก้ไข เส้นประสีเทาวนกลับรอบถัดไป</desc><defs>${['main','retry','feedback'].map(k=>`<marker id="arrow-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z"/></marker>`).join('')}</defs><rect class="lane" x="60" y="50" width="1500" height="370" rx="24"/><rect class="lane" x="60" y="470" width="1500" height="330" rx="24"/><rect class="lane" x="60" y="850" width="1500" height="400" rx="24"/><text class="lane-title" x="85" y="100">รับข่าวและวางแผน</text><text class="lane-title" x="85" y="515">ผลิตคลิป</text><text class="lane-title" x="85" y="895">ตรวจ อนุมัติ และเผยแพร่</text>${edges}${gate(805,230,'ข่าว','ผ่าน?')}${gate(1205,650,'บท','ผ่าน?')}${gate(405,1010,'พร้อม','โพสต์?')}${stop(715,345,180,'ข้ามข่าว')}${stop(1120,755,390,'ครบ 2 ครั้งยังไม่ผ่าน: พักตรวจ')}${stop(255,1140,300,'พักให้คนตรวจ / แก้เฉพาะจุด','แก้บท ภาพ หรือเสียง แล้วตรวจใหม่')}${stop(855,1140,300,'โพสต์ไม่ผ่าน / held / review','ตรวจแล้วเข้าคิวใหม่ ใช้คลิปเดิม')}${label(405,210,'RSS / URL')}${label(845,180,'ผ่าน')}${label(1205,210,'หัวข้อ + ช่อง')}${label(1430,435,'คิวผลิต')}${label(805,318,'ไม่ผ่าน','warning')}${label(1285,514,'ไม่ผ่าน: เขียนแก้อีก 1 ครั้ง','warning')}${label(1160,610,'ผ่าน')}${label(805,630,'SVG + บท')}${label(405,630,'เสียง + timeline')}${label(260,835,'MP4')}${label(465,910,'อนุมัติ')}${label(805,990,'ถึงเวลาโพสต์')}${label(1205,990,'published')}${label(450,1125,'ไม่ผ่าน / ต้องตรวจ','warning')}${label(1050,1125,'ต้องตรวจ','warning')}${label(760,1278,'ผลการโพสต์ → ปรับแผน → รับข่าวรอบถัดไป','feedback-label')}${costs}</svg>`;
 sizeDiagram();
}

function render(){
 const v={};for(const k of ['news','clips','shots','retry','fx','fixed'])v[k]=number(k);for(const k of ['news','clips','shots'])v[k]=Math.round(v[k]);v.art=$('art').value;v.model=$('model').value;
 const a={};for(const k of Object.keys(defaults))a[k]=number(k);const result=calculate(v,a);
 $('tokens').textContent=fmt(result.tokens/result.clips);$('perClip').textContent=baht(result.cost/result.clips);$('monthly').textContent=baht(result.monthly);$('volume').textContent=fmt(result.clips*30)+' คลิป · ค่าอื่น '+baht(v.fixed)+'/เดือน';$('savings').textContent=baht(result.saving);
 drawDiagram(result);
 const s=stages[selected],row=result.rows.find(x=>x.stage===selected);
 $('detail').innerHTML=`<span class="eyebrow">STEP ${String(selected+1).padStart(2,'0')}</span><h3>${s[0]}</h3><p>${s[3]}</p><h4>ได้อะไรจากขั้นนี้</h4><p>${s[7]}</p><h4>Token และค่าใช้จ่าย</h4><p>${s[4]}</p>${row?`<p class="boundary">ตามสมมติฐานที่เลือก: ${fmt(row.input)} input + ${fmt(row.output)} output ต่อวัน = <b>${baht(row.cost)}</b></p>`:''}<h4>วิธีประหยัด</h4><p>${s[5]}</p><p class="boundary"><code>${s[6]}</code></p>`;
 $('ledger').innerHTML=stages.map((s,i)=>{const r=result.rows.find(x=>x.stage===i);return `<tr><td>${String(i+1).padStart(2,'0')} ${s[0]}</td><td>${r?r.calls.toLocaleString('th-TH',{maximumFractionDigits:2}):'—'}</td><td>${r?fmt(r.input):'0'}</td><td>${r?fmt(r.output):'0'}</td><td>${r?baht(r.cost):'ฟรีค่า LLM'}</td></tr>`;}).join('')+`<tr class="total"><td>รวม AI / วัน</td><td></td><td>${fmt(result.rows.reduce((n,x)=>n+x.input,0))}</td><td>${fmt(result.rows.reduce((n,x)=>n+x.output,0))}</td><td>${baht(result.cost)}</td></tr>`;
}
$('flow').addEventListener('click',e=>{const node=e.target.closest('[data-step]');if(node){selected=Number(node.dataset.step);render();$('flow').querySelector(`[data-step="${selected}"]`).focus({preventScroll:true});}});
for(const [id,delta] of [['zoomIn',.15],['zoomOut',-.15]])$(id).addEventListener('click',()=>{autoFit=false;diagramScale=Math.max(.35,Math.min(1.5,diagramScale+delta));sizeDiagram();});
$('zoomFit').addEventListener('click',()=>{autoFit=true;sizeDiagram();$('flow').scrollTo(0,0);});
new ResizeObserver(()=>sizeDiagram()).observe($('flow'));
document.querySelectorAll('input,select').forEach(el=>el.addEventListener('input',render));$('print').addEventListener('click',()=>window.print());render();
}
