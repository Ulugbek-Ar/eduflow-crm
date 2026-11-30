-- Realtime: boshqa xodimlar o'zgarishlari ilovada darhol ko'rinadi (avval faqat 1,5 daqiqalik yangilash).
-- Supabase Realtime RLS bo'yicha ishlaydi — xodim faqat o'zi SELECT qila oladigan qatorlar haqida xabar oladi.
-- Qattiq o'chiriladigan jadvallar (davomat, bekor qilingan darslar, filiallar) — REPLICA IDENTITY FULL: o'chirish
-- xabarida organization_id bo'lsin (ilova boshqa markaz qatorini e'tiborsiz qoldiradi: src/data/supabase.ts remoteChange)
do $$
declare
  t text;
begin
  -- Oddiy PostgreSQL'da (lokal RLS testlari) Supabase publikatsiyasi yo'q
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    raise notice 'supabase_realtime publikatsiyasi yo''q — o''tkazib yuborildi';
    return;
  end if;
  foreach t in array array['organizations', 'customers', 'transactions', 'courses', 'teachers', 'groups', 'enrollments', 'attendance', 'lesson_exceptions', 'branches'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

alter table public.attendance replica identity full;
alter table public.lesson_exceptions replica identity full;
alter table public.branches replica identity full;
