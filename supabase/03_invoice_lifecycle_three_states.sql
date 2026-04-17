-- Three invoice states: draft → confirmed → paid.
-- Official numbers (INV-000001) only on confirm; sequence is max(confirmed)+1, not per-row SERIAL.
-- Run once in Supabase SQL Editor, then NOTIFY reloads the API schema.

-- --- Status values ----------------------------------------------------------
alter table invoices drop constraint if exists invoices_status_check;

update invoices
set status = 'confirmed'
where status in ('sent', 'overdue');

alter table invoices
  add constraint invoices_status_check
  check (status in ('draft', 'confirmed', 'paid'));

-- --- sequence_number: manual on confirm only, nullable for drafts ----------
alter table invoices alter column sequence_number drop default;

do $$
declare
  seqreg text;
begin
  select pg_get_serial_sequence('public.invoices', 'sequence_number') into seqreg;
  if seqreg is not null then
    execute format('alter sequence %s owned by none', seqreg);
    execute format('drop sequence if exists %s', seqreg);
  end if;
end $$;

alter table invoices alter column sequence_number drop not null;

update invoices
set sequence_number = null
where status = 'draft';

-- Ensure draft rows have a stable unique placeholder (not INV-*).
update invoices
set invoice_number = 'DRAFT-' || id::text
where status = 'draft'
  and (invoice_number is null or invoice_number not like 'DRAFT-%');

-- --- Atomic confirm: next number = max among confirmed only ----------------
create or replace function public.confirm_invoice(p_inv_id uuid)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_next int;
  v_num text;
begin
  -- Serialize all confirms so two users never read the same "next" number.
  perform pg_advisory_xact_lock(582011447);

  perform 1
  from invoices
  where id = p_inv_id and status = 'draft'
  for update;
  if not found then
    raise exception 'Invoice not found or not in draft' using errcode = 'P0001';
  end if;

  -- Numbering applies to the ledger (confirmed and paid). Drafts stay out.
  select coalesce(max(sequence_number), 0) + 1
  into v_next
  from invoices
  where status in ('confirmed', 'paid');

  v_num := 'INV-' || lpad(v_next::text, 6, '0');

  update invoices
  set
    sequence_number = v_next,
    invoice_number = v_num,
    status = 'confirmed',
    updated_at = now()
  where id = p_inv_id;

  return jsonb_build_object(
    'id', p_inv_id,
    'sequence_number', v_next,
    'invoice_number', v_num
  );
end;
$$;

revoke all on function public.confirm_invoice(uuid) from public;
grant execute on function public.confirm_invoice(uuid) to authenticated;
grant execute on function public.confirm_invoice(uuid) to service_role;

notify pgrst, 'reload schema';
