-- Give assessment results an explicit syllabus unit and add a parent-safe fee ledger.
-- Amounts are stored in the currency's minor unit (paise for INR), never floats.

create unique index syllabus_units_id_scope_key
  on public.syllabus_units (id, organization_id, batch_id, subject_id);

alter table public.assessments
  add column syllabus_unit_id uuid;

alter table public.assessments
  add constraint assessments_syllabus_unit_scope_fkey
  foreign key (syllabus_unit_id, organization_id, batch_id, subject_id)
  references public.syllabus_units (id, organization_id, batch_id, subject_id)
  on delete restrict;

create index assessments_syllabus_unit_idx
  on public.assessments (organization_id, syllabus_unit_id, assessment_date desc)
  where syllabus_unit_id is not null;

create table public.fee_invoices (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  learner_id uuid not null,
  invoice_number text not null check (char_length(trim(invoice_number)) between 1 and 40),
  title text not null check (char_length(trim(title)) between 1 and 160),
  amount_due_minor bigint not null check (amount_due_minor > 0),
  currency text not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  period_start date not null,
  period_end date not null,
  due_date date not null,
  note text check (note is null or char_length(note) <= 1000),
  published_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check (period_end >= period_start),
  foreign key (learner_id, organization_id)
    references public.learners (id, organization_id) on delete cascade,
  unique (organization_id, invoice_number),
  unique (id, organization_id, learner_id)
);

create index fee_invoices_learner_due_idx
  on public.fee_invoices (organization_id, learner_id, due_date desc)
  where published_at is not null;

create table public.fee_payment_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  learner_id uuid not null,
  invoice_id uuid not null,
  event_kind text not null check (event_kind in ('charge', 'refund')),
  status text not null check (status in ('pending', 'settled', 'failed')),
  method text not null check (method in ('upi', 'cash', 'bank_transfer')),
  amount_minor bigint not null check (amount_minor > 0),
  currency text not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  provider_reference text,
  receipt_number text,
  occurred_at timestamptz,
  recorded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check (status <> 'settled' or occurred_at is not null),
  foreign key (invoice_id, organization_id, learner_id)
    references public.fee_invoices (id, organization_id, learner_id) on delete restrict
);

create unique index fee_payment_events_provider_reference_idx
  on public.fee_payment_events (organization_id, provider_reference)
  where provider_reference is not null;
create index fee_payment_events_invoice_time_idx
  on public.fee_payment_events (invoice_id, occurred_at desc);

create table public.fee_extension_requests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  learner_id uuid not null,
  invoice_id uuid not null,
  guardian_user_id uuid not null references public.profiles (id) on delete cascade,
  requested_due_date date not null,
  note text check (note is null or char_length(note) <= 500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'declined')),
  review_note text check (review_note is null or char_length(review_note) <= 500),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  check ((status = 'pending' and reviewed_by is null and reviewed_at is null) or (status <> 'pending' and reviewed_by is not null and reviewed_at is not null)),
  foreign key (invoice_id, organization_id, learner_id)
    references public.fee_invoices (id, organization_id, learner_id) on delete cascade
);

create unique index fee_extension_requests_one_pending_idx
  on public.fee_extension_requests (invoice_id, guardian_user_id)
  where status = 'pending';
create index fee_extension_requests_admin_queue_idx
  on public.fee_extension_requests (organization_id, status, created_at desc);

create trigger fee_invoices_audit
  after insert or update or delete on public.fee_invoices
  for each row execute function private.audit_sensitive_change();
create trigger fee_payment_events_audit
  after insert or update or delete on public.fee_payment_events
  for each row execute function private.audit_sensitive_change();
create trigger fee_extension_requests_audit
  after insert or update or delete on public.fee_extension_requests
  for each row execute function private.audit_sensitive_change();

alter table public.fee_invoices enable row level security;
alter table public.fee_payment_events enable row level security;
alter table public.fee_extension_requests enable row level security;

create policy fee_invoices_read_linked_guardian_or_admin
  on public.fee_invoices for select to authenticated
  using (
    exists (
      select 1 from public.organization_memberships m
      where m.organization_id = fee_invoices.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
    or (
      published_at is not null
      and exists (
        select 1 from public.guardian_links gl
        where gl.organization_id = fee_invoices.organization_id
          and gl.learner_id = fee_invoices.learner_id
          and gl.guardian_user_id = (select auth.uid())
      )
    )
  );

create policy fee_payment_events_read_linked_guardian_or_admin
  on public.fee_payment_events for select to authenticated
  using (
    exists (
      select 1 from public.organization_memberships m
      where m.organization_id = fee_payment_events.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
    or exists (
      select 1 from public.fee_invoices i
      join public.guardian_links gl
        on gl.organization_id = i.organization_id and gl.learner_id = i.learner_id
      where i.id = fee_payment_events.invoice_id
        and i.organization_id = fee_payment_events.organization_id
        and i.learner_id = fee_payment_events.learner_id
        and i.published_at is not null
        and gl.guardian_user_id = (select auth.uid())
    )
  );

create policy fee_extension_requests_read_guardian_or_admin
  on public.fee_extension_requests for select to authenticated
  using (
    guardian_user_id = (select auth.uid())
    or exists (
      select 1 from public.organization_memberships m
      where m.organization_id = fee_extension_requests.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
  );

create policy fee_extension_requests_insert_linked_guardian
  on public.fee_extension_requests for insert to authenticated
  with check (
    guardian_user_id = (select auth.uid())
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and exists (
      select 1 from public.fee_invoices i
      join public.guardian_links gl
        on gl.organization_id = i.organization_id and gl.learner_id = i.learner_id
      where i.id = fee_extension_requests.invoice_id
        and i.organization_id = fee_extension_requests.organization_id
        and i.learner_id = fee_extension_requests.learner_id
        and i.published_at is not null
        and fee_extension_requests.requested_due_date > i.due_date
        and gl.guardian_user_id = (select auth.uid())
        and i.amount_due_minor > coalesce((
          select sum(case when p.event_kind = 'refund' then -p.amount_minor else p.amount_minor end)
          from public.fee_payment_events p
          where p.invoice_id = i.id and p.status = 'settled'
        ), 0)
    )
  );

create policy fee_extension_requests_review_admin
  on public.fee_extension_requests for update to authenticated
  using (
    status = 'pending'
    and exists (
      select 1 from public.organization_memberships m
      where m.organization_id = fee_extension_requests.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
  )
  with check (
    status in ('approved', 'declined')
    and reviewed_by = (select auth.uid())
    and reviewed_at is not null
    and exists (
      select 1 from public.organization_memberships m
      where m.organization_id = fee_extension_requests.organization_id
        and m.user_id = (select auth.uid()) and m.role = 'admin'
    )
  );

grant select on public.fee_invoices to authenticated;
grant select on public.fee_payment_events to authenticated;
grant select, insert, update on public.fee_extension_requests to authenticated;
