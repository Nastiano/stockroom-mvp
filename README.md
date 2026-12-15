# Stockroom — inventory demo

Project 02 of [Ignacio Hormazabal's portfolio](https://nastiano.github.io/work/stockroom/). A short, working demo: it is not a commercial product and holds only sample data.

## What it does

- Products with SKU, name, category and a minimum stock level
- Stock in / stock out movements with notes; exits larger than the current stock are refused
- Movement history for all products or for one product
- Low-stock warnings, search, category filter and a "low stock only" view
- CSV export of the visible list (UTF-8 with BOM, opens cleanly in Excel)
- English and Spanish interface

## Data modes

| Mode | When | Where data lives |
| --- | --- | --- |
| Live database | `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are set | Supabase Postgres, one private workspace per anonymous visitor (row-level security) |
| Local demo | variables empty | this browser's `localStorage` |

The badge in the header says which mode is active.

### Supabase setup

1. Run `supabase/migrations/20261215010000_stockroom.sql` in the SQL Editor.
2. Enable **Anonymous sign-ins** under Authentication → Providers.
3. Set the two variables (repository **variables**, not secrets, for GitHub Pages). Only the publishable key belongs in the frontend; never a secret or service-role key.

Database rules enforced server-side: SKU format and per-owner uniqueness, non-negative stock, quantity limits, stock updated only by a trigger from movements, movements append-only, every row scoped to `auth.uid()`.

## Development

```bash
npm ci
npm run dev          # http://localhost:4175
npm run lint && npm run typecheck
npm test             # unit + component tests (Vitest)
npm run test:e2e     # Playwright: desktop, tablet, phone
npm run db:test      # migration + RLS tests on a local PostgreSQL 16
```

Stack: React 19, TypeScript, Vite, Tailwind CSS 4, TanStack Query, supabase-js.

## Licence

MIT — see [LICENSE](LICENSE). Demo data and illustrations in this repository are invented.
