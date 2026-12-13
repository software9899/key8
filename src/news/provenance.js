import * as db from '../store.js';
import * as store from '../automation/store.js';
export function newsRun(owner,ref={}){
 const job=ref.job||ref.source_job,asset=ref.asset||ref.source_asset;
 const j=job&&db.get('jobs',job),a=asset&&db.get('social_assets',asset);
 const id=ref.automation_run||ref.auto_run||(j?.owner===owner?j.automation_run:null)||(a?.owner===owner?a.auto_run:null);
 let r=id&&store.get('runs',id);
 const project=ref.project||(j?.owner===owner?j.project:null);
 if(!r&&project)r=store.list('runs',owner).find(r=>r.project===project&&r.news);
 return r?.owner===owner&&r.news?r:null;
}
export function newsOrigin(owner,ref){const r=newsRun(owner,ref);return r?{kind:'news_inspired',label:'หัวข้อจากข่าว',source:r.news.source,url:r.news.link,headline:r.news.title,mode:r.news.mode||'legacy_news_retelling',publication_paused:store.get('news_settings',owner)?.publication_paused!==false}:null;}
export function assertNewsPublish(owner,ref){if(newsOrigin(owner,ref)?.publication_paused)throw Object.assign(Error('พักโพสต์หัวข้อจากข่าว: ต้องปรับเป็นคำถามและเนื้อหาใหม่ รอเจ้าของอนุมัติ'),{status:409});}
