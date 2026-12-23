# Demo video script — 90 seconds (agent-recordable, no facecam, no filming by Bos)

Format: screen recording of a terminal only. Voiceover can be TTS or burned-in
captions; captions alone are acceptable. Record at 1080p, terminal font ≥ 18pt,
dark background. One take per segment, cut together; total ≤ 90s.

| Time | On screen | Narration / caption |
|---|---|---|
| 0:00–0:10 | Title card: "ConsentGate — agents with consent, not blanket access" + repo URL | "AI agents are getting real customer data with no limits and no audit trail. ConsentGate fixes that." |
| 0:10–0:25 | `node demo.js` — sections 1–2 scroll | "The shop owner grants narrow consent: read orders, send updates, one hour, three uses. The agent reads an order — and the receipt redacts the customer's phone and email. Only a hash is stored." |
| 0:25–0:45 | Section 3: `take payment: DENY (scope_not_granted)` — zoom/highlight | "Then the agent tries to charge the customer. That scope was never granted — denied, and the attempt itself is logged. Overreach is visible, not silent." |
| 0:45–1:00 | Section 4: revoke by stranger fails, by owner works, next read DENY | "Only the owner can revoke, and it works instantly. The next in-scope action is denied too." |
| 1:00–1:15 | Section 5: intact chain ok, forged chain hash_mismatch | "Every receipt is hash-chained. Edit one to hide the payment attempt, and verification breaks exactly there." |
| 1:15–1:30 | Section 6 usage summary + `node --test` showing 10 pass; end card with repo URL | "Ten tests, zero dependencies. Next: wire this consent core to Terminal 3 — did:t3n identity, member delegation, PII inside the TEE. ConsentGate: trusted agents for WhatsApp-first sellers." |

Honesty rules for the recording:
- Keep the demo's own header visible at least once: "local prototype,
  did:local stubs (not Terminal 3 did:t3n)". Do not crop it out.
- Do not claim live T3 integration, real users, or credits consumed.
- If live T3 wiring is approved and done before recording, re-shoot segment
  1:15–1:30 showing the real `did:t3n` authentication instead, and update
  the caption to match what is actually on screen.
