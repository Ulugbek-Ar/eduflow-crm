-- Bulutda kunlik avtomatik zaxira: har kecha har markaz ma'lumotining to'liq nusxasi (o'chirilganlar — savatcha bilan).
-- Oxirgi 7 kun saqlanadi; ma'lumot o'zgarmagan kun yangi nusxa yozilmaydi (joy tejaladi). Administrator
-- (data.manage) Sozlamalar → Ma'lumotlar'da ro'yxatni ko'radi va JSON zaxira faylini yuklab oladi — keyin istalgan
-- vaqtda "Zaxiradan tiklash" bilan qaytaradi. Jadval to'g'ridan-to'g'ri ochiq emas: faqat quyidagi RPC'lar orqali

create table if not exists public.org_backups (
  id bigint generated always as identity primary key,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  created_at timestamptz not null default now(),
  checksum text not null,
  size_bytes integer not null,
  rows integer not null,
  data jsonb not null
);
create index if not exists org_backups_org_idx on public.org_backups (organization_id, created_at desc);
alter table public.org_backups enable row level security;
revoke all on public.org_backups from public, anon, authenticated;

-- Bitta markaz ma'lumoti (zaxira formati: jadval nomi -> qatorlar; ilova src/data/backups.ts da o'qiydi)
create or replace function public.org_backup_payload(p_org uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'format', 1,
    'settings', (select settings from public.organizations where id = p_org),
    'customers', coalesce((select jsonb_agg(to_jsonb(t) order by t.id) from public.customers t where t.organization_id = p_org), '[]'::jsonb),
    'transactions', coalesce((select jsonb_agg(to_jsonb(t) order by t.id) from public.transactions t where t.organization_id = p_org), '[]'::jsonb),
    'courses', coalesce((select jsonb_agg(to_jsonb(t) order by t.id) from public.courses t where t.organization_id = p_org), '[]'::jsonb),
    'teachers', coalesce((select jsonb_agg(to_jsonb(t) order by t.id) from public.teachers t where t.organization_id = p_org), '[]'::jsonb),
    'groups', coalesce((select jsonb_agg(to_jsonb(t) order by t.id) from public.groups t where t.organization_id = p_org), '[]'::jsonb),
    'enrollments', coalesce((select jsonb_agg(to_jsonb(t) order by t.id) from public.enrollments t where t.organization_id = p_org), '[]'::jsonb),
    'attendance', coalesce((select jsonb_agg(to_jsonb(t) order by t.id) from public.attendance t where t.organization_id = p_org), '[]'::jsonb),
    'lesson_exceptions', coalesce((select jsonb_agg(to_jsonb(t) order by t.id) from public.lesson_exceptions t where t.organization_id = p_org), '[]'::jsonb),
    'branches', coalesce((select jsonb_agg(to_jsonb(t) order by t.id) from public.branches t where t.organization_id = p_org), '[]'::jsonb)
  )
$$;

-- pg_cron har kecha chaqiradi (DEPLOY.md). Qaytaradi — yozilgan nusxalar soni
create or replace function public.create_daily_backups() returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_org uuid;
  v_data jsonb;
  v_sum text;
  v_written integer := 0;
begin
  for v_org in select id from public.organizations loop
    v_data := public.org_backup_payload(v_org);
    v_sum := md5(v_data::text);
    -- Oxirgi nusxa bilan bir xil — yozilmaydi
    if exists (select 1 from public.org_backups b where b.organization_id = v_org and b.checksum = v_sum
               and b.created_at = (select max(created_at) from public.org_backups where organization_id = v_org)) then
      continue;
    end if;
    insert into public.org_backups (organization_id, checksum, size_bytes, rows, data)
    values (v_org, v_sum, octet_length(v_data::text),
            (select coalesce(sum(jsonb_array_length(value)), 0)::integer from jsonb_each(v_data) where jsonb_typeof(value) = 'array'),
            v_data);
    v_written := v_written + 1;
  end loop;
  delete from public.org_backups where created_at < now() - interval '7 days';
  return v_written;
end $$;

-- Ro'yxat (ma'lumotsiz) — faqat o'z markazi va data.manage
create or replace function public.list_backups()
returns table (id bigint, created_at timestamptz, size_bytes integer, rows integer)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_permission('data.manage') then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  return query select b.id, b.created_at, b.size_bytes, b.rows from public.org_backups b
    where b.organization_id = public.current_org_id() order by b.created_at desc;
end $$;

-- Yuklab olish jurnalga yoziladi (shuning uchun volatile)
create or replace function public.backup_data(p_id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_data jsonb;
begin
  if not public.has_permission('data.manage') then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  select data into v_data from public.org_backups where id = p_id and organization_id = public.current_org_id();
  if v_data is null then
    raise exception 'backup not found' using errcode = 'P0002';
  end if;
  perform public.write_audit(public.current_org_id(), 'data.backup', 'Kunlik zaxira yuklab olindi', p_id::text);
  return v_data;
end $$;

revoke execute on function public.org_backup_payload(uuid), public.create_daily_backups() from public, anon, authenticated;
revoke execute on function public.list_backups(), public.backup_data(bigint) from public, anon;
grant execute on function public.list_backups(), public.backup_data(bigint) to authenticated;

-- pg_cron yoqilgan bo'lsa — darhol rejalashtiriladi (03:30 Toshkent = 22:30 UTC); bo'lmasa DEPLOY.md dagi buyruq
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    execute $q$select cron.unschedule(jobid) from cron.job where jobname = 'eduflow-kunlik-zaxira'$q$;
    execute $q$select cron.schedule('eduflow-kunlik-zaxira', '30 22 * * *', 'select public.create_daily_backups()')$q$;
  end if;
end $$;
