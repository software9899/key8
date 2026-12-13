import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {channelPicker,pickChannel} from '../web/channel-picker.js';
import {exampleChannels,exampleCards,exampleSlots} from '../web/workspace-mocks.js';
import {dayPosts} from '../web/create-model.js';
test('channel picker shows platform logos, escaped names and one selected channel',()=>{
 const channels=exampleChannels('kids');channels[0].name='<unsafe>';
 assert.equal(pickChannel(channels,'missing'),channels[0].id);assert.equal(pickChannel(channels,channels[2].id),channels[2].id);
 const html=channelPicker(channels,channels[1].id);assert.equal((html.match(/aria-pressed="true"/g)||[]).length,1);for(const platform of ['YouTube','TikTok','Facebook'])assert.ok(html.includes(platform));assert.equal((html.match(/<svg /g)||[]).length,15);assert.ok(html.includes('&lt;unsafe&gt;'));
});
test('empty-state examples use local covers and cannot become real project or queue actions',()=>{
 const html=exampleCards('kids','queue');assert.equal((html.match(/data-example=/g)||[]).length,3);assert.ok(!html.includes('data-open-project'));assert.ok(html.includes('ยังไม่มีข้อมูลจริง'));assert.equal(exampleSlots(1).length,3);assert.equal(exampleSlots(6).length,5);assert.equal(exampleSlots(0).length,5);
 for(const type of ['kids','music','chat','illustration','stickman'])for(let n=1;n<=3;n++)assert.ok(fs.existsSync(new URL(`../web/img/covers/${type}-${n}.svg`,import.meta.url)));
});
test('calendar groups actual publications by channel timezone across midnight',()=>{
 const p={state:'published',published_at:Date.parse('2026-11-13T18:00:00Z')};assert.equal(dayPosts([p],2026,11,14,'Asia/Bangkok').length,1);assert.equal(dayPosts([p],2026,11,13,'Asia/Bangkok').length,0);
});

import {groupAccounts,legacyVideos} from '../web/create-model.js';
import {groupPicker} from '../web/channel-picker.js';
import {postingSequence,stockCount,postingStrip} from '../web/posting-strip.js';
test('five brands contain three differently named accounts as nested items',()=>{
 const accounts=exampleChannels('kids'),groups=groupAccounts(accounts);assert.equal(groups.length,5);assert.ok(groups.every(g=>g.accounts.length===3&&new Set(g.accounts.map(c=>c.name)).size===3));
 const html=groupPicker(groups,groups[0].id,accounts[1].id);assert.equal((html.match(/<article /g)||[]).length,5);assert.equal((html.match(/<li>/g)||[]).length,15);assert.equal((html.match(/data-channel=/g)||[]).length,15);
});
test('legacy clips without channel metadata remain visible as stickman, including finance',()=>{
 const videos=[{job_id:'old',title:'การเงินวันละนิด'},{job_id:'kids',visual_style:'kids'},{job_id:'assigned',channel:'c',visual_style:'stickman'}];assert.deepEqual(legacyVideos(videos,'stickman').map(v=>v.job_id),['old']);assert.deepEqual(legacyVideos(videos,'kids').map(v=>v.job_id),['kids']);
});
test('five positions center the newest post, followed by two queued clips; stock excludes used files',()=>{
 const posts=[{id:'p1',state:'published',published_at:10,source_job:'used'},{id:'p2',state:'published',published_at:20},{id:'p3',state:'published',published_at:30},{id:'q2',state:'queued',scheduled_at:50},{id:'q1',state:'held',scheduled_at:40}];assert.deepEqual(postingSequence(posts).map(p=>p.id),['p1','p2','p3','q1','q2']);
 const videos=[{job_id:'used',channel:'c',state:'done'},{job_id:'ready',channel:'c',state:'done'},{job_id:'expired',channel:'c',state:'done',purged:true},{job_id:'other',channel:'x',state:'done'}];assert.equal(stockCount(videos,posts,new Set(['c'])),1);assert.ok(!postingStrip(posts,videos,{type:'stickman',stock:1}).includes('stock-total'));
});

import {exampleClip} from '../web/workspace-mocks.js';
test('every brand has its own stable five-clip example set and cover assets',()=>{
 for(const type of ['kids','music','english','chat','illustration']){
  const brands=groupAccounts(exampleChannels(type));const cards=brands.flatMap((g,index)=>Array.from({length:5},(_,n)=>exampleClip(type,n,{...g,index})));
  assert.equal(new Set(cards.map(c=>c.title)).size,25);assert.equal(new Set(cards.map(c=>c.poster)).size,25);
  for(const c of cards)assert.ok(fs.existsSync(new URL('../web'+c.poster,import.meta.url)));
  assert.deepEqual(exampleClip(type,2,{...brands[1],index:1}),exampleClip(type,2,{...brands[1],index:1}));
 }
});
