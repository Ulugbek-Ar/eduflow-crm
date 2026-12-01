-- Push-bildirishnomalar: xodim telefoni/kompyuteri obunasi (Web Push). Server (Edge Function'lar) muhim hodisada
-- yuboradi: onlayn to'lov tushdi (Payme/Click) — to'lovlarni ko'radigan xodimlarga. Obuna faqat egasiga tegishli
create table if not exists public.push_subscriptions (
  endpoint text primary key check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  user_id uuid not null,
  organization_id uuid not null references public.organizations (id) on delete cascade,
  p256dh text not null check (char_length(p256dh) between 40 and 200),
  auth text not null check (char_length(auth) between 10 and 100),
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_org_idx on public.push_subscriptions (organization_id);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from public, anon, authenticated;

create or replace function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.current_org_id() is null then
    raise exception 'not a member' using errcode = '42501';
  end if;
  insert into public.push_subscriptions (endpoint, user_id, organization_id, p256dh, auth)
  values (p_endpoint, auth.uid(), public.current_org_id(), p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = excluded.user_id, organization_id = excluded.organization_id,
    p256dh = excluded.p256dh, auth = excluded.auth, created_at = now();
end $$;

create or replace function public.delete_push_subscription(p_endpoint text) returns void
language sql security definer set search_path = public as $$
  delete from public.push_subscriptions where endpoint = p_endpoint and user_id = auth.uid()
$$;

revoke execute on function public.save_push_subscription(text, text, text), public.delete_push_subscription(text) from public, anon;
grant execute on function public.save_push_subscription(text, text, text), public.delete_push_subscription(text) to authenticated;
