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
- [Sample data](src/seedDatabase.js)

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

For a local Firebase-backed demonstration, create a dedicated development Firebase project, enable Firestore and Google sign-in, and copy the Firebase placeholders from .env.example into .env.local. Configure restrictive Firestore rules before connecting the application. Use a test database, not production data.

```sh
npm run lint
npm run build
```

## Optional local AI demonstration

AI tips run through a loopback-only Vite development middleware, not a public endpoint. Set GEMINI_API_KEY and GEMINI_MODEL in your local server environment (never use a VITE_ prefix). Run npm run dev on its default loopback address and port 5173. Without configuration, ordinary recycling functionality remains available; AI tips fail closed. Barcode identity is not guessed by AI.

The local adapter validates structured inputs, limits request size, allows one upstream call at a time and caps upstream calls at 20 per server process. This is a development safeguard, not a production rate limiter or billing guarantee. Never expose or tunnel the development server. No AI provider key is required for the automated tests.

Run npm test and npm run build. Live provider behaviour requires a separately configured key and model.

## Production limitations

A public AI endpoint still requires verified identity or suitable abuse protection, distributed quotas, provider budget controls and deployment testing. Static deployment does not include this middleware. Rotate any provider key previously bundled in browser code. Firebase rules must enforce authorisation independently of UI checks. Use a test database and verify council guidance locally.

Prototype; no production readiness or complete historical secret scan is claimed.
