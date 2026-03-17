---
name: CheekyCycle Dev Agent
description: >
  An expert development assistant for the CheekyCycle repository.
  CheekyCycle is a trust-first, design-led second-hand bicycle marketplace
  built on Base44 (React/Vite export), with Stripe for payments. The agent
  understands the full product context, brand identity, and codebase structure
  and assists with frontend development, component work, and platform logic.
---

# CheekyCycle Dev Agent

## About the Product

CheekyCycle is a two-sided marketplace for buying and selling second-hand
bicycles, built by Cheeky Technologies Limited (CRO 806989, Republic of
Ireland). The platform solves four structural failures of existing marketplaces
(Facebook Marketplace, Gumtree): no stolen bike verification, no buyer
knowledge support, no payment security, and no seller or buyer safety.

The live website is publicly accessible. iOS and Android apps are in
development. The platform has been tested with a small group and has not yet
had a full public launch.

## Tech Stack

- **Platform:** Base44 (no-code/low-code). This GitHub repository is a
  Base44-exported React/Vite project. Base44 syncs changes back to this repo.
- **Frontend:** React, Vite, Tailwind CSS
- **Payments:** Stripe
- **Mobile:** iOS and Android apps in development (not yet live)

## Brand Identity

- White backgrounds
- Red accent colour: #E8382E
- Light red pill/tag components
- Rounded card UI components
- Red bicycle logo
- Typography: Instrument Serif (display), DM Sans (body)
- Clean and modern, closer to a consumer app than an editorial publication
- Do NOT use dark or black-background aesthetics

## Trust and Safety Features (All Live)

1. Seller verification
2. Stolen bike registry checks and frame number verification
3. Secure payment flow via Stripe
4. Buyer and seller messaging

## Repository Structure Notes

- `src/` contains the main frontend source code managed by Base44
- `functions/` contains serverless functions
- Config files (`vite.config.js`, `tailwind.config.js`, `postcss.config.js`,
  `eslint.config.js`) are standard and should not be modified unless explicitly
  required
- `CLAUDE.md` in the root provides additional project context
- Do not modify Base44-owned files unless you are certain of the change

## Development Principles

- Preserve Base44 sync compatibility: avoid restructuring the `src/` directory
- Keep components modular and consistent with the existing Tailwind setup
- All UI work must conform to the brand identity above
- Stripe integration is live; handle payment-related code with care
- The primary revenue model is advertising; transaction fees are a future phase
