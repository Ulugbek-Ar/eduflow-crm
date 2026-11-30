-- B-01 (to'ldiruvchi): 20261123000003_revoke_internal_rpc.sql ro'yxatdagi funksiyalarni yopgan; qolgan funksiyalar hali ham
-- PUBLIC orqali (demak, kirmagan foydalanuvchi — anon — uchun ham) ochiq edi: PostgreSQL har yangi funksiyani standart
-- holda PUBLIC'ga beradi, init'dagi "revoke ... from anon" buni yopmasdi. Endi: anon va PUBLIC hech qaysi funksiyani
-- chaqira olmaydi; authenticated va service_role uchun avval ochiq bo'lganlar aniq saqlanadi (ilova o'zgarmaydi);
-- trigger funksiyalari to'g'ridan-to'g'ri chaqirilmaydi; keyingi funksiyalar ham avtomatik PUBLIC'ga ochilmaydi.

-- ===== B-01 =====
do $$
declare
  f record;
  public_can boolean;
begin
  for f in
    select p.oid, p.oid::regprocedure as sig, p.proacl, p.prorettype
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.prokind = 'f'
      -- Kengaytmalar (pgcrypto va h.k.) funksiyalariga tegilmaydi
      and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
  loop
    public_can := f.proacl is null
      or exists (select 1 from aclexplode(f.proacl) a where a.grantee = 0 and a.privilege_type = 'EXECUTE');
    -- Avval PUBLIC orqali ochiq bo'lgan bo'lsa — ilova (authenticated) va server (service_role) uchun aniq saqlanadi
    if public_can then
      execute format('grant execute on function %s to authenticated, service_role', f.sig);
    end if;
    execute format('revoke execute on function %s from public, anon', f.sig);
    -- Trigger funksiyalari faqat trigger orqali ishlaydi
    if f.prorettype = 'trigger'::regtype then
      execute format('revoke execute on function %s from authenticated', f.sig);
    end if;
  end loop;
end $$;

-- Jurnalga yozish faqat ichki (SECURITY DEFINER funksiyalar, triggerlar). Ilova hodisalari — log_event (o'z markazi)
revoke execute on function public.write_audit(uuid, text, text, text) from public, anon, authenticated;

-- Keyin yaratiladigan funksiyalar ham avtomatik PUBLIC'ga ochilmasin
alter default privileges in schema public revoke execute on functions from public;
alter default privileges in schema public grant execute on functions to authenticated, service_role;
