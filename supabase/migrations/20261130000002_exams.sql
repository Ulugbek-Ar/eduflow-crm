-- v13: imtihonlar va baholar. Bitta imtihon — bitta qator, ballar jsonb ichida (o'quvchi id -> ball).
-- Huquqlar davomat bilan bir xil: ko'rish — attendance.view, yozish — attendance.mark; o'qituvchi (va filialga
-- cheklangan xodim) faqat o'zi ko'radigan guruhlarda (sees_group)
create table if not exists public.exams (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  id text not null,
  group_id text not null,
  title text not null check (char_length(title) between 1 and 120),
  date date not null,
  max_score numeric not null check (max_score > 0 and max_score <= 1000),
  scores jsonb not null default '{}'::jsonb check (jsonb_typeof(scores) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz,
  primary key (organization_id, id),
  foreign key (organization_id, group_id) references public.groups (organization_id, id) on delete cascade
);
create index if not exists exams_group_idx on public.exams (organization_id, group_id, date);

-- Ballar: son va 0 … max_score oralig'ida (ilova ham tekshiradi — bu server himoyasi)
create or replace function public.exam_scores_valid(p_scores jsonb, p_max numeric) returns boolean
language sql immutable set search_path = public as $$
  select not exists (
    select 1 from jsonb_each(p_scores) s
    where jsonb_typeof(s.value) <> 'number' or (s.value)::numeric < 0 or (s.value)::numeric > p_max
  )
$$;
alter table public.exams drop constraint if exists exams_scores_valid;
alter table public.exams add constraint exams_scores_valid check (public.exam_scores_valid(scores, max_score));

drop trigger if exists exams_touch on public.exams;
create trigger exams_touch before insert or update on public.exams for each row execute function public.touch_updated_at();

alter table public.exams enable row level security;
revoke all on public.exams from anon;
grant select, insert, update, delete on public.exams to authenticated;

drop policy if exists exams_select on public.exams;
create policy exams_select on public.exams for select
  using (organization_id = public.current_org_id() and public.has_permission('attendance.view') and public.sees_group(group_id));
drop policy if exists exams_insert on public.exams;
create policy exams_insert on public.exams for insert
  with check (organization_id = public.current_org_id() and public.has_permission('attendance.mark') and public.org_writable() and public.sees_group(group_id));
drop policy if exists exams_update on public.exams;
create policy exams_update on public.exams for update
  using (organization_id = public.current_org_id() and public.has_permission('attendance.mark') and public.org_writable() and public.sees_group(group_id))
  with check (organization_id = public.current_org_id() and public.sees_group(group_id));
drop policy if exists exams_delete on public.exams;
create policy exams_delete on public.exams for delete
  using (organization_id = public.current_org_id() and public.has_permission('attendance.mark') and public.org_writable() and public.sees_group(group_id));

revoke execute on function public.exam_scores_valid(jsonb, numeric) from public, anon;

-- Realtime (o'chirish xabarida organization_id bo'lsin)
alter table public.exams replica identity full;
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'exams') then
    alter publication supabase_realtime add table public.exams;
  end if;
end $$;

-- Kunlik zaxirada imtihonlar ham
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
    'branches', coalesce((select jsonb_agg(to_jsonb(t) order by t.id) from public.branches t where t.organization_id = p_org), '[]'::jsonb),
    'exams', coalesce((select jsonb_agg(to_jsonb(t) order by t.id) from public.exams t where t.organization_id = p_org), '[]'::jsonb)
  )
$$;
revoke execute on function public.org_backup_payload(uuid) from public, anon, authenticated;
