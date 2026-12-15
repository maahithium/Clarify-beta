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

## Security and deployment limitations

**Do not configure a private Gemini API key in the existing VITE_GEMINI_API_KEY variable for a public deployment.** Vite exposes VITE_ variables to browser code, and the current Gemini integration makes requests directly from the client. Leave this integration unconfigured until it is moved to an authenticated, rate-limited server endpoint. Rotate any key previously included in a public build.

Firebase web configuration is not a substitute for database access control. Firestore rules must enforce permissions independently of UI checks. Review the administrative and seeding workflows before deploying with real data.

The app is a prototype. Recycling rules vary by local authority; users should verify guidance against their council's current instructions. AI suggestions are supplementary and should not be treated as authoritative.

## Status

Source code is available for technical evaluation. A fresh build, end-to-end tests and a complete security review are required before a production deployment.

## Review branch: AI credential boundary

The browser client targets a same-origin POST /api/recycling-advice endpoint. It no longer reads a provider API key. The endpoint is deliberately not implemented in this branch; optional AI advice remains unavailable until a secure backend is configured. Before enabling it, use bounded task-specific input, authentication or abuse controls appropriate for the public workflow, rate and spending limits, validated responses and server-side secret storage. Rotate any key previously exposed in a browser bundle. Core recycling functionality remains separate from the optional AI feature.
