-- Run in Supabase → SQL Editor (whole script), then reload the app.
-- Adds hourly/daily billing per line item and tells PostgREST to refresh its schema cache.

alter table invoice_items
  add column if not exists rate_type text not null default 'hourly';

alter table invoice_items
  drop constraint if exists invoice_items_rate_type_check;

alter table invoice_items
  add constraint invoice_items_rate_type_check
  check (rate_type in ('hourly', 'daily'));

-- Refresh API schema cache (PostgREST). Fixes "Could not find the 'rate_type' column ... schema cache"
-- after the column exists but the API hasn't picked it up yet.
NOTIFY pgrst, 'reload schema';
