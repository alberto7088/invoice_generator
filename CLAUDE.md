# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # Start Vite dev server (HMR)
npm run build     # Production build → dist/
npm run preview   # Serve the production build locally
npm run lint      # ESLint
```

No test suite is configured.

## Environment

Requires a `.env` file (or `.env.local`) with:

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

## Architecture

React 19 SPA (Vite + React Router v6) backed entirely by Supabase (Postgres + Auth). There is no server-side code — all data access goes through the Supabase JS client.

### Path alias

`@/` maps to `src/` (configured in Vite). All imports use this alias.

### Auth flow

`useAuth` (`src/hooks/useAuth.js`) wraps `supabase.auth`. The `RequireAuth` component in `App.jsx` guards all routes except `/login`. Auth state is kept in component state via `onAuthStateChange`.

### Data layer — hooks

All Supabase queries live in three hooks under `src/hooks/`:

- `useInvoices` — full CRUD for invoices + their line items. Contains the `rate_type` feature-detection logic (see below).
- `useClients` — fetch / create clients.
- `useCompanySettings` — fetch the single `company_settings` row used for PDF generation.

No global state manager (no Redux, no Zustand). Each page component calls hooks directly, fetches on mount, and holds its own local state.

### Invoice lifecycle

Invoices have three statuses: `draft → confirmed → paid`.

- **Drafts** have a `DRAFT-<uuid>` placeholder in `invoice_number` and `sequence_number = null`.
- **Confirming** calls the Postgres function `confirm_invoice(p_inv_id)` (via `supabase.rpc`), which atomically assigns the next `INV-XXXXXX` number. The sequence is `max(sequence_number) + 1` across confirmed+paid rows — not a Postgres SERIAL.
- Ledger fields (`invoice_number`, `sequence_number`) must never be written by the client. `stripLedgerFields` in `useInvoices` enforces this on every update.

### `rate_type` column feature detection

`invoice_items.rate_type` was added as a migration (`supabase/add_invoice_item_rate_type.sql`). `useInvoices` detects at runtime whether the column exists using `localStorage` flags (`invoice_tracker_invoice_items_rate_type`) and falls back to omitting the column on `PGRST204` / "rate_type" errors. On first load of a session it re-probes to pick up migrations applied after last visit.

### PDF generation

`src/pdf/InvoicePdfDocument.jsx` uses `@react-pdf/renderer` to define an A4 PDF template. `src/pdf/downloadInvoicePdf.jsx` (and `InvoicePdfDownloadButton`) fetch the full invoice + company settings, then trigger a browser download. The PDF renders `rate_type` as "hours"/"days" in quantity cells.

### Supabase schema migrations

Raw SQL migration files live in `supabase/`. They are applied manually in the Supabase SQL Editor — there is no migration runner. After applying DDL changes, run `NOTIFY pgrst, 'reload schema';` to refresh PostgREST.

### UI components

`src/components/ui/` contains unstyled primitive wrappers (Button, Input, Card, etc.) built on Radix UI primitives with Tailwind. `cn()` from `src/lib/utils.js` is the standard utility for conditional class merging (`clsx` + `tailwind-merge`).
