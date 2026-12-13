// One native voice worker at a time on the shared production server.
export function createVoiceQueue() {
  let tail = Promise.resolve();
  const pending = new Map();
  return (key, work) => {
    if (pending.has(key)) return pending.get(key);
    const result = tail.then(work).finally(() => pending.delete(key));
    pending.set(key, result);
    tail = result.catch(() => {});
    return result;
  };
}
