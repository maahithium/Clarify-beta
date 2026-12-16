# Clarify — packaging recycling guidance

Clarify is a web application prototype designed to help people in the UK understand how to dispose of individual packaging components rather than treating a product as a single recyclable item.

## What it demonstrates

| Feature | Engineering approach |
|---|---|
| Barcode scanning | Camera-based product identification using html5-qrcode |
| Product search | Firestore-backed prefix search |
| Packaging breakdown | Component-level disposal categories and contextual guidance |
| Localisation | Postcode-based recycling guidance |
| AI assistance | Gemini integration for supplementary guidance |
| Content management | Firebase Authentication and an administration interface |

## Architecture

```mermaid
flowchart LR
    A[Barcode scan or text search] --> B[React interface]
    B --> C[Firestore product data]
    C --> D[Packaging components and rules]
    D --> E[Recycling guidance]
    B -. Optional AI assistance .-> F[Gemini integration]
    G[Authenticated admin interface] --> C
```

## Explore the source

- [Scanner interface](src/screens/ScannerScreen.jsx)
- [Product search](src/screens/HomeScreen.jsx)
- [Results and packaging breakdown](src/screens/ResultScreen.jsx)
- [Administration interface](src/screens/AdminScreen.jsx)
- [Firebase configuration](src/firebase.js)
- [Firestore security rules](firestore.rules) and [their tests](tests/firestore-rules.emulator.mjs)
- [Starter catalogue](scripts/seed-data.mjs) and [seed script](scripts/seed.mjs)

## Technology

JavaScript, React 18, Vite, Tailwind CSS, React Router, Firebase Authentication, Cloud Firestore and html5-qrcode. Deployment configuration is included for Cloudflare and Vercel.

## Local development

Use a maintained Node.js LTS release compatible with the Vite version in package.json.

```sh
git clone https://github.com/maahithium/Clarify-beta.git
cd Clarify-beta
npm ci
npm run dev
```

For a local Firebase-backed demonstration, create a dedicated development Firebase project, enable Firestore and Google sign-in, and copy the Firebase placeholders from .env.example into .env.local. Deploy [firestore.rules](firestore.rules) and seed the catalogue with `node scripts/seed.mjs --project <id>`. Use a test database, not production data.

```sh
npm run lint
npm test             # server unit tests
npm run test:rules   # Firestore rules and seed script, in the emulator (needs Java)
npm run build
```

## Data access rules

[firestore.rules](firestore.rules) enforces access on the server, independently of the UI:

| Collection | Read | Write |
|---|---|---|
| `materials`, `recycling_rules`, `products`, `barcodes`, `packaging_components` | Anyone | Admins only |
| `product_submissions` | Admins only | Anyone can create one, in the exact shape the app sends (`status: "pending"`, a current timestamp, bounded strings, numeric barcode). Admins can only move a pending submission to approved or rejected. |
| `flags` | Admins only | Anyone can create one; nobody can edit it |
| `admins/{email}` | A signed-in user with a verified email, for their own entry only | Nobody (managed in the console) |
| `serverAiQuota` | Nobody | Nobody (the server's Admin SDK bypasses rules) |

An admin is a signed-in user whose verified email has a document in `admins`. The 22 emulator tests cover allowed and denied cases for each rule and the seed script. Two deliberate rule mutations were each caught by a failing test.

The browser used to seed the catalogue on every page load. That required public write access and delayed first render by up to 5 seconds. Seeding now runs from `scripts/seed.mjs` with the Admin SDK and deterministic document IDs, so rerunning it does not create duplicates.

## Optional local AI demonstration

AI tips run through a loopback-only Vite development middleware, not a public endpoint. Set GEMINI_API_KEY and GEMINI_MODEL in your local server environment (never use a VITE_ prefix). Run npm run dev on its default loopback address and port 5173. Without configuration, ordinary recycling functionality remains available; AI tips fail closed. Barcode identity is not guessed by AI.

The local adapter validates structured inputs, limits request size, allows one upstream call at a time and caps upstream calls at 20 per server process. This is a development safeguard, not a production rate limiter or billing guarantee. Never expose or tunnel the development server. No AI provider key is required for the automated tests.

Run npm test and npm run build. Live provider behaviour requires a separately configured key and model.

## Production limitations

A public AI endpoint still requires verified identity or suitable abuse protection, distributed quotas, provider budget controls and deployment testing. Static deployment does not include this middleware. Rotate any provider key previously bundled in browser code. Firebase rules must enforce authorisation independently of UI checks. Use a test database and verify council guidance locally.

Prototype; no production readiness or complete historical secret scan is claimed.

## Hosted AI candidate (Vercel, disabled by default)

The hosted function requires an explicit enable switch, exact same-site origin, Firebase ID token verification including revocation, a verified email, an operator-maintained UID allow-list and atomic Firestore daily quotas (5 requests per user, 30 globally). Failed provider requests consume quota. Cloudflare static deployments do not expose this function. Local AI remains loopback-only.

Before enabling, use a dedicated test Firebase project, restrict service-account privileges, confirm the database rules deny every client read/write to serverAiQuota (including broad wildcard grants), verify atomic quota behaviour in that environment, set provider-side budget limits, test Vercel preview routing and rotate any previously exposed browser credential. The variables ENABLE_HOSTED_AI, AI_ORIGIN, AI_ALLOWED_UIDS, AI_FIREBASE_SERVICE_ACCOUNT, GEMINI_API_KEY and GEMINI_MODEL are server-only. Never commit their values. Do not enable in production until these checks pass. No live credentials or external services are needed for unit tests. See docs/hosted-ai.md.
