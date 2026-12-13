import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'kang-unl-'));
process.env.CLAUDE_OWNER_EMAIL = 'Owner@Example.test';
const acct = await import('../src/accounts.js');
const db = await import('../src/store.js');

test('owner is unlimited: costs nothing, never blocked, never charged', () => {
  const owner = db.put('users', { id: 'u_owner', name: 'o', email: 'owner@example.test', wallet: 0, daily: { day: '2000-01-01', used: 0 } });
  owner.daily = { day: new Date().toISOString().slice(0, 10), used: 99 };
  assert.equal(acct.isUnlimited(owner), true);
  const p = acct.plan(owner, 1, 600);
  assert.deepEqual([p.mode, p.cost, p.ok], ['unlimited', 0, true]);
  assert.equal(acct.balance(owner).unlimited, true);
  acct.charge(owner, p.mode, p.cost); acct.refund(owner.id, p.mode, p.cost);
  assert.equal(db.get('users', 'u_owner').wallet, 0);
});
test('a normal member still uses credits', () => {
  const m = db.put('users', { id: 'u_m', name: 'm', email: 'm@example.test', wallet: 0, daily: { day: new Date().toISOString().slice(0, 10), used: 99 } });
  assert.equal(acct.isUnlimited(m), false);
  const p = acct.plan(m, 1, 30);
  assert.equal(p.ok, false); assert.match(p.why, /หมด/);
  assert.equal(acct.isUnlimited({ ...m, plan: 'unlimited' }), true);
});
