// vox-collage image — one picture from your own image provider key (Pro mode). This style NEEDS real photo cut-outs: see SKILL.md and references/ai-providers.md.
//   vox-collage image --prompt "a white ceramic coffee cup with steam" --name cup --transparent [--quality low|medium|high] [--shape square|portrait|landscape] [--provider openai|gemini|cloudflare] [--dry-run] [--force] [--cap 12]
//   -> assets/gen/<name>.png (transparent PNG with OpenAI gpt-image). The same prompt+model+quality is never paid twice (reused from assets/gen/.pro-images.json); --force makes it again.
import { runImage } from "./lib/pro/index.mjs";
export const run = (argv) => runImage(argv);
// genhaha:529e22854d2a
