import assert from "node:assert/strict";
import test from "node:test";
import { createVoiceQueue } from "../src/voice-queue.js";

test("serializes native workers and reuses an in-flight project", async () => {
  const queue = createVoiceQueue();
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const events = [];
  const first = queue("a", async () => { events.push("a:start"); await gate; events.push("a:end"); return 1; });
  assert.equal(queue("a", () => assert.fail("duplicate worker")), first);
  const second = queue("b", () => { events.push("b:start"); return 2; });
  await Promise.resolve();
  assert.deepEqual(events, ["a:start"]);
  release();
  assert.deepEqual(await Promise.all([first, second]), [1, 2]);
  assert.deepEqual(events, ["a:start", "a:end", "b:start"]);
  assert.equal(await queue("a", () => 3), 3);
});

test("a failed job releases the queue and can be retried", async () => {
  const queue = createVoiceQueue();
  const failed = queue("a", () => { throw new Error("worker stopped"); });
  const next = queue("b", () => "ok");
  await assert.rejects(failed, /worker stopped/);
  assert.equal(await next, "ok");
  assert.equal(await queue("a", () => "retry"), "retry");
});
