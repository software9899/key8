// vox-collage cut — turn transparent PNGs into die-cut paper stickers: a white border + a flat offset shadow baked into the PNG with ffmpeg (the page itself uses no filter, so the render stays fast).
//   vox-collage cut [--project <dir>] cup brain         reads assets/gen/<id>.png (or assets/img/<id>.png) -> assets/img/<id>-cut.png and prints the line to paste into scene.js
//   vox-collage cut --all                               every transparent PNG in assets/gen and assets/img that is not already a -cut
//   --border 16 (px of white edge) --shadow 0.28 (alpha) --dx 9 --dy 13 --pad 36
// The subject's colours are untouched (the "real photo" stays real). Needs ffmpeg + ffprobe only. Not for rectangular photos (jpg): use { k:"photo", src, w, h } without cut:true — it gets a torn white border by itself.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { parseArgs, projectDir } from "./lib/common.mjs";

export async function run(argv) {
  const args = parseArgs(argv), root = projectDir(args), img = path.join(root, "assets/img"), gen = path.join(root, "assets/gen");
  const B = +(args.border ?? 16), PAD = +(args.pad ?? 36), SA = +(args.shadow ?? 0.28), DX = +(args.dx ?? 9), DY = +(args.dy ?? 13);
  const pngs = (d) => (fs.existsSync(d) ? fs.readdirSync(d).filter((f) => /\.png$/i.test(f) && !/-cut\.png$/i.test(f)).map((f) => path.join(d, f)) : []);
  const all = [...pngs(gen), ...pngs(img)];
  const pick = args.all ? all : (args._ || []).map((id) => all.find((f) => path.basename(f, ".png") === id) || (() => { throw new Error(`no assets/gen/${id}.png or assets/img/${id}.png — make it first: vox-collage image --prompt "…" --name ${id} --transparent`); })());
  if (!pick.length) { console.log('usage: vox-collage cut <id…> | --all   (ids = file names in assets/gen or assets/img). Make pictures first: vox-collage image --prompt "…" --name cup --transparent'); return 1; }
  fs.mkdirSync(img, { recursive: true });
  for (const src of pick) {
    const id = path.basename(src, ".png"), out = path.join(img, `${id}-cut.png`);
    const probe = (e) => execFileSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", `stream=${e}`, "-of", "csv=p=0", src], { encoding: "utf8" }).trim();
    const [w, h] = probe("width,height").split(",").map(Number), pix = probe("pix_fmt");
    if (!/a/.test(pix.replace(/yuv|rgb|gray|p\d+|le|be/g, "")) && !/rgba|argb|bgra|ya|gbrap/.test(pix)) console.log(`! ${id}.png has no transparency (${pix}) — the sticker will be a white rectangle. Use a transparent PNG (image --transparent with OpenAI) or remove the background first.`);
    const W = w + PAD * 2, H = h + PAD * 2;
    const dil = Array.from({ length: B }, (_, i) => `dilation=coordinates=${i % 2 ? 90 : 255}`).join(",");
    const fc = [
      `[0:v]format=rgba,pad=${W}:${H}:${PAD}:${PAD}:color=0x00000000,split=2[o][a]`,
      `[a]alphaextract,${dil},gblur=sigma=1.1,format=gray,split=2[m1][m2]`,
      `color=c=white:s=${W}x${H},format=rgba[wh]`, `[wh][m1]alphamerge[white]`,
      `color=c=black:s=${W}x${H},format=rgba[bk]`, `[bk][m2]alphamerge,colorchannelmixer=aa=${SA}[shadow]`,
      `color=c=black@0:s=${W}x${H},format=rgba[base]`,
      `[base][shadow]overlay=${DX}:${DY}:format=auto[t1]`, `[t1][white]overlay=0:0:format=auto[t2]`, `[t2][o]overlay=0:0:format=auto,format=rgba`,
    ].join(";");
    execFileSync("ffmpeg", ["-v", "error", "-y", "-i", src, "-filter_complex", fc, "-frames:v", "1", out]);
    console.log(`✓ ${path.relative(root, out)}  ${W}x${H}  → scene.js: { k:"photo", cut:true, src:"assets/img/${id}-cut.png", w:${Math.round(W * 0.5)}, h:${Math.round(H * 0.5)}, x:540, y:940, rot:-3, layer:"mid" }   (w/h = half size; scale to taste)`);
  }
  return 0;
}
// genhaha:529e22854d2a
