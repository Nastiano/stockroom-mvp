# Stockroom

Compact inventory: products, SKUs, stock in and out, and the history behind every number. An independent portfolio project: a short, working demo application, not a commercial product.

**Live demo:** https://nastiano.github.io/stockroom-mvp/
Published with GitHub Pages; the latest deployment finished successfully on 2026-12-15. Data mode of the published demo: Demo data in the visitor's browser (Supabase-ready).

## Purpose

Shows stock that can only change through recorded movements, a rule enforced by the database rather than the interface.

## Key features

- Products with SKU, name, category and minimum stock.
- Stock in / stock out movements with notes; exits larger than the stock are refused.
- Movement history for all products or one product.
- Low-stock warnings, search, category filter and a "low stock only" view.
- CSV export of the visible list (UTF-8 with BOM, opens cleanly in spreadsheet apps).
- English and Spanish.

## Screenshot

![Stockroom demo](docs/screenshot.webp)

## Technology stack

- React 19, TypeScript, Vite
- Tailwind CSS 4
- TanStack Query
- Supabase (PostgreSQL, Row Level Security, anonymous auth)

## Architecture overview

- Repository pattern with Supabase and local (`localStorage`) implementations, chosen at start-up.
- Stock is a derived value: a trigger applies each movement and refuses negative stock; clients cannot write the stock column.

## Requirements

- Node.js 22 or newer and npm
- For end-to-end tests: Playwright's Chromium (`npx playwright install chromium`)
- For database tests: PostgreSQL 16 server binaries

## Installation

```bash
git clone https://github.com/Nastiano/stockroom-mvp.git
cd stockroom-mvp
npm ci
```

## Local development

```bash
npm run dev          # http://localhost:5173/stockroom-mvp/
```

## Environment variables

| Variable | Required | Value |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | No | Supabase project URL. Leave empty for the local demo. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | No | Supabase **publishable** key (public by design). Never a secret or service-role key. |

Copy `.env.example` to `.env` for local development; `.env` files are git-ignored. On GitHub Pages, set both as repository **variables** (Settings → Secrets and variables → Actions → Variables), not secrets.

## Backend configuration

Supabase: PostgreSQL with Row Level Security and anonymous sign-ins. The app also runs without it (local demo mode).

## Database configuration

The schema lives in `supabase/migrations/20261215010000_stockroom.sql`. Tables are in the `public` schema with an app prefix, protected by Row Level Security (`owner_id = auth.uid()`); the signed-out `anon` role has no access.

Rules enforced by the database: SKU format and per-owner uniqueness, non-negative stock, quantity limits, stock updated only by a trigger from movements, movements append-only.

**Set up a Supabase project (optional):**

1. Run the migration file in the Supabase SQL Editor.
2. Enable **Anonymous sign-ins** (Authentication → Sign In / Providers).
3. Set the two environment variables and rebuild.

Each visitor then signs in anonymously and gets a private copy of the demo data.

`npm run db:test` applies the migration to a throwaway local PostgreSQL 16 cluster with a stand-in for `auth.uid()`, then checks isolation between two users, the rules above and that `anon` has no access. It needs the PostgreSQL server binaries (`initdb`, `pg_ctl`).

## Testing

```bash
npm run lint && npm run typecheck
npm test             # unit and component tests (Vitest)
npm run build && npm run test:e2e   # Playwright on desktop, tablet and phone
npm run db:test      # migration and RLS tests on a local PostgreSQL 16
```

The GitHub Actions workflow runs lint, type checks and unit tests before every deployment.

## Production build

```bash
npm run build        # output in dist/, base path /stockroom-mvp/
npm run preview
```

## Deployment

`.github/workflows/deploy.yml` builds and publishes to GitHub Pages on every push to `main` (Settings → Pages → Source: **GitHub Actions**). Routes use the URL hash, so refreshing any page works on Pages without a server.

## Known limitations

- The published demo runs in local mode until the Supabase project is set up.
- One location and one unit of measure per product.

## Future improvements

- Several warehouses
- Purchase orders and suppliers
- Barcode scanning on phones

## License

MIT, see [LICENSE](LICENSE). Third-party packages, fonts and icons keep their own licences: see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
