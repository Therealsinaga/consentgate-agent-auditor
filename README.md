# ConsentGate — Privacy-Preserving Agent Action Auditor

**Built for the Terminal 3 Build+Scale Agent Micro Grant (DoraHacks).**

Small businesses are handing AI agents real customer data — WhatsApp numbers,
order details, payment requests — with blanket access and no audit trail.
ConsentGate is the governance layer in between: an owner grants an agent
*narrow, expiring, revocable* permission for a stated purpose, every action
attempt is gated against that consent, and every decision is recorded as a
tamper-evident receipt that contains **no raw personal data**.

## What it does

- **Scoped consent, not blanket trust** — a grant names specific scopes
  (e.g. `orders:read`, `messages:send`), a purpose, an expiry, and a hard
  use cap. Empty scopes, missing purpose, or unlimited uses are rejected.
- **Gate on every action** — wrong agent, revoked grant, expired grant,
  out-of-scope request, or exhausted use cap ⇒ denied. Denials are logged
  too, so attempted overreach is visible, not silent.
- **PII never enters the log** — receipts store a SHA-256 hash of the payload
  plus a redacted preview (phone / WhatsApp / email / NIK-like numbers /
  sensitive keys masked, including inside free text).
- **Hash-chained receipts** — each receipt links to the previous hash;
  editing or reordering any receipt breaks verification at that sequence.
- **Owner-only revocation**, effective immediately.
- **Usage summary** — unique agent/owner DIDs, allowed/denied counts, chain
  head: the shape of a traction dashboard proof.

## Run it (Node 18+, zero dependencies, no network)

```bash
node demo.js     # 60-second scripted scenario
node --test      # 10 tests
```

Demo scenario: a Batam snack-shop owner lets an order-helper agent read orders
and send status updates (max 3 uses, 1 hour). The agent reads an order (PII
redacted in the receipt), tries to charge a customer (`payments:execute` —
denied, logged), the owner revokes, the next read is denied, and a forged
receipt is caught by chain verification.

## Terminal 3 integration status — read this first

**This submission is a working local prototype. It does not yet call the
Terminal 3 network, and it does not claim to.**

- Identities are `did:local:...` stubs derived from SHA-256 — **not**
  Terminal 3 `did:t3n:...` identities.
- `@terminal3/t3n-sdk` is not installed; no API key exists; no T3 credits
  have been consumed; the usage counters are local.
- `src/t3-adapter.js` documents the exact mapping to the public ADK
  (docs.terminal3.io): `authenticate()` → `did:t3n`, `grant()` → member
  delegation via `updateMemberDelegation()` (one grant = one function on one
  contract, host-scoped), `act()` → delegation check before TEE-contract
  invocation with PII staying in the enclave, receipts anchored to the T3N
  audit trail, usage summary → credits consumed across unique DIDs.
- Going live needs: a free T3 developer key + test credits (self-serve via
  ADK onboarding), installing/pinning the SDK after review, a separate
  key/credit balance for the agent identity, and a testnet re-run recording
  real `did:t3n` values. That step is deliberately gated on the builder's
  approval because it installs third-party code and creates an account.

Why build the governance core first: the grant criteria are traction (80%,
credits consumed across unique DIDs + dashboard proof) and visibility (20%).
A consent/audit layer is what makes an agent safe to put in front of real
users — and its receipt log *is* the dashboard proof once wired to T3N.

## Who it's for / adoption path

WhatsApp-first micro-sellers in Indonesia (the builder's own market): the
agent answers "where is my order?" without ever holding standing access to
customer numbers or payments. Next steps after T3N wiring: pilot with a
handful of sellers, publish the receipt dashboard, then scale credits per
unique DID as the grant intends.

## Layout

```
src/auditor.js     ConsentGate: grants, gate, redaction, hash chain, summary
src/t3-adapter.js  Documented T3 ADK seam (throws until really configured)
demo.js            Scripted end-to-end scenario
test/              node:test suite (10 tests)
DEMO_SCRIPT_90S.md 90-second demo video script (screen recording, no facecam)
```

MIT licensed. No user data, no secrets, no network calls in this repo.
