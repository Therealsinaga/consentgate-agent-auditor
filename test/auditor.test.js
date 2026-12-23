'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { ConsentGate, localDid, redact } = require('../src/auditor');
const { createT3Adapter, T3AdapterNotConfigured } = require('../src/t3-adapter');

function setup({ ttlMs = 60000, maxUses = 2 } = {}) {
  let t = 1_700_000_000_000;
  const gate = new ConsentGate({ now: () => t });
  const owner = localDid('owner'); const agent = localDid('agent');
  const grant = gate.grant({ ownerDid: owner, agentDid: agent, scopes: ['orders:read'], purpose: 'order status', ttlMs, maxUses });
  return { gate, owner, agent, grant, advance: (ms) => { t += ms; } };
}
const act = (s, over = {}) => s.gate.act({ grantId: s.grant.grantId, agentDid: s.agent, scope: 'orders:read', action: 'lookup', payload: { orderId: 'A-1' }, ...over });

test('localDid is a clearly-labelled local stub, deterministic', () => {
  assert.match(localDid('x'), /^did:local:[0-9a-f]{40}$/);
  assert.equal(localDid('x'), localDid('x'));
  assert.notEqual(localDid('x'), localDid('y'));
});

test('in-scope action allowed; receipt stores hash + redacted preview, not raw PII', () => {
  const s = setup();
  const r = act(s, { payload: { orderId: 'A-1', customerPhone: '+6281234567890', email: 'a@b.co', nik: '1234567890123456' } });
  assert.equal(r.decision, 'allow');
  const dump = JSON.stringify(r);
  assert.ok(!dump.includes('6281234567890') && !dump.includes('a@b.co') && !dump.includes('1234567890123456'));
  assert.match(r.payloadHash, /^[0-9a-f]{64}$/);
});

test('out-of-scope, wrong agent, unknown grant are denied and logged', () => {
  const s = setup();
  assert.equal(act(s, { scope: 'payments:execute' }).reason, 'scope_not_granted');
  assert.equal(act(s, { agentDid: localDid('impostor') }).reason, 'agent_mismatch');
  assert.equal(s.gate.act({ grantId: 'nope', agentDid: s.agent, scope: 'orders:read', action: 'x' }).reason, 'unknown_grant');
  assert.equal(s.gate.receipts.length, 3);
});

test('expiry and use cap are enforced', () => {
  const s = setup({ ttlMs: 1000, maxUses: 1 });
  assert.equal(act(s).decision, 'allow');
  assert.equal(act(s).reason, 'use_cap_reached');
  const s2 = setup({ ttlMs: 1000 });
  s2.advance(1000);
  assert.equal(act(s2).reason, 'expired');
});

test('only owner revokes; revocation blocks later actions', () => {
  const s = setup();
  assert.equal(s.gate.revoke(s.grant.grantId, s.agent).ok, false);
  assert.equal(s.gate.revoke(s.grant.grantId, s.owner).ok, true);
  assert.equal(act(s).reason, 'revoked');
});

test('hash chain verifies intact and detects tampering / reordering', () => {
  const s = setup({ maxUses: 10 });
  act(s); act(s, { scope: 'payments:execute' }); act(s);
  assert.equal(s.gate.verifyChain().ok, true);
  const forged = s.gate.receipts.map((r) => ({ ...r })); forged[1].decision = 'allow';
  assert.deepEqual(s.gate.verifyChain(forged), { ok: false, atSeq: 2, reason: 'hash_mismatch' });
  const swapped = [s.gate.receipts[1], s.gate.receipts[0], s.gate.receipts[2]];
  assert.equal(s.gate.verifyChain(swapped).ok, false);
});

test('grant validation rejects blanket/empty consent', () => {
  const gate = new ConsentGate();
  const base = { ownerDid: 'o', agentDid: 'a', scopes: ['x'], purpose: 'p', ttlMs: 1, maxUses: 1 };
  assert.throws(() => gate.grant({ ...base, scopes: [] }));
  assert.throws(() => gate.grant({ ...base, purpose: '' }));
  assert.throws(() => gate.grant({ ...base, maxUses: 0 }));
});

test('redact masks Indonesian phone, email, long numbers in free text', () => {
  const out = redact({ note: 'call 081234567890 or mail me at x@y.id, id 1234567890123456' });
  assert.ok(!out.note.includes('081234567890') && !out.note.includes('x@y.id') && !out.note.includes('1234567890123456'));
});

test('usage summary counts unique DIDs and decisions (local counters)', () => {
  const s = setup({ maxUses: 10 });
  act(s); act(s, { scope: 'payments:execute' });
  const u = s.gate.usageSummary();
  assert.equal(u.mode, 'local-prototype');
  assert.equal(u.uniqueAgentDids, 1); assert.equal(u.allowed, 1); assert.equal(u.denied, 1);
  assert.equal(u.chain.ok, true);
});

test('T3 adapter is honestly not live and refuses to fake calls', () => {
  const a = createT3Adapter();
  assert.equal(a.isLive, false);
  assert.throws(() => a.authenticate(), T3AdapterNotConfigured);
});
