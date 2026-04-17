-- Optional Companies House / company registration number for clients (shown on invoice PDFs).
alter table public.clients
  add column if not exists company_number text;

comment on column public.clients.company_number is 'Client company registration number (optional; e.g. UK Companies House).';
