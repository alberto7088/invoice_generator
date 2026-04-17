-- Per-currency bank accounts for the company.
-- The PDF picks the account matching the invoice currency (falls back to GBP, then first).
-- UK accounts use sort_code + account_number; international accounts use IBAN + SWIFT/BIC.

create table public.company_bank_accounts (
  id              uuid primary key default gen_random_uuid(),
  currency        char(3) not null,
  account_name    text,           -- e.g. "Main GBP account"
  bank_name       text,
  bank_address    text,
  sort_code       text,           -- UK: 00-00-00
  account_number  text,           -- UK: 8-digit account number
  bank_iban       text,
  bank_swift      text,
  bic             text,
  sort_order      int not null default 0,
  created_at      timestamptz default now()
);

alter table public.company_bank_accounts enable row level security;

create policy "auth users can do everything"
  on public.company_bank_accounts
  for all
  using (auth.role() = 'authenticated');
