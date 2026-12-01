-- Ota-onalar veb-kabineti: markaz o'quvchi uchun maxfiy havola yaratadi (https://<sayt>/parent?t=<token>). Havola egasi
-- shu o'quvchining qarzi, davomati, baholari va jadvalini ko'radi (Edge Function "parent", faqat o'qish). Token — 32 bayt
-- tasodifiy (24 bayt); yangisi yaratilsa eskisi bekor bo'ladi. Faqat xodim (customers.edit) yaratadi va bekor qiladi
create table if not exists public.parent_links (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  customer_id text not null,
  token text not null unique,
  created_at timestamptz not null default now(),
  created_by uuid,
  primary key (organization_id, customer_id)
);
alter table public.parent_links enable row level security;
revoke all on public.parent_links from public, anon, authenticated;

create or replace function public.create_parent_link(p_customer text) returns text
language plpgsql security definer set search_path = public as $$
declare
  -- gen_random_uuid() — kriptografik tasodifiy (kengaytmasiz); ikkitasidan 48 ta hex belgi
  v_token text := left(replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''), 48);
begin
  if not public.has_permission('customers.edit') or not public.org_writable() then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  if not exists (select 1 from public.customers where organization_id = public.current_org_id() and id = p_customer and deleted_at is null) then
    raise exception 'customer not found' using errcode = 'P0002';
  end if;
  insert into public.parent_links (organization_id, customer_id, token, created_by)
  values (public.current_org_id(), p_customer, v_token, auth.uid())
  on conflict (organization_id, customer_id) do update set token = excluded.token, created_at = now(), created_by = excluded.created_by;
  perform public.write_audit(public.current_org_id(), 'settings.update', 'Ota-ona havolasi yaratildi', p_customer);
  return v_token;
end $$;

create or replace function public.revoke_parent_link(p_customer text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.has_permission('customers.edit') then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  delete from public.parent_links where organization_id = public.current_org_id() and customer_id = p_customer;
end $$;

revoke execute on function public.create_parent_link(text), public.revoke_parent_link(text) from public, anon;
grant execute on function public.create_parent_link(text), public.revoke_parent_link(text) to authenticated;
