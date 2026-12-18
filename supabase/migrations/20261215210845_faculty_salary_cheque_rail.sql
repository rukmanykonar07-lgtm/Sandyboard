alter table public.faculty_salary_payments drop constraint if exists faculty_salary_payments_bank_rail_check;
alter table public.faculty_salary_payments add constraint faculty_salary_payments_bank_rail_check check (bank_rail is null or bank_rail in ('NEFT', 'IMPS', 'RTGS', 'CHEQUE', 'OTHER'));
