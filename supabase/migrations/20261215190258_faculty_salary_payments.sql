create table public.faculty_salary_payments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  teacher_user_id uuid not null references public.profiles(id),
  period_start date not null,
  period_end date not null,
  amount_minor bigint not null check (amount_minor > 0),
  method text not null check (method in ('upi', 'cash', 'bank_transfer')),
  bank_rail text check (bank_rail is null or bank_rail in ('NEFT', 'IMPS', 'RTGS', 'OTHER')),
  reference text check (reference is null or char_length(reference) <= 120),
  status text not null default 'recorded' check (status in ('recorded', 'void')),
  receipt_number text not null unique,
  paid_at timestamptz not null default now(),
  recorded_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  check (period_end >= period_start),
  check ((method = 'bank_transfer' and bank_rail is not null) or (method <> 'bank_transfer' and bank_rail is null))
);
create index faculty_salary_payments_org_paid_idx on public.faculty_salary_payments (organization_id, paid_at desc);
create index faculty_salary_payments_teacher_period_idx on public.faculty_salary_payments (teacher_user_id, period_start desc);
alter table public.faculty_salary_payments enable row level security;
create policy faculty_salary_payments_admin_read on public.faculty_salary_payments for select to authenticated using (exists (select 1 from public.organization_memberships m where m.organization_id = faculty_salary_payments.organization_id and m.user_id = auth.uid() and m.role = 'admin'));
create policy faculty_salary_payments_admin_insert on public.faculty_salary_payments for insert to authenticated with check (recorded_by = auth.uid() and exists (select 1 from public.organization_memberships m where m.organization_id = faculty_salary_payments.organization_id and m.user_id = auth.uid() and m.role = 'admin'));
create policy faculty_salary_payments_admin_update on public.faculty_salary_payments for update to authenticated using (exists (select 1 from public.organization_memberships m where m.organization_id = faculty_salary_payments.organization_id and m.user_id = auth.uid() and m.role = 'admin')) with check (exists (select 1 from public.organization_memberships m where m.organization_id = faculty_salary_payments.organization_id and m.user_id = auth.uid() and m.role = 'admin'));
grant select, insert, update on public.faculty_salary_payments to authenticated;
