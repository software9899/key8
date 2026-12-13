import test from 'node:test';
import assert from 'node:assert/strict';
import {createLink,channelPosts,renderChannelCards} from '../web/channel-cards.js';
test('channel cards choose latest by publication time and sort only own pending posts',()=>{
 const posts=[{channel:'a',id:'old',state:'published',created:50,published_at:60},{channel:'a',id:'new',state:'published',created:1,published_at:100},{channel:'a',id:'q2',state:'held',scheduled_at:20},{channel:'a',id:'q1',state:'queued',scheduled_at:10},{channel:'b',id:'other',state:'queued',scheduled_at:1},{channel:'a',state:'cancelled'}];
 const result=channelPosts(posts,'a');assert.equal(result.latest.id,'new');assert.deepEqual(result.queue.map(p=>p.id),['q1','q2']);
});
test('create more selects music and visual formats and escapes untrusted post content',()=>{
 assert.match(createLink({id:'a',content_type:'music_instrumental'}),/^\/music\?/);
 assert.match(createLink({id:'a',visual_style:'chat'}),/visual=chat$/);
 const html=renderChannelCards({channels:[{id:'a',name:'<script>'}],assets:[],posts:[{channel:'a',title:'<img>',state:'published',url:'javascript:alert(1)',created:1}]});
 assert.ok(html.includes('&lt;script&gt;'));assert.ok(!html.includes('javascript:'));assert.ok(html.includes('ไม่มีไฟล์พรีวิวในระบบ'));
});

import {matchesType,dayPosts} from '../web/create-model.js';
test('type workspaces separate music illustrations from ordinary illustration channels',()=>{
 assert.equal(matchesType({content_type:'music_instrumental',visual_style:'illustration'},'illustration'),false);
 assert.equal(matchesType({category:'music'},'music'),true);
 assert.equal(matchesType({category:'kids'},'kids'),true);
 assert.equal(matchesType({visual_style:'chat'},'stickman'),false);
});
test('calendar uses publication time, excludes cancellations and handles month boundaries',()=>{
 const date=(m,d,h=12)=>new Date(2026,m-1,d,h).getTime();
 const posts=[{id:'published',state:'published',scheduled_at:date(10,31),published_at:date(11,1,14)},{id:'queued',state:'queued',scheduled_at:date(11,1,10)},{id:'cancelled',state:'cancelled',scheduled_at:date(11,1)},{id:'next',state:'queued',scheduled_at:date(12,1)}];
 assert.deepEqual(dayPosts(posts,2026,11,1).map(p=>p.id),['queued','published']);assert.equal(dayPosts(posts,2026,10,31).length,0);assert.deepEqual(dayPosts(posts,2026,12,1).map(p=>p.id),['next']);
});

test('latest and queue tabs show separate post groups',()=>{
 const data={channels:[{id:'a',name:'ช่อง'}],assets:[],posts:[{channel:'a',state:'published',title:'PUBLISHED ONLY',created:1},{channel:'a',state:'queued',title:'QUEUED ONLY',scheduled_at:2}]};
 const latest=renderChannelCards(data,[],null,{section:'latest'}),queue=renderChannelCards(data,[],null,{section:'queue'});
 assert.ok(latest.includes('PUBLISHED ONLY'));assert.ok(!latest.includes('QUEUED ONLY'));assert.ok(queue.includes('QUEUED ONLY'));assert.ok(!queue.includes('PUBLISHED ONLY'));
});
