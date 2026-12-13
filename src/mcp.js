import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import * as svc from "./service.js";

const INSTRUCTIONS = `Kang Video renders finished, narrated vertical videos (1080x1920, Reels/TikTok/Shorts) with Thai or English voice-over and subtitles.
When the user asks for a video / clip / คลิป / วิดีโอ, make it with these tools; do not write your own video code.
Workflow: list_styles -> get_style_guide (read it fully) -> create_project -> set_script -> generate_voice -> preview_frame (2-4 times, fix the script if something looks wrong) -> confirm_plan -> show the user the summary and ask "render now?" -> render({confirmed:true}) only after a yes -> job_status until done.
Writing: you write the script yourself and pass it to set_script, following the style guide (Thai ~12.5 characters per second, vary pose and cam shot to shot). Give every shot an "art" SVG you draw yourself, following the illustration rules in the style guide: a simple flat cartoon of the shot's idea. write_script / draw_art only work when list_styles says server_ai: true.
If list_styles says render: false, this server cannot render video yet: prepare the script and voice, tell the user the work is saved in "ประวัติการสร้าง" (/my) at the site, and do not retry render.
Delivery: give the user page_url as a clickable link first, one line on what the video shows, and until when the link works (expires_at). Do not re-host the video. Never render again unless the user asks.
Real, checkable facts only in scripts.`;

const json = (o) => ({ content: [{ type: "text", text: JSON.stringify(o, null, 1) }] });
const wrap = (fn) => async (args) => {
  try { return await fn(args); }
  catch (e) { return { isError: true, content: [{ type: "text", text: JSON.stringify({ error: e.message, status: e.status || 500 }) }] }; }
};

const Line = z.object({ t: z.string().describe("subtitle text; [word] = accent"), say: z.string().optional().describe("spoken form if different") });
const Shot = z.object({
  id: z.string().optional(), bg: z.string().optional(), layout: z.string().optional(), prop: z.string().optional(),
  face: z.string().optional(), pose: z.string().optional(), cam: z.string().optional().describe("camera move: auto, wide, push, pull, pan-left, pan-right, dutch, low, close"), chip: z.string().optional(),
  art: z.string().optional().describe("optional custom SVG illustration (viewBox 0 0 400 400); replaces prop"),
  lines: z.array(z.union([Line, z.string()])).min(1),
});

/** Build an MCP server bound to one authenticated user. */
export function buildMcp(user) {
  const s = new McpServer({ name: "kang-video", version: "0.1.0" }, { instructions: INSTRUCTIONS });
  const tool = (name, description, inputSchema, fn) => s.registerTool(name, { description, inputSchema }, wrap(fn));

  tool("list_styles", "START HERE for any video request. Lists styles, vocabulary, music, the account's credits and what this server can do (server_ai, render).", {}, async () => json({ ...svc.listStyles(user), ...svc.capabilities(user) }));
  tool("get_style_guide", "The authoring guide for a style: script format and rules. Read it before set_script.", { style: z.string() }, async ({ style }) => json({ guide: svc.styleGuide(style) }));
  tool("create_project", "Create a project for one narrated video. Returns project_id.", {
    style: z.string().default("stickman"), title: z.string(), language: z.enum(["th", "en"]).default("th"), credit: z.enum(["daily", "premium"]).optional(),
  }, async (a) => json(svc.createProject(user, a)));
  tool("write_script", "Only when list_styles says server_ai: true. Lets the server write a first script from a topic. Usually you write it yourself with set_script.", {
    project_id: z.string(), topic: z.string(), seconds: z.number().min(15).max(600).optional(),
  }, async ({ project_id, ...a }) => json(await svc.writeScript(user, project_id, a)));
  tool("set_script", "Set (replace) the script: shots with visuals and narration lines. Replacing it invalidates the voice.", {
    project_id: z.string(), title: z.string().optional(), shots: z.array(Shot).min(1),
  }, async ({ project_id, ...script }) => json(svc.setScript(user, project_id, script)));
  tool("draw_art", "Only when list_styles says server_ai: true. The server draws (or reuses from its library) a cartoon per shot. Otherwise draw the SVGs yourself and pass them as art in set_script.", {
    project_id: z.string(), ids: z.array(z.string()).optional(), topic: z.string().optional(), fresh: z.boolean().optional().describe("true = always draw new instead of reusing the picture library"),
  }, async ({ project_id, ...a }) => json(await svc.drawArt(user, project_id, a)));
  tool("generate_voice", "Synthesize narration and time every line; retimes scenes. silent:true = no narration.", {
    project_id: z.string(), voice: z.string().optional(), speed: z.string().optional().describe('"+10%" faster, "-10%" slower'),
    target_seconds: z.number().optional(), silent: z.boolean().optional(),
  }, async ({ project_id, ...o }) => json(await svc.generateVoice(user, project_id, o)));
  s.registerTool("preview_frame", { description: "Render one frame at time t (seconds) as PNG to check the scenes.", inputSchema: { project_id: z.string(), t: z.number().optional() } },
    wrap(async ({ project_id, t }) => { const r = await svc.preview(user, project_id, t);
      return { content: [{ type: "text", text: JSON.stringify({ t: r.t, duration: r.duration }) }, { type: "image", data: r.png.toString("base64"), mimeType: "image/png" }] }; }));
  tool("confirm_plan", "Summary of what will be made and what it costs. Show it to the user and ask before render.", {
    project_id: z.string(), credit: z.enum(["daily", "premium"]).optional(),
  }, async ({ project_id, ...o }) => json(svc.confirmPlan(user, project_id, o)));
  tool("render", "Queue the final render. confirmed:true only after the user said yes to confirm_plan.", {
    project_id: z.string(), confirmed: z.boolean().optional(), music: z.string().optional().describe('track id from list_styles.music, or "none"'),
    music_level: z.number().min(0.05).max(0.4).optional(), credit: z.enum(["daily", "premium"]).optional(),
  }, async ({ project_id, ...o }) => json(svc.render(user, project_id, o)));
  tool("job_status", "State of a render job; waits up to 25 s for progress. When done, returns page_url.", { job_id: z.string() },
    async ({ job_id }) => json(await svc.jobStatus(user, job_id, 25000)));
  tool("my_videos", "Videos this account rendered, newest first.", {}, async () => json({ videos: svc.myVideos(user) }));
  return s;
}
