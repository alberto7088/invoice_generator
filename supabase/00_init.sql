-- Initial schema for invoice-tracker.
-- Run once in Supabase SQL Editor before any other migrations.

-- ── clients ───────────────────────────────────────────────────────────────────
create table clients (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  email      text,
  address    text,
  vat_number text,
  country    text,
  created_at timestamptz default now()
);

-- ── invoices ──────────────────────────────────────────────────────────────────
create table invoices (
  id               uuid primary key default gen_random_uuid(),
  invoice_number   text unique not null,
  sequence_number  serial,
  client_id        uuid references clients(id),
  title            text,
  period           text,
  issue_date       date not null default current_date,
  due_date         date,
  status           text not null default 'draft'
                     check (status in ('draft', 'sent', 'paid', 'overdue')),
  notes            text,
  tax_rate         numeric(5,2) default 0,
  created_at       timestamptz default now(),
  updated_at       timestamptz default now()
);

-- ── invoice_items ─────────────────────────────────────────────────────────────
create table invoice_items (
  id          uuid primary key default gen_random_uuid(),
  invoice_id  uuid references invoices(id) on delete cascade,
  description text not null,
  quantity    numeric(10,2) not null default 1,
  unit_price  numeric(10,2) not null,
  total       numeric(10,2) generated always as (quantity * unit_price) stored,
  sort_order  int default 0
);

-- ── company_settings (single row) ─────────────────────────────────────────────
create table company_settings (
  id         uuid primary key default gen_random_uuid(),
  name       text,
  address    text,
  vat_number text,
  email      text,
  bank_name  text,
  bank_iban  text,
  bank_swift text,
  logo_url   text
);

-- ── RLS ───────────────────────────────────────────────────────────────────────
alter table clients          enable row level security;
alter table invoices         enable row level security;
alter table invoice_items    enable row level security;
alter table company_settings enable row level security;

create policy "auth users can do everything" on clients          for all using (auth.role() = 'authenticated');
create policy "auth users can do everything" on invoices         for all using (auth.role() = 'authenticated');
create policy "auth users can do everything" on invoice_items    for all using (auth.role() = 'authenticated');
create policy "auth users can do everything" on company_settings for all using (auth.role() = 'authenticated');
