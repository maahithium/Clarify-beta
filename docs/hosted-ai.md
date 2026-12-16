# Hosted AI deployment checklist

This candidate is deliberately disabled. It supports an allow-listed demonstration rather than an unrestricted public paid API.

1. Use a separate development Firebase project with Google sign-in and a dedicated least-privilege server credential. The client and token verifier must refer to the same Firebase Auth project. Configure the account only through the hosting secret manager. Never place any value in a VITE_ variable or repository.
2. Create Firestore in the project and verify the deployed rules deny all client access to serverAiQuota, including recursive wildcard matches. Firebase Admin bypasses these rules. No ordinary user must be able to reset the quota counters. Keep quota records for the current UTC day; configure retention of older records separately.
3. Set AI_ORIGIN to the exact HTTPS preview origin, AI_ALLOWED_UIDS to a comma-separated list of trusted test user UIDs, AI_FIREBASE_SERVICE_ACCOUNT to the service account JSON, GEMINI_API_KEY and GEMINI_MODEL on the server. Set a provider-side budget/usage limit independently. The endpoint remains disabled without ENABLE_HOSTED_AI=true.
4. In the isolated preview, check missing/expired/revoked tokens, unapproved accounts, origin checks, malformed and oversized bodies, concurrent calls at the quota boundary, Firestore unavailability and provider errors. Inspect redacted logs and validate that no key appears in client bundles.
5. Verify the Vercel API route and SPA navigation. The static Cloudflare build does not include the hosted API. Do not assume tests with mocked dependencies establish cloud readiness.
6. Enable only for the intended test environment after all checks. Rotate previously exposed browser keys. Keep a rapid disable switch.

Reference: [Firebase ID token verification](https://firebase.google.com/docs/auth/admin/verify-id-tokens), [Firestore transactions](https://firebase.google.com/docs/firestore/manage-data/transactions), [Vercel Node.js functions](https://vercel.com/docs/functions/runtimes/node-js).

## Isolated emulator verification

The repository includes a deliberately deny-all **test-only** Firestore ruleset. Run the CI emulator job to exercise concurrent quota transactions, UTC rollover, exhaustion and authenticated/unauthenticated client access. This is not a replacement for the actual application rules: do not deploy this rules file, and test the real merged rules in a separate cloud preview before enabling hosted AI.
