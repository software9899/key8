export const STEPS=['feed','plan','script','art','voice','render','review','schedule'];
const fail=(s,m)=>Object.assign(Error(m),{status:s});
// Each click advances exactly one durable step. Polling never starts paid work.
export function createTrialEngine(d){
 const active=new Map();
 const get=(u,id)=>{const r=d.get(id);if(!r||r.owner!==u.id)throw fail(404,'ไม่พบการทดลอง');return r;};
 const save=r=>d.put({...r,updated:Date.now()});
 function create(u,b){
  d.validate(u,b);if(!/^[a-zA-Z0-9_-]{16,80}$/.test(b.request_id||''))throw fail(400,'request_id ไม่ถูกต้อง');
  const old=d.list(u.id).find(r=>r.request_id===b.request_id);if(old)return old;
  if(d.list(u.id).some(r=>r.state==='running'))throw fail(409,'มีขั้นตอนกำลังทำงานอยู่ รอให้เสร็จก่อน');
  return save({id:d.id(),owner:u.id,request_id:b.request_id,channel:b.channel,seconds:Number(b.seconds||15),art:b.art||'kit',state:'idle',created:Date.now(),steps:STEPS.map(key=>({key,state:'pending',attempts:0}))});
 }
 async function read(u,id){let r=get(u,id);const i=r.steps.findIndex(s=>s.state==='running');
  if(i>=0&&!active.has(id)){const s=r.steps[i];if(s.key==='render'&&r.job){const j=await d.job(u,r.job);r.render_status=j;if(j.state==='done'){r.steps[i]={...s,state:'done',result:j,finished:Date.now()};r.state='idle';}else if(j.state==='error'){r.steps[i]={...s,state:'failed',error:j.error||'Render failed'};r.state='failed';}return save(r);}
   r.steps[i]={...s,state:'failed',error:'เซิร์ฟเวอร์รีสตาร์ตระหว่างทำขั้นนี้ ตรวจผลเดิมก่อนกดลองใหม่'};r.state='failed';r=save(r);
  }return r;
 }
 async function start(u,id,b={}){
  let r=await read(u,id);const i=r.steps.findIndex(s=>s.state!=='done');
  if(i<0)return r;
  if(b.step!==r.steps[i].key)throw fail(409,'ขั้นตอนเปลี่ยนแล้ว กรุณารีเฟรช');
  if(r.steps[i].state==='running'||active.has(id))return r;
  if(['plan','script','art'].includes(b.step)&&r.steps[i].attempts>=2)throw fail(409,'ครบ 2 ครั้งแล้ว หยุดเพื่อคุมค่าใช้จ่าย เปิด Studio เพื่อตรวจงาน');
  if(['plan','script','art'].includes(b.step)&&!(b.step==='art'&&r.art==='kit')&&b.confirm_cost!==true)throw fail(400,'ยืนยันการใช้ AI และโควตาก่อน');
  if(b.step==='render'&&b.confirm_render!==true)throw fail(400,'ตรวจแผนและเครดิตแล้วกดยืนยัน Render');
  r.steps[i]={...r.steps[i],state:'running',attempts:r.steps[i].attempts+1,started:Date.now(),error:null};r.state='running';r=save(r);
  const task=Promise.resolve().then(async()=>{const before=new Set(d.usage(r).map(x=>x.id));try{
    const result=await d.run[b.step](u,r,b);r=get(u,id);
    const usage=d.usage(r).filter(x=>!before.has(x.id));r.steps[i]={...r.steps[i],result,usage:[...(r.steps[i].usage||[]),...usage],state:result?.waiting?'running':'done',finished:result?.waiting?null:Date.now()};r.state=result?.waiting?'running':'idle';save(r);
   }catch(e){r=get(u,id);r.steps[i]={...r.steps[i],state:'failed',error:String(e.message).slice(0,600),usage:[...(r.steps[i].usage||[]),...d.usage(r).filter(x=>!before.has(x.id))],finished:Date.now()};r.state='failed';save(r);
   }finally{active.delete(id);}});
  active.set(id,task);return get(u,id);
 }
 return {create,read,start,get,save,settle:async id=>{await active.get(id);}};
}
