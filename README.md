# Clarify

<p align="center">
  <img src="public/hero.png" alt="Clarify logo" width="140" />
</p>

**Know what goes where.** Clarify is a recycling guidance web app that helps UK users identify the correct disposal method for every piece of product packaging.

## Screenshots

| Screen | Description |
|--------|-------------|
| **Home** | Search bar and barcode-scan shortcut; recent items listed below. |
| **Scanner** | Full-screen camera viewfinder with animated scan line and torch toggle. |
| **Result** | Per-component breakdown showing ♻️ RECYCLABLE, ⚠️ CHECK LOCALLY or 🗑 GENERAL WASTE. |
| **Admin** | Google-authenticated panel to review community submissions and edit recycling rules. |

## Features

- 📷 **Barcode scanner** — scan any product to get instant recycling guidance
- 🔍 **Product search** — find products by name with real-time Firestore search
- ♻️ **Packaging breakdown** — per-component status: RECYCLABLE, CHECK_LOCALLY, or GENERAL_WASTE
- 🤖 **AI hints** — Gemini-powered tips and unknown barcode suggestions
- 📍 **Postcode localisation** — guidance tailored to your UK council
- 🛡️ **Admin panel** — review community submissions and manage recycling rules

## Tech Stack

- React 18 + Vite
- Tailwind CSS 3
- React Router DOM 6
- Firebase 11 (Firestore + Auth)
- Gemini 2.0 Flash API
- html5-qrcode (CDN)

## Getting Started

### Prerequisites

- Node.js 18+
- A Firebase project with Firestore and Google Auth enabled
- A Gemini API key (Google AI Studio)

### Environment Variables

Create a `.env.local` file in the project root:

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id

VITE_GEMINI_API_KEY=your_gemini_key
```

Without these variables the app will still run but Firebase and Gemini features will not function.

### Install & Run

```bash
npm install
npm run dev       # development server
npm run build     # production build
npm run preview   # preview production build
```

### Database Seeding

On first load, the app automatically seeds Firestore with 15 materials, 15 UK recycling rules, and 5 sample products (Coca-Cola, Heinz Beans, Fairy, Kellogg's Corn Flakes, Tropicana).

### Admin Panel

Navigate to `/#/admin`. Sign in with a Google account. To grant admin access, create a document in the Firestore `admins` collection with the user's email address as the document ID.

## Design System

| Token | Value |
|-------|-------|
| Primary Teal | `#1A7A6E` |
| Recyclable Green | `#2D7A3A` |
| Amber (Check Locally) | `#B45309` |
| Waste Red | `#B91C1C` |
| Page background | `#F8FAFB` |
| Font | Inter (Google Fonts) |

## Disclaimer

All recycling guidance is informational. Verify with your local council for definitive advice.
