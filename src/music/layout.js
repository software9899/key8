export function musicLayout(plan,script,total,captions=true){
 if(!Number.isFinite(total)||total<=1||total>600)throw Error('เพลงต้องยาว 1–600 วินาที');
 const weight=plan.scenes.reduce((n,s)=>n+s.weight,0);let cursor=0;
 const shots=plan.scenes.map((s,i)=>{const start=cursor,end=i===plan.scenes.length-1?total:start+total*s.weight/weight;cursor=end;return {...script.shots[i],id:s.id,start,end,lines:[s.caption],chip:s.section};});
 const timeline=shots.flatMap((s,i)=>captions&&plan.scenes[i].caption?[{si:i,li:0,start:s.start,end:s.end,text:plan.scenes[i].caption}]:[]);
 return {script:{title:plan.title,shots},timeline,total,visual_style:'illustration',captions,scene_timing:true};
}
