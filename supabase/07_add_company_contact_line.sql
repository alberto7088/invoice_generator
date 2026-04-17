-- Free-text contact line shown under the company name on PDF invoices.
-- The user controls exactly what appears (e.g. "Tel: +44 7700 900123" or "billing@co.com").

alter table public.company_settings
  add column if not exists contact_line text;
