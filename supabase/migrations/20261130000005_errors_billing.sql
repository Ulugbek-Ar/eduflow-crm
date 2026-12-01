-- 1) Xatolarni kuzatish: brauzerda yuz bergan xato (kirgan xodimda) serverga yoziladi, sotuvchi panelida ko'rinadi.
--    Bir xil xato bir xodimdan 10 daqiqada bir martadan ko'p yozilmaydi; 30 kundan eskilari o'chiriladi.
-- 2) Obuna to'lovi so'rovi: markaz administratori "To'lov qildim" deb yuboradi (muddati tugagan bo'lsa ham);
--    sotuvchi panelida tasdiqlanadi — tarif o'rnatiladi va muddat (hozirgi muddatdan yoki bugundan) uzaytiriladi.

create table if not exists public.client_errors (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  organization_id uuid references public.organizations (id) on delete cascade,
  user_id uuid,
  message text not null check (char_length(message) <= 500),
  stack text not null default '' check (char_length(stack) <= 4000),
  url text not null default '' check (char_length(url) <= 300),
  user_agent text not null default '' check (char_length(user_agent) <= 300),
  app_version text not null default '' check (char_length(app_version) <= 20)
);
create index if not exists client_errors_created_idx on public.client_errors (created_at desc);
alter table public.client_errors enable row level security;
revoke all on public.client_errors from public, anon, authenticated;

create or replace function public.report_client_error(p_message text, p_stack text default '', p_url text default '', p_user_agent text default '', p_version text default '')
returns void language plpgsql security definer set search_path = public as $$
declare
  v_message text := left(coalesce(p_message, ''), 500);
begin
  if auth.uid() is null or v_message = '' then
    return;
  end if;
  if exists (select 1 from public.client_errors where user_id = auth.uid() and message = v_message and created_at > now() - interval '10 minutes') then
    return;
  end if;
  insert into public.client_errors (organization_id, user_id, message, stack, url, user_agent, app_version)
  values (public.current_org_id(), auth.uid(), v_message, left(coalesce(p_stack, ''), 4000), left(coalesce(p_url, ''), 300),
          left(coalesce(p_user_agent, ''), 300), left(coalesce(p_version, ''), 20));
  delete from public.client_errors where created_at < now() - interval '30 days';
end $$;

create or replace function public.owner_list_errors(p_limit integer default 100)
returns table (id bigint, created_at timestamptz, organization_name text, message text, stack text, url text, user_agent text, app_version text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_platform_admin() then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  return query
    select e.id, e.created_at, coalesce(o.name, ''), e.message, e.stack, e.url, e.user_agent, e.app_version
    from public.client_errors e left join public.organizations o on o.id = e.organization_id
    order by e.created_at desc limit greatest(1, least(coalesce(p_limit, 100), 500));
end $$;

create table if not exists public.billing_requests (
  id bigint generated always as identity primary key,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  created_at timestamptz not null default now(),
  requested_by uuid,
  requested_by_name text not null default '',
  plan public.plan_id not null check (plan <> 'trial'),
  months integer not null check (months between 1 and 12),
  method text not null check (method in ('click', 'payme', 'transfer', 'cash')),
  note text not null default '' check (char_length(note) <= 300),
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'rejected')),
  handled_at timestamptz
);
create index if not exists billing_requests_org_idx on public.billing_requests (organization_id, created_at desc);
alter table public.billing_requests enable row level security;
revoke all on public.billing_requests from public, anon, authenticated;

-- Markaz administratori (settings.manage) — tarif muddati tugagan bo'lsa ham (org_writable tekshirilmaydi)
create or replace function public.request_subscription_payment(p_plan public.plan_id, p_months integer, p_method text, p_note text default '')
returns bigint language plpgsql security definer set search_path = public as $$
declare
  v_id bigint;
  v_name text;
begin
  if not public.has_permission('settings.manage') then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  if exists (select 1 from public.billing_requests where organization_id = public.current_org_id() and status = 'pending') then
    raise exception 'Avvalgi so''rov hali ko''rib chiqilmagan' using errcode = '23505';
  end if;
  select full_name into v_name from public.profiles where id = auth.uid();
  insert into public.billing_requests (organization_id, requested_by, requested_by_name, plan, months, method, note)
  values (public.current_org_id(), auth.uid(), coalesce(v_name, ''), p_plan, p_months, p_method, left(coalesce(p_note, ''), 300))
  returning id into v_id;
  perform public.write_audit(public.current_org_id(), 'settings.update', format('Obuna to''lovi so''rovi: %s, %s oy', p_plan, p_months), v_id::text);
  return v_id;
end $$;

create or replace function public.my_billing_requests()
returns table (id bigint, created_at timestamptz, plan public.plan_id, months integer, method text, status text, handled_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_permission('settings.manage') then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  return query select b.id, b.created_at, b.plan, b.months, b.method, b.status, b.handled_at
    from public.billing_requests b where b.organization_id = public.current_org_id() order by b.created_at desc limit 10;
end $$;

create or replace function public.owner_list_billing_requests()
returns table (id bigint, created_at timestamptz, organization_id uuid, organization_name text, requested_by_name text, plan public.plan_id,
               months integer, method text, note text, status text, paid_until timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_platform_admin() then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  return query
    select b.id, b.created_at, b.organization_id, o.name, b.requested_by_name, b.plan, b.months, b.method, b.note, b.status, o.paid_until
    from public.billing_requests b join public.organizations o on o.id = b.organization_id
    order by (b.status = 'pending') desc, b.created_at desc limit 200;
end $$;

-- Tasdiqlash: tarif o'rnatiladi, muddat max(bugun, hozirgi muddat) + N oy (bloklangan markaz holati o'zgarmaydi)
create or replace function public.owner_resolve_billing_request(p_id bigint, p_approve boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_req public.billing_requests;
begin
  if not public.is_platform_admin() then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  select * into v_req from public.billing_requests where id = p_id for update;
  if not found or v_req.status <> 'pending' then
    raise exception 'request not pending' using errcode = 'P0002';
  end if;
  update public.billing_requests set status = case when p_approve then 'confirmed' else 'rejected' end, handled_at = now() where id = p_id;
  if p_approve then
    update public.organizations set
      plan = v_req.plan,
      paid_until = greatest(coalesce(paid_until, now()), now()) + make_interval(months => v_req.months)
    where id = v_req.organization_id;
  end if;
end $$;

revoke execute on function public.report_client_error(text, text, text, text, text), public.owner_list_errors(integer),
  public.request_subscription_payment(public.plan_id, integer, text, text), public.my_billing_requests(),
  public.owner_list_billing_requests(), public.owner_resolve_billing_request(bigint, boolean) from public, anon;
grant execute on function public.report_client_error(text, text, text, text, text), public.owner_list_errors(integer),
  public.request_subscription_payment(public.plan_id, integer, text, text), public.my_billing_requests(),
  public.owner_list_billing_requests(), public.owner_resolve_billing_request(bigint, boolean) to authenticated;
