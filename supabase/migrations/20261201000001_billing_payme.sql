-- Obunani Payme orqali avtomatik to'lash: markaz administratori Sozlamalar -> Tarif'da "Payme orqali to'lash" bosadi —
-- buyurtma (billing_requests, method = 'payme') yaratiladi, Payme sahifasiga o'tadi. Platformaning Payme kassasi
-- (Edge Function "billing-payme", kalit — BILLING_PAYME_KEY) to'lovni tasdiqlasa tarif o'rnatiladi va muddat uzayadi;
-- to'lov qaytarilsa (Payme bekor qilsa) — muddat qaytariladi. Narx serverda hisoblanadi (ilova yuborgan summa emas).

alter table public.billing_requests add column if not exists amount bigint not null default 0;

-- Tarif narxi (so'm/oy) — src/constants/plans.ts bilan bir xil
create or replace function public.plan_price(p_plan public.plan_id) returns bigint
language sql immutable set search_path = public as $$
  select case p_plan when 'standard' then 199000 when 'pro' then 399000 else 0 end::bigint
$$;

-- Buyurtma: oldingi to'lanmagan Payme buyurtmasi (tranzaksiyasiz) o'chiriladi. Qaytaradi: id va summa (tiyin)
create or replace function public.create_billing_order(p_plan public.plan_id, p_months integer)
returns table (id bigint, amount bigint) language plpgsql security definer set search_path = public as $$
declare
  v_id bigint;
  v_amount bigint := public.plan_price(p_plan) * p_months * 100;
  v_name text;
begin
  if not public.has_permission('settings.manage') then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  if p_plan = 'trial' or p_months not between 1 and 12 or v_amount <= 0 then
    raise exception 'invalid order' using errcode = '22023';
  end if;
  delete from public.billing_requests b
  where b.organization_id = public.current_org_id() and b.method = 'payme' and b.status = 'pending'
    and not exists (select 1 from public.billing_payme_tx t where t.order_id = b.id);
  select full_name into v_name from public.profiles where profiles.id = auth.uid();
  insert into public.billing_requests (organization_id, requested_by, requested_by_name, plan, months, method, note, amount)
  values (public.current_org_id(), auth.uid(), coalesce(v_name, ''), p_plan, p_months, 'payme', 'Payme', v_amount)
  returning billing_requests.id into v_id;
  return query select v_id, v_amount;
end $$;

create table if not exists public.billing_payme_tx (
  provider_id text primary key,
  num bigint generated always as identity unique,
  order_id bigint not null references public.billing_requests (id) on delete cascade,
  amount bigint not null,
  state smallint not null default 1 check (state in (1, 2, -1, -2)),
  create_time bigint not null,
  perform_time bigint,
  cancel_time bigint,
  reason integer,
  is_test boolean not null default false
);
alter table public.billing_payme_tx enable row level security;
revoke all on public.billing_payme_tx from public, anon, authenticated;

-- Tranzaksiya yaratish: bitta buyurtmaga bitta faol tranzaksiya (Payme talabi)
create or replace function public.billing_tx_create(p_provider_id text, p_order bigint, p_amount bigint, p_time bigint, p_is_test boolean default false)
returns setof public.billing_payme_tx language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.billing_payme_tx where order_id = p_order and state = 1 and provider_id <> p_provider_id) then
    raise exception 'order busy' using errcode = '55006';
  end if;
  insert into public.billing_payme_tx (provider_id, order_id, amount, create_time, is_test)
  values (p_provider_id, p_order, p_amount, p_time, p_is_test) on conflict (provider_id) do nothing;
  return query select * from public.billing_payme_tx where provider_id = p_provider_id;
end $$;

-- Bajarish: buyurtma tasdiqlanadi, tarif va muddat (bir marta). Sinov kaliti bilan — muddat o'zgarmaydi
create or replace function public.billing_tx_perform(p_provider_id text, p_time bigint)
returns setof public.billing_payme_tx language plpgsql security definer set search_path = public as $$
declare
  v_tx public.billing_payme_tx;
  v_req public.billing_requests;
begin
  select * into v_tx from public.billing_payme_tx where provider_id = p_provider_id for update;
  if found and v_tx.state = 1 then
    update public.billing_payme_tx set state = 2, perform_time = p_time where provider_id = p_provider_id;
    select * into v_req from public.billing_requests where id = v_tx.order_id for update;
    update public.billing_requests set status = 'confirmed', handled_at = now() where id = v_req.id;
    if not v_tx.is_test then
      update public.organizations set plan = v_req.plan,
        paid_until = greatest(coalesce(paid_until, now()), now()) + make_interval(months => v_req.months)
      where id = v_req.organization_id;
    end if;
  end if;
  return query select * from public.billing_payme_tx where provider_id = p_provider_id;
end $$;

-- Bekor qilish: bajarilmagan — -1; bajarilgan (qaytarildi) — -2 va muddat N oyga qisqaradi
create or replace function public.billing_tx_cancel(p_provider_id text, p_reason integer, p_time bigint)
returns setof public.billing_payme_tx language plpgsql security definer set search_path = public as $$
declare
  v_tx public.billing_payme_tx;
  v_req public.billing_requests;
begin
  select * into v_tx from public.billing_payme_tx where provider_id = p_provider_id for update;
  if found and v_tx.state > 0 then
    update public.billing_payme_tx set state = case when v_tx.state = 2 then -2 else -1 end, cancel_time = p_time, reason = p_reason
    where provider_id = p_provider_id;
    select * into v_req from public.billing_requests where id = v_tx.order_id for update;
    update public.billing_requests set status = 'rejected', handled_at = now() where id = v_req.id;
    if v_tx.state = 2 and not v_tx.is_test then
      update public.organizations set paid_until = paid_until - make_interval(months => v_req.months) where id = v_req.organization_id;
    end if;
  end if;
  return query select * from public.billing_payme_tx where provider_id = p_provider_id;
end $$;

revoke execute on function public.plan_price(public.plan_id), public.billing_tx_create(text, bigint, bigint, bigint, boolean),
  public.billing_tx_perform(text, bigint), public.billing_tx_cancel(text, integer, bigint) from public, anon, authenticated;
grant execute on function public.billing_tx_create(text, bigint, bigint, bigint, boolean), public.billing_tx_perform(text, bigint),
  public.billing_tx_cancel(text, integer, bigint) to service_role;
revoke execute on function public.create_billing_order(public.plan_id, integer) from public, anon;
grant execute on function public.create_billing_order(public.plan_id, integer) to authenticated;

-- Qo'lda to'lov so'rovi: tugallanmagan Payme buyurtmasi to'sqinlik qilmasin
create or replace function public.request_subscription_payment(p_plan public.plan_id, p_months integer, p_method text, p_note text default '')
returns bigint language plpgsql security definer set search_path = public as $$
declare
  v_id bigint;
  v_name text;
begin
  if not public.has_permission('settings.manage') then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  if exists (select 1 from public.billing_requests where organization_id = public.current_org_id() and status = 'pending' and method <> 'payme') then
    raise exception 'Avvalgi so''rov hali ko''rib chiqilmagan' using errcode = '23505';
  end if;
  select full_name into v_name from public.profiles where id = auth.uid();
  insert into public.billing_requests (organization_id, requested_by, requested_by_name, plan, months, method, note, amount)
  values (public.current_org_id(), auth.uid(), coalesce(v_name, ''), p_plan, p_months, p_method, left(coalesce(p_note, ''), 300),
          public.plan_price(p_plan) * p_months * 100)
  returning id into v_id;
  perform public.write_audit(public.current_org_id(), 'settings.update', format('Obuna to''lovi so''rovi: %s, %s oy', p_plan, p_months), v_id::text);
  return v_id;
end $$;
