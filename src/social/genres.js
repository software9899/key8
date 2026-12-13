// Sidebar categories under "สร้างคลิป": the researched categories (built in, renamable, hideable when empty)
// plus categories the member adds. Each holds channels; each channel has one style (a skill).
import fs from 'node:fs';
import path from 'node:path';
import {config} from '../config.js';
import * as db from '../store.js';
import {createChannels} from './index.js';
import * as groups from './groups.js';
import {categoryIds,categoryById,validStyle,taxonomy} from '../categories.js';
fs.mkdirSync(path.join(config.dataDir,'clip_genres'),{recursive:true});
const fail=(message,status=400)=>Object.assign(Error(message),{status});
const isBuiltin=id=>categoryIds().includes(id)||id==='uncategorized';
export const list=user=>db.list('clip_genres',g=>g.owner===user.id&&!g.builtin&&!g.hidden);
export function create(user,b){const name=String(b.name||'').trim();if(!name||name.length>80)throw fail('ระบุชื่อหมวดไม่เกิน 80 ตัวอักษร');if(list(user).some(g=>g.name===name)||taxonomy().categories.some(c=>c.name===name))throw fail('มีหมวดชื่อนี้แล้ว');if(list(user).length>=40)throw fail('เพิ่มได้สูงสุด 40 หมวด');return db.put('clip_genres',{id:db.id('genre'),owner:user.id,name,type:'custom',created:Date.now()});}

/** Create a channel (one account per platform) inside a category, with its style and, optionally, the concept it came from. */
export function addChannel(user,b){
 let genre=null,category=null;
 if(b.genre){genre=db.get('clip_genres',String(b.genre));if(genre?.owner!==user.id||genre.builtin)throw fail('ไม่พบหมวด',404);}
 else{category=String(b.category||b.type||'');if(!categoryById(category))throw fail('เลือกหมวดของช่อง');}
 const concept=category&&b.concept?categoryById(category).channels.find(c=>c.id===b.concept):null;
 const style=b.style||concept?.style||'stickman';if(!validStyle(style))throw fail('ไม่พบสไตล์นี้');
 const wanted=String(b.name||'').trim();if(wanted&&db.list('social_channels',c=>c.owner===user.id&&(c.name===wanted||db.get('social_groups',c.group_id)?.name===wanted)).length)throw fail('มีช่องชื่อ "'+wanted+'" แล้ว เปลี่ยนชื่อหรือใช้ช่องเดิม',409);
 const channels=createChannels(user,{...b,niche:b.niche||concept?.concept||''});
 return channels.map(c=>{const stored=db.get('social_channels',c.id);const music=style==='legacy:music';
  const updated=db.put('social_channels',{...stored,category:category||undefined,genre_id:genre?.id,concept:concept?.id,skill_style:style,audience:stored.audience||concept?.audience,keywords:stored.keywords||concept?.topics,
   visual_style:style.startsWith('legacy:')&&!music?style.slice(7):'illustration',content_type:music?'music_instrumental':'narration'});
  const {credentials,...view}=updated;return {...view,connected:!!credentials};});
}
export function preferences(user){return db.list('clip_genres',g=>g.owner===user.id&&g.builtin);}
function editable(user,id){
 const builtin=isBuiltin(id),record=builtin?db.get('clip_genres',`builtin_${user.id}_${id}`)||{id:`builtin_${user.id}_${id}`,owner:user.id,builtin:true,type:id,name:categoryById(id)?.name||'ยังไม่จัดหมวด'}:db.get('clip_genres',id);
 if(!record||record.owner!==user.id)throw fail('ไม่พบหมวด',404);
 return record;
}
export function rename(user,id,b){const record=editable(user,id),name=String(b.name||'').trim();if(!name||name.length>80)throw fail('ระบุชื่อหมวดไม่เกิน 80 ตัวอักษร');if(db.list('clip_genres',g=>g.owner===user.id&&!g.hidden&&g.id!==record.id&&g.name===name).length)throw fail('มีหมวดชื่อนี้แล้ว');return db.put('clip_genres',{...record,name,hidden:false});}
export function remove(user,id){const record=editable(user,id),inside=groups.channelsOf(user,record.builtin?record.type:record.id),clips=groups.clipCount(user,inside.map(c=>c.id));
 if(clips)throw fail(`หมวดนี้มีคลิปอยู่ ${clips} คลิป จึงยังลบไม่ได้`,409);
 for(const key of new Set(inside.map(groups.groupKey)))groups.removeGroup(user,key);
 if(record.builtin)db.put('clip_genres',{...record,hidden:true});else db.del('clip_genres',record.id);
 return {deleted:true};}
export function restore(user,id){const record=editable(user,id);if(!record.builtin)throw fail('หมวดนี้ไม่ได้ถูกซ่อน');return db.put('clip_genres',{...record,hidden:false});}
export const counts=user=>groups.counts(user,list(user).map(g=>g.id));

/** Create every suggested channel of a category that the member does not have yet (one per concept, all three platforms). */
export function addAllConcepts(user,categoryId){
 const cat=categoryById(categoryId);if(!cat)throw fail('ไม่พบหมวด',404);
 const mine=db.list('social_channels',c=>c.owner===user.id);
 const haveConcept=new Set(mine.filter(c=>c.category===categoryId).map(c=>c.concept).filter(Boolean));
 const names=new Set(mine.flatMap(c=>[c.name,db.get('social_groups',c.group_id)?.name]).filter(Boolean));
 const made=[];
 for(const concept of cat.channels){if(haveConcept.has(concept.id)||names.has(concept.name))continue;
  addChannel(user,{name:concept.name,category:categoryId,concept:concept.id,style:concept.style,platform:'all'});made.push(concept.name);names.add(concept.name);}
 return {created:made.length,names:made};
}

// Sidebar visibility is a per-account display preference, independent of deletion.
export function sidebarHidden(user){return db.list('clip_genres',g=>g.owner===user.id&&g.sidebar_hidden).map(g=>g.builtin?g.type:g.id);}
export function setSidebarHidden(user,body){
 const ids=[...categoryIds(),...list(user).map(g=>g.id)];
 if(!Array.isArray(body.hidden)||body.hidden.length>ids.length||body.hidden.some(id=>typeof id!=='string'||!ids.includes(id)))throw fail('หมวดหมู่ไม่ถูกต้อง');
 const hidden=new Set(body.hidden);
 for(const id of ids){const rec=editable(user,id);if(!!rec.sidebar_hidden!==hidden.has(id))db.put('clip_genres',{...rec,sidebar_hidden:hidden.has(id)});}
 return {sidebar_hidden:sidebarHidden(user)};
}
