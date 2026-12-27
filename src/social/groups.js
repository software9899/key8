import fs from 'node:fs';
import path from 'node:path';
import {config} from '../config.js';
// Channel groups ("ช่อง") and clip-type counts shared by the sidebar, the create page and right-click rename/delete.
import * as db from '../store.js';
import {groupAccounts} from '../../web/create-model.js';
import {categoryIds,categoryOf,validStyle} from '../categories.js';

export const builtinEntries=()=>[...categoryIds(),'uncategorized'];
export const groupKey=c=>c.group_id||(c.template_id?'template_'+c.template_id:c.id);
const fail=(status,message)=>Object.assign(Error(message),{status});
const ownChannels=user=>db.list('social_channels',c=>c.owner===user.id);

/** Clips that live in these channels: rendered videos, drafts, posts and imported assets. */
function clipRecords(user){const own=r=>r.owner===user.id&&r.channel;return [...db.list('jobs',j=>own(j)&&!j.deleted),...db.list('projects',p=>own(p)&&!p.deleted&&!p.superseded_by),...db.list('social_posts',p=>own(p)&&p.state!=='cancelled'),...db.list('social_assets',own)];}
export function clipCount(user,channelIds,records=clipRecords(user)){const ids=new Set(channelIds);return ids.size?records.filter(r=>ids.has(r.channel)).length:0;}

/** Channels inside a sidebar entry: a built-in type (stickman, kids, ...) or a custom genre id. */
export function channelsOf(user,entry,channels=ownChannels(user)){
 return builtinEntries().includes(entry)?channels.filter(c=>!c.genre_id&&categoryOf(c)===entry):channels.filter(c=>c.genre_id===entry);
}

/** { entry: { channels: number of channel groups, clips } } for every built-in type and custom genre. */
export function counts(user,genreIds=[]){
 const channels=ownChannels(user),groups=db.list('social_groups',g=>g.owner===user.id),records=clipRecords(user),out={};
 const videos=new Map();
 const ready=db.list('jobs',j=>j.owner===user.id&&j.state==='done'&&!j.deleted&&!j.purged&&fs.existsSync(path.join(config.dataDir,'files','j',j.id,'video.mp4')));
 for(const j of ready){const c=channels.find(c=>c.id===j.channel);if(!c)continue;const entry=c.genre_id||categoryOf(c);if(!videos.has(entry))videos.set(entry,new Set());videos.get(entry).add(j.project||j.id);}
 for(const entry of [...builtinEntries(),...genreIds]){const inside=channelsOf(user,entry,channels);out[entry]={channels:groupAccounts(inside,groups).length,clips:clipCount(user,inside.map(c=>c.id),records),videos:videos.get(entry)?.size||0};}
 return out;
}

function groupChannels(user,key){const list=ownChannels(user).filter(c=>groupKey(c)===key);if(!list.length)throw fail(404,'ไม่พบช่อง');return list;}

export const groupClips=(user,key)=>({clips:clipCount(user,groupChannels(user,key).map(c=>c.id))});

/** Attach an existing local video asset to a channel group as a library draft. */
export function attachAsset(user,key,assetId){
 const channels=groupChannels(user,key),asset=db.get('social_assets',assetId);
 if(!asset||asset.owner!==user.id)throw fail(404,'ไม่พบไฟล์ในคลัง');
 if(asset.channel&&!channels.some(c=>c.id===asset.channel))throw fail(409,'ไฟล์นี้ผูกกับช่องอื่นอยู่แล้ว');
 if(asset.channel===channels[0].id)return {attached:true};
 db.put('social_assets',{...asset,channel:channels[0].id});return {attached:true};
}
export function detachAsset(user,key,assetId){
 const channels=groupChannels(user,key),asset=db.get('social_assets',assetId);
 if(!asset||asset.owner!==user.id||!channels.some(c=>c.id===asset.channel))throw fail(404,'ไม่พบไฟล์ในช่องนี้');
 const {channel,...unbound}=asset;db.put('social_assets',unbound);return {detached:true};
}

export function renameGroup(user,key,body){
 const name=String(body?.name||'').trim();if(!name||name.length>100)throw fail(400,'ระบุชื่อช่องไม่เกิน 100 ตัวอักษร');
 const channels=groupChannels(user,key),group=db.get('social_groups',key);
 const old=group?.owner===user.id?group.name:channels[0].group_name||channels[0].name;
 if(group?.owner===user.id)db.put('social_groups',{...group,name});
 // Accounts that carried the old group name follow the rename; accounts named separately keep their own name.
 for(const c of channels)db.put('social_channels',{...c,...(c.name===old?{name}:{}),...(group?.owner===user.id?{}:{group_name:name})});
 return {renamed:true,name};
}

export function removeGroup(user,key){
 const channels=groupChannels(user,key),clips=clipCount(user,channels.map(c=>c.id));
 if(clips)throw fail(409,`ช่องนี้มีคลิปอยู่ ${clips} คลิป จึงยังลบไม่ได้`);
 for(const c of channels)db.del('social_channels',c.id);
 const group=db.get('social_groups',key);if(group?.owner===user.id&&!db.list('social_channels',c=>c.group_id===key).length)db.del('social_groups',key);
 return {deleted:true,channels:channels.length};
}

/** Change the style (skill) every account in a channel uses for new clips. */
export function setStyle(user,key,body){const style=String(body?.style||'');if(!validStyle(style))throw fail(400,'ไม่พบสไตล์นี้');const channels=groupChannels(user,key);for(const c of channels)db.put('social_channels',{...c,skill_style:style});return {style};}
/** Move a channel to another category (built in) or a member's own category. */
export function moveGroup(user,key,body){const to=String(body?.to||'');const channels=groupChannels(user,key);const custom=db.get('clip_genres',to);
 if(custom&&custom.owner===user.id&&!custom.builtin){for(const c of channels)db.put('social_channels',{...c,genre_id:custom.id});return {moved:true};}
 if(!categoryIds().includes(to))throw fail(400,'ไม่พบหมวดปลายทาง');for(const c of channels)db.put('social_channels',{...c,category:to,genre_id:undefined});return {moved:true};}
