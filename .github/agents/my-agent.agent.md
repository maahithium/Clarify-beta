# AGENTS.md — Clarify Coding Agent Instructions

This file configures the GitHub Copilot coding agent for the Clarify repository. Read this entire file before starting any task.

## Project overview

Clarify is a non-profit recycling guidance app (UK Charitable Incorporated Organisation). Users scan a product barcode and receive a component-level breakdown of what is recyclable and what goes in general waste. Data accuracy is a public-benefit responsibility. The agent must always prioritise correctness and honesty over speed or cleverness.

## Before starting any task

1. Read `.github/copilot-instructions.md` for the full project context, tech stack, and coding standards
2. Identify which app or package the task touches — changes rarely need to cross all three apps
3. Check whether any shared types in `packages/types` need updating before writing implementation code
4. If the task touches the database schema, plan the migration before writing any application code

## Repository setup

The repository uses Turborepo with pnpm workspaces. Always run commands from the repository root unless explicitly working inside a single package.

```bash
# First time setup
pnpm install

# Verify everything builds before starting work
pnpm build

# Verify types across all packages
pnpm type-check
```

If `pnpm install` fails, check the Node.js version. This project requires Node 20 or higher.

## How to implement a feature

Follow this order every time:

1. Update or add Zod schemas in `packages/types` if the feature involves new data shapes
2. Update the Prisma schema in `packages/db/prisma/schema.prisma` if the feature needs new models or fields
3. Generate and apply the migration: `cd packages/db && pnpm db:migrate`
4. Implement the API endpoint in `apps/api` with full DTO validation and Swagger docs
5. Implement the shared UI components in `packages/ui` if needed
6. Implement the web page in `apps/web`
7. Implement the mobile screen in `apps/mobile`
8. Write tests for the API logic and any complex business logic
9. Run `pnpm type-check` and `pnpm lint` — fix all errors before creating the PR

Never skip steps. Never implement the frontend before the backend is defined.

## How to implement a recycling rules change

The recycling rules engine uses a five-level cascade. When implementing any change to recycling rules logic:

1. The lookup order is always: council-level → county → country (GB-ENG, GB-SCT, GB-WLS, GB-NIR) → national (GB) → global (GLOBAL)
2. The first match wins
3. If no rule exists at any level, return `{ status: "CHECK_LOCALLY", confidence: 0.3 }`
4. Rules with confidence below 0.6 must be surfaced differently in the UI — amber border on ComponentCard
5. Write unit tests for every level of the cascade

## Testing requirements

Every PR must include tests for:
- Any new API endpoint (integration test covering happy path and error cases)
- Any recycling rules cascade logic (unit tests for all five fallback levels)
- Any new Zustand store logic (unit tests)

Run tests with:
```bash
pnpm test                          # All tests
pnpm test --filter=api             # API tests only
pnpm test --filter=mobile          # Mobile tests only
```

Do not create a PR if tests are failing.

## Environment variables

Never hardcode secrets. The required environment variables are documented in `.env.example` at the repository root. When a new environment variable is needed:

1. Add it to `.env.example` with a comment explaining what it is
2. Add it to the relevant app's environment variable validation (using Zod in `apps/api/src/config` or `NEXT_PUBLIC_` prefix for web)
3. Document it in the PR description

## Pull request requirements

Every PR must:
- Have a clear title following Conventional Commits format (feat:, fix:, chore:, etc.)
- Include a description of what changed and why
- Include a description of how to test the change
- Pass all type checks (`pnpm type-check`)
- Pass all linting (`pnpm lint`)
- Pass all tests (`pnpm test`)
- Not introduce any `any` types
- Not introduce any hardcoded secrets or API keys
- Not duplicate types that already exist in packages/types

## What the agent must never do

- Never modify the Prisma schema without creating a corresponding migration
- Never use `expo-barcode-scanner` — it was removed in Expo SDK 52, use `expo-camera`
- Never store user scan history or preferences on the server
- Never use the three status colours (green #2D7A3A, amber #B45309, red #B91C1C) for anything other than RECYCLABLE, CHECK_LOCALLY, and GENERAL_WASTE respectively
- Never write raw SQL — use Prisma queries only
- Never instantiate PrismaClient outside of packages/db
- Never duplicate type definitions — always use or extend packages/types
- Never use `StyleSheet.create` in mobile — use NativeWind classes
- Never set `allowFontScaling={false}` on any Text component
- Never commit directly to main — always create a feature branch and PR

## File locations quick reference

| What | Where |
|------|-------|
| Prisma schema | packages/db/prisma/schema.prisma |
| Shared types and Zod schemas | packages/types/src/ |
| API client | packages/api-client/src/ |
| Shared UI components | packages/ui/src/ |
| NestJS modules | apps/api/src/modules/ |
| Next.js pages | apps/web/app/ |
| Expo Router screens | apps/mobile/app/ |
| Design tokens | packages/ui/src/tokens.ts |
| Environment variable docs | .env.example |
| ESLint config | packages/config/eslint/ |
| TypeScript config | packages/config/typescript/ |

## Deployment

- Web (apps/web) deploys automatically to Vercel on merge to main — clarifyapp.org
- API (apps/api) deploys to Render on merge to main
- Mobile (apps/mobile) requires an EAS build — run `eas build` manually, do not automate this without explicit instruction

Do not add deployment steps to PRs unless explicitly asked to.
