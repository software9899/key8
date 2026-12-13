import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'kang-news-test-'));
process.env.CLAUDE_CLI = 'off';
delete process.env.NEWSDATA_API_KEY;
const db = await import('../src/store.js'), store = await import('../src/automation/store.js');
const automation = await import('../src/automation/engine.js'), social = await import('../src/social/index.js');
const sources = await import('../src/news/sources.js'), peak = await import('../src/news/peak.js'), news = await import('../src/news/engine.js');
const { nextSlot } = await import('../src/social/matching.js');

const user = { id: 'owner', admin: true }; db.put('users', user);
const mk = (name, category, extra = {}) => { const c = social.createChannels(user, { name, platform: 'youtube' })[0]; db.put('social_channels', { ...db.get('social_channels', c.id), category, ...extra }); return db.get('social_channels', c.id); };
const tech = mk('ข่าวไอทีย่อยง่าย', 'technology', { keywords: ['ปัญญาประดิษฐ์', 'สมาร์ทโฟน'] });
const money = mk('เงินทองต้องรู้', 'finance', { keywords: ['ดอกเบี้ย', 'หุ้น'] });
const kids = mk('นิทานก่อนนอน', 'kids');
const now = Date.parse('2026-11-29T00:00:00Z');
const rss = (items) => `<?xml version="1.0"?><rss><channel>${items.map((i) => `<item><title>${i.t} - ${i.s}</title><link>https://news.google.com/rss/articles/${encodeURIComponent(i.t)}</link><pubDate>${new Date(i.d).toUTCString()}</pubDate><description>&lt;a href="x"&gt;${i.t}&lt;/a&gt;&amp;nbsp;&lt;font&gt;${i.s}&lt;/font&gt; ${i.sum || ''}</description><source url="https://x">${i.s}</source></item>`).join('')}</channel></rss>`;
const feed = rss([
 { t: 'ธนาคารแห่งประเทศไทยคงดอกเบี้ยนโยบาย 2.25%', s: 'ข่าวเศรษฐกิจ', d: now - 3600e3, sum: 'กนง.มีมติคงดอกเบี้ย หุ้นไทยปรับขึ้น' },
 { t: 'เปิดตัวสมาร์ทโฟนพลังปัญญาประดิษฐ์รุ่นใหม่', s: 'ไอทีนิวส์', d: now - 2 * 3600e3 },
 { t: 'ข่าวเก่ามากเรื่องหุ้น', s: 'เก่า', d: now - 5 * 864e5 },
 { t: 'ดาราแต่งงาน', s: 'บันเทิง', d: now - 3600e3 },
]);
const fetcher = async () => ({ ok: true, status: 200, text: async () => feed });

test('parses Google News RSS: strips " - Source", decodes the HTML description', () => {
 const items = sources.parseFeed(feed, { section: 'BUSINESS' });
 assert.equal(items.length, 4);
 assert.equal(items[0].title, 'ธนาคารแห่งประเทศไทยคงดอกเบี้ยนโยบาย 2.25%');
 assert.equal(items[0].source, 'ข่าวเศรษฐกิจ');
 assert.ok(!items[0].summary.includes('<'));
 assert.equal(items[0].published, now - 3600e3);
});

test('owner feeds must be public https', () => {
 assert.ok(sources.safeFeedUrl('https://www.thaipbs.or.th/rss/news.xml'));
 for (const u of ['http://example.com/rss', 'https://localhost/rss', 'https://127.0.0.1/rss', 'https://10.0.0.1/x', 'file:///etc/passwd', 'https://[::1]/x']) assert.equal(sources.safeFeedUrl(u), null, u);
});

test('peak profiles differ per audience and are valid posting profiles', () => {
 const t = peak.newsPosting(tech), m = peak.newsPosting(money), d = peak.newsPosting({ category: 'unknown' });
 assert.deepEqual(t.slots, peak.PEAK.technology.slots);
 assert.notDeepEqual(t.slots, m.slots);
 assert.equal(d.timezone, 'Asia/Bangkok');
 assert.ok(nextSlot(t, [], now));
});

test('settings: kids/music channels refused, consent needed to enable', () => {
 assert.throws(() => news.update(user, { channels: [kids.id] }), /รับคลิปข่าวไม่ได้/);
 assert.throws(() => news.update(user, { channels: ['sc_fake'] }), /รับคลิปข่าวไม่ได้/);
 assert.throws(() => news.update(user, { enabled: true, channels: [tech.id] }), /ยืนยัน/);
 assert.throws(() => news.update(user, { feeds: ['http://insecure.example/rss'] }), /https/);
 const v = news.update(user, { channels: [tech.id, money.id], sections: ['BUSINESS'], clips_per_news: 10, window_hours: 48 });
 assert.deepEqual(v.settings.channels, [tech.id, money.id]);
 assert.ok(!v.channels.some((c) => c.id === kids.id));
 assert.throws(() => news.update({ id: 'stranger' }, {}), /เจ้าของ/);
});

test('ranking drops old, blocked and unmatched news; matches one story to several channels', () => {
 const items = sources.parseFeed(feed, { section: '' });
 const s = { ...news.settings(user), blocked: [] };
 // a section match alone (Google BUSINESS → finance channel) still counts, but ranks below keyword evidence
 const bySection = news.rank(sources.parseFeed(feed, { section: 'BUSINESS' }), [tech, money], s, [], now);
 const pos = (t) => bySection.findIndex((i) => i.title.includes(t));
 assert.ok(pos('ดารา') > pos('ดอกเบี้ย') && pos('ดารา') > pos('สมาร์ทโฟน'));
 const r = news.rank(items, [tech, money], s, [], now);
 assert.ok(!r.some((i) => i.title.includes('เก่ามาก')));
 assert.ok(!r.some((i) => i.title.includes('ดารา')));
 assert.equal(r.length, 2);
 assert.ok(r.find((i) => i.title.includes('ดอกเบี้ย')).matches.includes(money.id));
 assert.ok(r.find((i) => i.title.includes('สมาร์ทโฟน')).matches.includes(tech.id));
 const blocked = news.rank(items, [tech, money], { ...s, blocked: ['ดอกเบี้ย'] }, [], now);
 assert.ok(!blocked.some((i) => i.title.includes('ดอกเบี้ย')));
 const seen = news.rank(items, [tech, money], s, ['ธนาคารแห่งประเทศไทยคงดอกเบี้ยนโยบาย 2.25%'], now);
 assert.ok(!seen.some((i) => i.title.includes('ดอกเบี้ย')));
});

test('dry run shows candidates without Claude; real run needs Claude', async () => {
 const log = await news.run(user, { dry: true, fetcher, now });
 assert.equal(log.fetched, 4);
 assert.ok(log.candidates.length >= 1);
 assert.equal(store.list('runs', user.id).length, 0);
 assert.equal(store.list('news_items', user.id).length, 0);
 await assert.rejects(news.run(user, { fetcher, now }), /AI/);
});

test('prepare queues news clips at audience peak times, inside the window, with the story attached', async () => {
 automation.update(user, money.id, { daily_budget: 1000, owner_daily_budget: 5000, reserve_per_clip: 1 });
 const posting = peak.newsPosting(money), windowEnd = Date.now() + 48 * 3600e3;
 const item = { id: 'news_x', title: 'คงดอกเบี้ย', summary: 'กนง.คงดอกเบี้ย', source: 'ข่าวเศรษฐกิจ', link: 'https://example.com/a', published: Date.now() };
 const topics = ['กนง.คงดอกเบี้ย แปลว่าอะไรกับเงินกู้บ้าน', 'คงดอกเบี้ยแล้ว เงินฝากควรทำยังไง', 'หุ้นไทยขยับเพราะดอกเบี้ยจริงไหม', 'ดอกเบี้ยนโยบายคืออะไร ใน 45 วินาที',
  'บัตรเครดิตกับดอกเบี้ยนโยบาย', 'เงินเฟ้อกับการคงดอกเบี้ย', 'SME ได้อะไรจากมตินี้', 'ทองคำกับดอกเบี้ยคงที่', 'กองทุนตราสารหนี้หลังมติ', 'สรุป 3 ข้อจากมติ กนง.', 'คนเพิ่งเริ่มทำงานต้องรู้อะไร', 'ผ่อนรถช่วงดอกเบี้ยคงที่'];
 const runs = await automation.prepare(user, money.id, { count: topics.length, topics, angles: { [topics[0]]: 'ผลต่อคนผ่อนบ้าน' }, news: item, posting, window_end: windowEnd });
 assert.ok(runs.length >= 1 && runs.length < topics.length, 'clips beyond the 48h window are dropped, got ' + runs.length);
 const tz = posting.timezone, hhmm = (t) => new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(t));
 for (const r of runs) { assert.ok(r.publish_at <= windowEnd); assert.ok(posting.slots.includes(hhmm(r.publish_at)), hhmm(r.publish_at)); assert.equal(r.news.source, 'ข่าวเศรษฐกิจ'); assert.equal(r.window_end, windowEnd); }
 assert.equal(runs[0].news.angle, 'ผลต่อคนผ่อนบ้าน');
 assert.equal(new Set(runs.map((r) => r.publish_at)).size, runs.length);
 const normal = await automation.prepare(user, money.id, { topics: ['ออมเงินเดือนละพันได้เท่าไร'] });
 assert.equal(normal[0].news, undefined);
});

test('daily tick runs once per Bangkok day after run_at and logs a failure instead of throwing', async () => {
 store.put('news_settings', { ...news.settings(user), enabled: true, run_at: '06:00', channels: [money.id], sections: [] });
 const before = Date.parse('2026-11-30T22:00:00Z'); // 05:00 Bangkok on 1 Dec
 await news.tick(before); assert.equal(news.settings(user).last_day, undefined);
 const after = Date.parse('2026-11-30T23:30:00Z'); // 06:30 Bangkok
 await news.tick(after); assert.equal(news.settings(user).last_day, '2026-12-01');
 const n = store.list('news_runs', user.id).length;
 await news.tick(after + 60e3); assert.equal(store.list('news_runs', user.id).length, n, 'second tick the same day does nothing');
 assert.ok(store.list('news_runs', user.id).some((r) => r.error), 'no Claude → logged error');
});
