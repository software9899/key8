// Offline Thai voice (Meta MMS through sherpa-onnx), run as a short-lived child process: it loads the model, speaks
// every line of one narration, and exits, so its ~300 MB of memory goes back to the machine as soon as it is done.
// Input (stdin, JSON): { pkgDir, modelDir, items: [{ text, speed, out }] }  — text is already cleaned (thai-text.js)
// Output (stdout): one line per finished item: {"i":0,"seconds":2.1} ; errors go to stderr with a non-zero exit.
const fs = require("node:fs");
const path = require("node:path");

let input = "";
process.stdin.on("data", (d) => (input += d));
process.stdin.on("end", () => {
  try { run(JSON.parse(input)); }
  catch (e) { process.stderr.write(`mms: ${e.message}\n`); process.exit(1); }
});

function run({ pkgDir, modelDir, items }) {
  const sherpa = require(path.join(pkgDir, "node_modules", "sherpa-onnx-node"));
  const tts = new sherpa.OfflineTts({
    model: { vits: { model: path.join(modelDir, "model.onnx"), tokens: path.join(modelDir, "tokens.txt") }, numThreads: 1, provider: "cpu", debug: 0 },
    maxNumSentences: 1,
  });
  items.forEach((it, i) => {
    let samples, sampleRate = tts.sampleRate;
    const chunks = [];
    for (const text of it.phrases || (it.text ? [it.text] : [])) {
      const result = tts.generate({ text, sid: 0, speed: it.speed || 1 });
      sampleRate = result.sampleRate;
      if (chunks.length) chunks.push(new Float32Array(Math.round(sampleRate * 0.18)));
      chunks.push(result.samples);
    }
    if (chunks.length) {
      samples = new Float32Array(chunks.reduce((n, c) => n + c.length, 0));
      let offset = 0;
      for (const chunk of chunks) { samples.set(chunk, offset); offset += chunk.length; }
    }
    if (!samples || !samples.length) samples = new Float32Array(Math.round(sampleRate * 0.3)); // nothing speakable: short pause
    fs.mkdirSync(path.dirname(it.out), { recursive: true });
    sherpa.writeWave(it.out, { samples, sampleRate });
    process.stdout.write(JSON.stringify({ i, seconds: +(samples.length / sampleRate).toFixed(3) }) + "\n");
  });
}
