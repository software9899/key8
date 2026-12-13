// Adds (or refreshes) the key8 quality block at the end of every genhaha-* SKILL.md. Safe to re-run after updating skills.
//   node scripts/patch-skills.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), '.claude', 'skills');
const START = '<!-- key8-quality:start -->', END = '<!-- key8-quality:end -->';
const extra = {
  'genhaha-map-route': '\n- Place stories (a campus, a town, a park): also read [references/advanced-recipes.md](references/advanced-recipes.md). It covers OSRM real roads, OSM land outlines, Commons photo cards, labels that never collide and the elevation chart.',
};
let n = 0;
for (const d of fs.readdirSync(dir).filter((d) => d.startsWith('genhaha-'))) {
  const file = path.join(dir, d, 'SKILL.md'); if (!fs.existsSync(file)) continue;
  let text = fs.readFileSync(file, 'utf8');
  const a = text.indexOf(START), b = text.indexOf(END);
  if (a >= 0 && b > a) text = text.slice(0, a).trimEnd() + '\n';
  const block = `\n${START}
## Quality bar (key8)

Before you write the script, read [../key8-director/SKILL.md](../key8-director/SKILL.md) and follow it. It covers:
- **Research:** sourced facts with their URLs, plus photos with the author and licence.
- **Script:** a hook in line 1, a turn at about 60 %, a natural ending, and \`say\` for numbers, years and names.
- **Look and fix:** a loop on frames from the real render, covering overlaps, clipped text, the safe area, wrong timing and numbers that disagree with the voice.
- **Delivery:** \`out/video.mp4\`, \`video.jpg\`, \`video-script.txt\` and \`result.json\` with its sources and checks.

When nobody can answer (a worker job), take this skill's defaults instead of asking.${extra[d] || ''}
${END}\n`;
  fs.writeFileSync(file, text.trimEnd() + '\n' + block); n++;
}
console.log('patched', n, 'skills');
