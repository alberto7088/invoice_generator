-- Run in Supabase → SQL Editor. Per-invoice ISO 4217 currency (3 letters).

alter table invoices
  add column if not exists currency text not null default 'USD';

alter table invoices
  drop constraint if exists invoices_currency_check;

alter table invoices
  add constraint invoices_currency_check
  check (char_length(currency) = 3 and currency = upper(currency));

NOTIFY pgrst, 'reload schema';
