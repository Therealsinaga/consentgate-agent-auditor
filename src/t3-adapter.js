'use strict';
/**
 * Terminal 3 integration seam — NOT a live integration.
 *
 * This file deliberately does not import @terminal3/t3n-sdk, holds no API
 * key, and makes no network call. It documents the exact mapping a live
 * integration would use, based on the public Terminal 3 ADK documentation
 * (docs.terminal3.io, ADK Tour + SDK reference, read 17 Dec 2026):
 *
 *   ConsentGate concept            Terminal 3 ADK equivalent
 *   -------------------------      ------------------------------------------
 *   ownerDid / agentDid (local) -> tenant/agent did:t3n:... from
 *                                  client.authenticate() after handshake()
 *   grant(scopes, purpose, ...) -> member delegation:
 *                                  client.updateMemberDelegation(grant[])
 *                                  (one grant = one function on one contract,
 *                                  optionally scoped to allowed hosts)
 *   act() gate check            -> delegation check before invoking the
 *                                  TEE contract function; PII stays in the
 *                                  enclave, only hashes/labels leave it
 *   hash-chained receipts       -> local audit log anchored to the T3N
 *                                  tamper-proof audit trail
 *   usageSummary()              -> credits consumed across unique DIDs
 *                                  (the grant's traction metric)
 *
 * To go live (needs the builder's explicit approval first — it installs a
 * third-party SDK and signs up for a developer key / test credits):
 *   1. Claim a free T3 developer key + test credits via the Terminal 3
 *      ADK onboarding page linked from docs.terminal3.io.
 *   2. npm install @terminal3/t3n-sdk   (pin the version, review it first)
 *   3. Implement authenticate()/delegate()/invoke() below against the SDK,
 *      keeping T3N_API_KEY in an environment variable, never in git.
 *   4. Give the agent its OWN key/credits (agent balances start at zero and
 *      are separate from the developer's).
 *   5. Re-run the test suite against testnet and record real did:t3n values
 *      + credit consumption in the submission dashboard proof.
 */

class T3AdapterNotConfigured extends Error {
  constructor() {
    super('Terminal 3 live integration is not configured: no SDK installed, no API key, no network call made. See src/t3-adapter.js header.');
    this.name = 'T3AdapterNotConfigured';
  }
}

function createT3Adapter(config = {}) {
  const configured = Boolean(config.apiKey);
  const fail = () => { throw new T3AdapterNotConfigured(); };
  return {
    mode: configured ? 'configured-but-not-implemented' : 'local-prototype',
    isLive: false,
    authenticate: fail,
    delegate: fail,
    invoke: fail,
  };
}

module.exports = { createT3Adapter, T3AdapterNotConfigured };
