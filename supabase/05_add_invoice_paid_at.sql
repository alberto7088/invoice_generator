-- Explicit payment date, set by the user when marking an invoice as paid.
-- Falls back to updated_at for invoices paid before this migration.

alter table invoices
  add column if not exists paid_at date;
