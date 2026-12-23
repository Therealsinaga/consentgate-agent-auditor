# Copy-paste text for the DoraHacks BUIDL form (English)

**Project name:** ConsentGate — Privacy-Preserving Agent Action Auditor

**One-liner / pitch:**
Scoped, expiring, revocable consent for AI agents, with PII-redacted
hash-chained receipts for every action — built for WhatsApp-first
micro-sellers who can't give an agent blanket access to customer data.

**Description:**
Small businesses are handing AI agents real customer data — WhatsApp numbers,
order details, payment requests — with blanket access and no audit trail.
ConsentGate is the governance layer in between. An owner grants an agent
narrow permission (specific scopes, a stated purpose, an expiry, a hard use
cap); every action attempt is gated against that consent; allowed or denied,
each decision becomes a tamper-evident, hash-chained receipt containing only a
payload hash and a redacted preview — raw personal data never enters the log.
Only the owner can revoke, effective immediately, and attempted overreach
(e.g. an agent trying payments:execute it was never granted) is denied and
visible in the chain. Zero-dependency Node.js, 10 passing tests, scripted
60-second demo (`node demo.js`).

Terminal 3 status, stated plainly: this is a working local prototype.
Identities are did:local stubs, the T3 SDK is not yet installed, and no T3
credits have been consumed. src/t3-adapter.js documents the exact ADK mapping
(authenticate → did:t3n, grant → member delegation, act → delegation check
before TEE invocation, receipts → T3N audit trail, usage summary → credits
across unique DIDs) and the steps to go live: free developer key + test
credits, pinned SDK install, separate agent key/credits, testnet re-run.
The consent/audit core was built first because it is what makes an agent safe
to put in front of real users, and its receipt log is the dashboard proof
once wired to T3N.

**Tags / tech:** JavaScript, Node.js, AI agents, governance, privacy, DID,
audit trail (Rust/WASM TEE contract is the documented next step via ADK).

**Repo:** <paste GitHub repo URL after upload>
**Demo video:** <paste video URL after upload>
