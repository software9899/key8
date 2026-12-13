// Free news sources for the daily news → clips workflow. No paid API is needed:
//   google  Google News RSS (Thai edition, by section) — free, no key
//   rss     any RSS/Atom feed the owner adds (e.g. Thai PBS, Prachatai, BBC Thai)
//   newsdata NewsData.io free tier, only when NEWSDATA_API_KEY is set on the server
// Everything returned here is untrusted text from the internet: callers treat it as data, never as instructions.
export const GOOGLE_SECTIONS = [
 { id: 'NATION', name: 'ในประเทศ' }, { id: 'WORLD', name: 'ต่างประเทศ' }, { id: 'BUSINESS', name: 'ธุรกิจ / เศรษฐกิจ' },
 { id: 'TECHNOLOGY', name: 'เทคโนโลยี' }, { id: 'ENTERTAINMENT', name: 'บันเทิง' }, { id: 'SPORTS', name: 'กีฬา' },
 { id: 'SCIENCE', name: 'วิทยาศาสตร์' }, { id: 'HEALTH', name: 'สุขภาพ' },
];
const MAX_BYTES = 2 * 1024 * 1024;
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
export function decode(s) {
 return String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m);
}
// Google wraps HTML inside the escaped description; decode twice, then drop tags.
export const plain = (s) => decode(decode(s)).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const tag = (xml, name) => { const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i')); return m ? m[1] : ''; };
const attr = (xml, name, a) => { const m = xml.match(new RegExp(`<${name}\\s[^>]*${a}="([^"]*)"`, 'i')); return m ? decode(m[1]) : ''; };

/** Parse RSS 2.0 or Atom into plain items. */
export function parseFeed(xml, { feed = '', section = '' } = {}) {
 const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || [];
 return blocks.slice(0, 60).map((b) => {
  let title = plain(tag(b, 'title')), source = plain(tag(b, 'source'));
  // Google News titles end with " - Source"
  if (source && title.endsWith(' - ' + source)) title = title.slice(0, -(source.length + 3)).trim();
  const link = plain(tag(b, 'link')) || attr(b, 'link', 'href');
  const date = Date.parse(plain(tag(b, 'pubDate')) || plain(tag(b, 'published')) || plain(tag(b, 'updated')));
  let summary = plain(tag(b, 'description') || tag(b, 'summary') || tag(b, 'content'));
  if (summary.startsWith(title)) summary = summary.slice(title.length).trim();
  return { title: title.slice(0, 300), summary: summary.slice(0, 1500), link: /^https?:\/\//i.test(link) ? link.slice(0, 1000) : '', source: (source || feed).slice(0, 120), section, published: Number.isFinite(date) ? date : null };
 }).filter((i) => i.title && i.link);
}

/** Owner-supplied feeds: public https only (no localhost / private ranges). */
export function safeFeedUrl(u) {
 let url; try { url = new URL(String(u)); } catch { return null; }
 if (url.protocol !== 'https:') return null;
 const h = url.hostname.toLowerCase();
 if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal') || /^(\d+\.){3}\d+$/.test(h) || h.includes(':')) return null;
 return url.toString();
}

const feedCache = new Map();
async function get(url, fetcher) {
 const cached=fetcher===fetch?feedCache.get(url):null;
 if(cached&&Date.now()-cached.at<10*60e3)return cached.text;
 const r = await fetcher(url, { headers: { 'User-Agent': 'kang-video-news/1.0', Accept: 'application/rss+xml, application/xml, application/json, text/xml' }, redirect: 'follow', signal: AbortSignal.timeout(15000) });
 if (!r.ok) throw Error(`HTTP ${r.status}`);
 const text = await r.text();
 if (text.length > MAX_BYTES) throw Error('feed too large');
 if(fetcher===fetch){if(feedCache.size>=100)feedCache.delete(feedCache.keys().next().value);feedCache.set(url,{at:Date.now(),text});}
 return text;
}

/** Fetch every configured source. Returns { items, errors } — one failing source never stops the others. */
export async function fetchAll(cfg, { fetcher = fetch } = {}) {
 const jobs = [];
 for (const s of cfg.sections || []) {
  if (!GOOGLE_SECTIONS.some((x) => x.id === s)) continue;
  jobs.push({ name: 'Google News ' + s, run: async () => parseFeed(await get(`https://news.google.com/rss/headlines/section/topic/${s}?hl=th&gl=TH&ceid=TH:th`, fetcher), { section: s }) });
 }
 for (const f of cfg.feeds || []) {
  const url = safeFeedUrl(f); if (!url) continue;
  jobs.push({ name: url, run: async () => parseFeed(await get(url, fetcher), { feed: new URL(url).hostname }) });
 }
 const key = process.env.NEWSDATA_API_KEY;
 if (key && cfg.newsdata !== false) jobs.push({ name: 'NewsData.io', run: async () => {
  const j = JSON.parse(await get(`https://newsdata.io/api/1/latest?apikey=${encodeURIComponent(key)}&country=th&language=th`, fetcher));
  return (j.results || []).slice(0, 50).map((a) => ({ title: plain(a.title).slice(0, 300), summary: plain(a.description).slice(0, 1500), link: /^https?:\/\//.test(a.link || '') ? a.link : '', source: plain(a.source_name || a.source_id).slice(0, 120), section: (a.category || [])[0] || '', published: Date.parse(a.pubDate + 'Z') || null })).filter((i) => i.title && i.link);
 } });
 const items = [], errors = [];
 await Promise.all(jobs.map(async (j) => { try { items.push(...await j.run()); } catch (e) { errors.push({ source: j.name, error: String(e.message).slice(0, 200) }); } }));
 return { items, errors };
}
