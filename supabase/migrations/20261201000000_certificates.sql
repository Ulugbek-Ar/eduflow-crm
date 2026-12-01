-- Sertifikatni tekshirish: bulutda chop etilgan har sertifikat ro'yxatga yoziladi va 10 belgili kod oladi. Istalgan kishi
-- (ish beruvchi, OTM) saytda /verify?c=<kod> bilan haqiqiyligini tekshiradi — faqat sertifikatdagi ma'lumot ko'rinadi.
create table if not exists public.certificates (
  code text primary key check (code ~ '^[0-9A-F]{10}$'),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  customer_id text not null,
  student_name text not null check (char_length(student_name) between 1 and 120),
  course_name text not null default '' check (char_length(course_name) <= 160),
  group_name text not null default '' check (char_length(group_name) <= 160),
  start_date date,
  end_date date,
  issued_at timestamptz not null default now(),
  issued_by uuid,
  revoked boolean not null default false
);
create index if not exists certificates_org_idx on public.certificates (organization_id, customer_id);
alter table public.certificates enable row level security;
revoke all on public.certificates from public, anon, authenticated;

create or replace function public.issue_certificate(p_customer text, p_student text, p_course text, p_group text, p_start date, p_end date)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_code text;
begin
  if not public.has_permission('customers.edit') then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  if not exists (select 1 from public.customers where organization_id = public.current_org_id() and id = p_customer and deleted_at is null) then
    raise exception 'customer not found' using errcode = 'P0002';
  end if;
  loop
    v_code := upper(left(replace(gen_random_uuid()::text, '-', ''), 10));
    exit when not exists (select 1 from public.certificates where code = v_code);
  end loop;
  insert into public.certificates (code, organization_id, customer_id, student_name, course_name, group_name, start_date, end_date, issued_by)
  values (v_code, public.current_org_id(), p_customer, left(trim(p_student), 120), left(coalesce(p_course, ''), 160), left(coalesce(p_group, ''), 160),
          p_start, p_end, auth.uid());
  perform public.write_audit(public.current_org_id(), 'settings.update', format('Sertifikat %s: %s', v_code, left(trim(p_student), 80)), p_customer);
  return v_code;
end $$;

-- Ochiq tekshirish (kirishsiz): faqat sertifikatdagi ma'lumot
create or replace function public.verify_certificate(p_code text)
returns table (organization_name text, student_name text, course_name text, group_name text, start_date date, end_date date, issued_at timestamptz, revoked boolean)
language sql stable security definer set search_path = public as $$
  select o.name, c.student_name, c.course_name, c.group_name, c.start_date, c.end_date, c.issued_at, c.revoked
  from public.certificates c join public.organizations o on o.id = c.organization_id
  where c.code = upper(trim(p_code))
$$;

create or replace function public.revoke_certificate(p_code text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.has_permission('customers.edit') then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  update public.certificates set revoked = true where code = upper(trim(p_code)) and organization_id = public.current_org_id();
end $$;

revoke execute on function public.issue_certificate(text, text, text, text, date, date), public.revoke_certificate(text) from public, anon;
grant execute on function public.issue_certificate(text, text, text, text, date, date), public.revoke_certificate(text) to authenticated;
revoke execute on function public.verify_certificate(text) from public;
grant execute on function public.verify_certificate(text) to anon, authenticated;
