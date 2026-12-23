'use strict';
/** 60-second terminal demo: node demo.js  (no deps, no network) */
const { ConsentGate, localDid } = require('./src/auditor');

const gate = new ConsentGate();
const owner = localDid('batam-snack-shop-owner');   // did:local stub, NOT did:t3n
const agent = localDid('order-helper-agent');

console.log('ConsentGate demo — local prototype, did:local stubs (not Terminal 3 did:t3n)\n');
console.log('owner ', owner);
console.log('agent ', agent);

const grant = gate.grant({
  ownerDid: owner, agentDid: agent,
  scopes: ['orders:read', 'messages:send'],
  purpose: 'Answer customer order-status questions on WhatsApp',
  ttlMs: 60 * 60 * 1000, maxUses: 3,
});
console.log('\n1) Owner grants narrow consent:', grant.scopes.join(', '), '| purpose:', grant.purpose, '| maxUses:', grant.maxUses);

const show = (label, r) => console.log(`   ${label}: ${r.decision.toUpperCase()} (${r.reason}) seq=${r.seq} preview=${JSON.stringify(r.redactedPreview)}`);

console.log('\n2) Agent acts inside scope (PII is redacted in the receipt):');
show('read order ', gate.act({ grantId: grant.grantId, agentDid: agent, scope: 'orders:read', action: 'lookup_order', payload: { orderId: 'A-1042', customerPhone: '+6281234567890', email: 'buyer@example.com' } }));
show('send update', gate.act({ grantId: grant.grantId, agentDid: agent, scope: 'messages:send', action: 'send_status', payload: { orderId: 'A-1042', status: 'shipped' } }));

console.log('\n3) Agent tries to exceed consent — denied, and the attempt is logged:');
show('take payment', gate.act({ grantId: grant.grantId, agentDid: agent, scope: 'payments:execute', action: 'charge_customer', payload: { amount: 150000 } }));

console.log('\n4) Owner revokes; the next in-scope action is denied too:');
console.log('   revoke by stranger:', gate.revoke(grant.grantId, localDid('stranger')));
console.log('   revoke by owner   :', gate.revoke(grant.grantId, owner));
show('read again ', gate.act({ grantId: grant.grantId, agentDid: agent, scope: 'orders:read', action: 'lookup_order', payload: { orderId: 'A-1043' } }));

console.log('\n5) Tamper-evidence: edit a receipt, chain verification catches it:');
console.log('   intact chain :', gate.verifyChain());
const forged = gate.receipts.map((r) => ({ ...r }));
forged[2].decision = 'allow'; forged[2].reason = 'within_scope';
console.log('   forged chain :', gate.verifyChain(forged));

console.log('\n6) Usage summary (LOCAL counters — not T3 credits):');
console.log('  ', JSON.stringify(gate.usageSummary(), null, 2));
