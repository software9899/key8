// Researched channel categories (web/channel-taxonomy.json): category → channel concepts → a style (a genhaha skill).
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';
import * as db from './store.js';
import { catalog as skillCatalog } from './skills.js';

let cache;
export function taxonomy() {
  const file = path.join(config.root, 'web', 'channel-taxonomy.json'), m = fs.statSync(file).mtimeMs;
  if (!cache || cache.m !== m) cache = { m, data: JSON.parse(fs.readFileSync(file, 'utf8')) };
  return cache.data;
}
export const categoryIds = () => taxonomy().categories.map((c) => c.id);
export const categoryById = (id) => taxonomy().categories.find((c) => c.id === id);

// Older channels used other category ids or only a visual style; map them so nothing disappears.
const LEGACY = { english: 'language', horror: 'mystery', instrumental: 'music', education: 'education' };
export function categoryOf(c) {
  if (c.category) { const id = LEGACY[c.category] || c.category; if (categoryById(id)) return id; }
  if (c.content_type?.startsWith('music_')) return 'music';
  if (c.visual_style === 'kids') return 'kids';
  return 'uncategorized';
}

export const validStyle = (s) => typeof s === 'string' && (taxonomy().legacy_styles.some((l) => l.id === s) || skillCatalog().skills.some((k) => k.id === s));
/** The style a channel's clips are made with: a skill id, or legacy:<visual_style> for channels from the older system. */
export function styleOf(c) {
  if (c.skill_style && validStyle(c.skill_style)) return c.skill_style;
  if (c.content_type?.startsWith('music_')) return 'legacy:music';
  return 'legacy:' + (['illustration', 'kids', 'chat'].includes(c.visual_style) ? c.visual_style : 'stickman');
}
export function styleName(id) {
  return taxonomy().legacy_styles.find((l) => l.id === id)?.name || skillCatalog().skills.find((s) => s.id === id)?.name || id;
}
/** Where the older workspace (posting queue, calendar) lives for this channel. */
export function legacyType(c) {
  if (c.category === 'english') return 'english';
  if (c.content_type?.startsWith('music_') || ['music', 'instrumental'].includes(c.category)) return 'music';
  return ['illustration', 'kids', 'chat'].includes(c.visual_style) ? c.visual_style : 'stickman';
}

/** One channel (a group of platform profiles): its clips, newest first, with where each has been posted. */
export function groupClips(user, key) {
  const keyOf = (c) => c.group_id || (c.template_id ? 'template_' + c.template_id : c.id);
  const mine = db.list('social_channels', (c) => c.owner === user?.id && keyOf(c) === key && !c.mock && !c.library).sort((a, b) => a.created - b.created);
  if (!mine.length) throw Object.assign(Error('ไม่พบช่องนี้'), { status: 404 });
  const ids = new Set(mine.map((c) => c.id));
  const jobs = db.list('jobs', (j) => j.owner === user.id && ids.has(j.channel) && j.state === 'done' && !j.deleted && !j.purged).sort((a, b) => b.created - a.created).slice(0, 100);
  const jobIds = new Set(jobs.map((j) => j.id));
  const posts = db.list('social_posts', (p) => p.owner === user.id && jobIds.has(p.source_job) && !['cancelled', 'failed'].includes(p.state));
  const first = mine[0];
  return {
    group: { key, name: db.get('social_groups', first.group_id)?.name || first.name, category: first.genre_id || first.category || 'uncategorized', channel: first.id,
      accounts: mine.map((c) => ({ id: c.id, platform: c.platform, name: c.name, connected: !!c.credentials })) },
    clips: jobs.map((j) => ({ id: j.id, title: j.title, created: j.created, duration: j.duration || null, poster_url: j.files?.poster ? `/f/${j.token}/${j.files.poster}` : null, page_url: `/v/${j.token}`,
      postable: fs.existsSync(path.join(config.dataDir, 'files', 'j', j.id, 'video.mp4')),
      posts: posts.filter((p) => p.source_job === j.id).map((p) => ({ platform: p.platform, state: p.state, url: p.url || null })) })),
  };
}

/** Everything the category page needs in one call. */
export function page(user, id, genre = null) {
  const cat = genre ? { id: genre.id, name: genre.name, why: 'หมวดที่คุณสร้างเอง', value: '', channels: [], custom: true } : categoryById(id) || (id === 'uncategorized' ? { id, name: 'ยังไม่จัดหมวด', why: 'ช่องเดิมที่ยังไม่ได้เลือกหมวด เปลี่ยนหมวดได้จากเมนูคลิกขวาของช่อง', value: '', channels: [] } : null);
  if (!cat) throw Object.assign(Error('ไม่พบหมวดนี้'), { status: 404 });
  const mine = db.list('social_channels', (c) => c.owner === user?.id && (genre ? c.genre_id === genre.id : !c.genre_id && categoryOf(c) === id));
  const groups = new Map();
  for (const c of mine) {
    const key = c.group_id || (c.template_id ? 'template_' + c.template_id : c.id);
    if (!groups.has(key)) groups.set(key, { id: key, name: db.get('social_groups', key)?.name || c.group_name || c.name, style: styleOf(c), concept: c.concept || null, legacy_type: legacyType(c), accounts: [] });
    groups.get(key).accounts.push({ id: c.id, name: c.name, platform: c.platform, connected: !!c.credentials });
  }
  const ids = new Set(mine.map((c) => c.id));
  const jobs = db.list('jobs', (j) => j.owner === user?.id && ids.has(j.channel) && j.state === 'done' && !j.deleted && !j.purged).sort((a, b) => b.created - a.created).slice(0, 60)
    .map((j) => ({ id: j.id, title: j.title, channel: j.channel, created: j.created, video_url: `/f/${j.token}/${j.files?.video || 'video.mp4'}`, poster_url: j.files?.poster ? `/f/${j.token}/${j.files.poster}` : null, page_url: `/v/${j.token}`, style: j.skill || ('legacy:' + (j.visual_style || 'stickman')), duration: j.duration || null, project: j.project || null,
      postable: fs.existsSync(path.join(config.dataDir, 'files', 'j', j.id, 'video.mp4')) })); // file still kept: can be posted
  const sk = db.list('skill_jobs', (j) => j.owner === user?.id && j.replaces_project);
  // studio renders of each project (the newest one wins): a finished video takes the project off the draft list
  const renders = new Map();
  for (const j of db.list('jobs', (j) => j.owner === user?.id && j.project && !j.deleted).sort((a, b) => a.created - b.created)) renders.set(j.project, j);
  const draftList = db.list('projects', (p) => p.owner === user?.id && ids.has(p.channel) && !p.deleted && !p.superseded_by && renders.get(p.id)?.state !== 'done').sort((a, b) => (a.created || 0) - (b.created || 0))
    .map((p) => { const r = renders.get(p.id), job = sk.filter((j) => j.replaces_project === p.id).sort((a, b) => b.created - a.created)[0];
      return { id: p.id, title: p.script?.title || p.title, channel: p.channel, job_state: job?.state || null, job_step: job?.step || null, job_id: job?.id || null,
        render_state: r?.state || null, render_step: r?.step || null, render_error: r?.state === 'error' ? r.error : null, ready: !!(p.script && p.voice?.audio) }; });
  const drafts = draftList.length;
  // where each clip has been posted / queued (cancelled and failed attempts do not count), for the "not posted yet" list
  const jobIds = new Set(jobs.map((j) => j.id));
  const posts = db.list('social_posts', (p) => p.owner === user?.id && jobIds.has(p.source_job) && !['cancelled', 'failed'].includes(p.state))
    .map((p) => ({ id: p.id, job: p.source_job, channel: p.channel, platform: p.platform, state: p.state, scheduled_at: p.scheduled_at, url: p.url || null, error: p.error || null }));
  const skills = skillCatalog().skills.map(({ id, name, group, best_for, runner, landscape }) => ({ id, name, group, best_for, runner, landscape }));
  return { draft_list: draftList, category: cat, groups: [...groups.values()].map((g) => ({ ...g, style_name: styleName(g.style), clips: jobs.filter((j) => g.accounts.some((a) => a.id === j.channel)).length })), clips: jobs, posts, drafts,
    skills, skill_groups: skillCatalog().groups, legacy_styles: taxonomy().legacy_styles, all_categories: taxonomy().categories.map(({ id, name }) => ({ id, name })), sources: taxonomy().sources };
}
