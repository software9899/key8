// When each owner's Mac render worker last asked the server for work (in memory: it polls every few seconds, so a restart refills it fast).
const seen = new Map();
export const markWorker = (owner) => seen.set(owner, Date.now());
export const workerSeen = (owner) => seen.get(owner) || null;
