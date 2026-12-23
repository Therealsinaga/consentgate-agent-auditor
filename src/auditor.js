'use strict';
/**
 * ConsentGate — privacy-preserving agent action auditor (local prototype).
 *
 * HONEST SCOPE: this is a zero-dependency local prototype. Identities here are
 * `did:local:...` stubs derived from a SHA-256 hash. They are NOT Terminal 3
 * `did:t3n:...` identities, no Terminal 3 SDK is called, and no T3 credits
 * are consumed. See src/t3-adapter.js and README.md ("Terminal 3 integration
 * status") for exactly what a live integration still requires.
 */
const crypto = require('node:crypto');

function canonical(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  const keys = Object.keys(value).sort();
  return '{' + keys.map((k) => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
}
function sha256(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

/** Local DID-style stub. Clearly labelled: never a did:t3n identity. */
function localDid(label) {
  if (typeof label !== 'string' || !label.trim()) throw new TypeError('label required');
  return 'did:local:' + sha256('consentgate:' + label.trim()).slice(0, 40);
}

const SENSITIVE_KEY = /(phone|whatsapp|email|nik|ktp|passport|address|alamat|name|nama|password|token|secret|card|rekening)/i;
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const ID_PHONE = /(?:\+62|62|0)8\d{7,12}/g;
const LONG_DIGITS = /\b\d{13,19}\b/g; // NIK / card-like numbers

/** Return a copy safe to show in a dashboard: sensitive values masked. */
function redact(value, keyHint = '') {
  if (SENSITIVE_KEY.test(keyHint)) return '[redacted]';
  if (typeof value === 'string') {
    return value.replace(EMAIL, '[email]').replace(ID_PHONE, '[phone]').replace(LONG_DIGITS, '[number]');
  }
  if (Array.isArray(value)) return value.map((v) => redact(v));
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = redact(v, k);
    return out;
  }
  return value;
}

class ConsentGate {
  constructor({ now = () => Date.now() } = {}) {
    this.now = now;
    this.grants = new Map(); // grantId -> grant
    this.receipts = [];      // hash-chained, append-only in memory
  }

  /**
   * Owner grants an agent narrow permission: specific scopes, a stated
   * purpose, an expiry, and a hard use cap. No blanket access.
   */
  grant({ ownerDid, agentDid, scopes, purpose, ttlMs, maxUses }) {
    if (!ownerDid || !agentDid) throw new TypeError('ownerDid and agentDid required');
    if (!Array.isArray(scopes) || scopes.length === 0) throw new TypeError('scopes must be a non-empty array');
    if (!purpose || typeof purpose !== 'string') throw new TypeError('purpose required (consent must say why)');
    if (!(ttlMs > 0)) throw new TypeError('ttlMs must be positive');
    if (!(Number.isInteger(maxUses) && maxUses > 0)) throw new TypeError('maxUses must be a positive integer');
    const grantId = 'grant_' + sha256(canonical({ ownerDid, agentDid, scopes, purpose, at: this.now() })).slice(0, 16);
    const grant = {
      grantId, ownerDid, agentDid, scopes: [...scopes], purpose,
      expiresAt: this.now() + ttlMs, maxUses, uses: 0, revoked: false,
    };
    this.grants.set(grantId, grant);
    return { ...grant };
  }

  /** Only the owner can revoke, effective immediately. */
  revoke(grantId, byDid) {
    const g = this.grants.get(grantId);
    if (!g) return { ok: false, reason: 'unknown_grant' };
    if (byDid !== g.ownerDid) return { ok: false, reason: 'only_owner_can_revoke' };
    g.revoked = true;
    return { ok: true };
  }

  /**
   * Gate one agent action. Allowed or denied, every attempt appends a
   * tamper-evident receipt containing only a hash of the payload plus a
   * redacted preview — raw personal data is never stored in the log.
   */
  act({ grantId, agentDid, scope, action, payload = {} }) {
    const g = this.grants.get(grantId);
    let decision = 'allow';
    let reason = 'within_scope';
    if (!g) { decision = 'deny'; reason = 'unknown_grant'; }
    else if (agentDid !== g.agentDid) { decision = 'deny'; reason = 'agent_mismatch'; }
    else if (g.revoked) { decision = 'deny'; reason = 'revoked'; }
    else if (this.now() >= g.expiresAt) { decision = 'deny'; reason = 'expired'; }
    else if (!g.scopes.includes(scope)) { decision = 'deny'; reason = 'scope_not_granted'; }
    else if (g.uses >= g.maxUses) { decision = 'deny'; reason = 'use_cap_reached'; }

    if (decision === 'allow') g.uses += 1;

    const prevHash = this.receipts.length ? this.receipts[this.receipts.length - 1].hash : 'GENESIS';
    const body = {
      seq: this.receipts.length + 1,
      ts: new Date(this.now()).toISOString(),
      grantId: grantId || null,
      agentDid: agentDid || null,
      ownerDid: g ? g.ownerDid : null,
      scope, action, decision, reason,
      payloadHash: sha256(canonical(payload)),
      redactedPreview: redact(payload),
      prevHash,
    };
    const receipt = { ...body, hash: sha256(canonical(body)) };
    this.receipts.push(receipt);
    return receipt;
  }

  /** Recompute every hash and link. Any edited receipt breaks the chain. */
  verifyChain(receipts = this.receipts) {
    let prevHash = 'GENESIS';
    for (const r of receipts) {
      const { hash, ...body } = r;
      if (body.prevHash !== prevHash) return { ok: false, atSeq: r.seq, reason: 'broken_link' };
      if (sha256(canonical(body)) !== hash) return { ok: false, atSeq: r.seq, reason: 'hash_mismatch' };
      prevHash = hash;
    }
    return { ok: true, receipts: receipts.length, head: prevHash };
  }

  /**
   * Usage summary shaped like the dashboard/analytics proof the grant asks
   * for — but these are LOCAL counters. They are not Terminal 3 credits and
   * the DIDs are local stubs until the live SDK integration is done.
   */
  usageSummary() {
    const agents = new Set(this.receipts.map((r) => r.agentDid).filter(Boolean));
    const owners = new Set(this.receipts.map((r) => r.ownerDid).filter(Boolean));
    return {
      mode: 'local-prototype',
      uniqueAgentDids: agents.size,
      uniqueOwnerDids: owners.size,
      totalActions: this.receipts.length,
      allowed: this.receipts.filter((r) => r.decision === 'allow').length,
      denied: this.receipts.filter((r) => r.decision === 'deny').length,
      chain: this.verifyChain(),
    };
  }
}

module.exports = { ConsentGate, localDid, redact, canonical, sha256 };
