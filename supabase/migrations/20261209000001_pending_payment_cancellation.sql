-- 12 soatlik muddat tugaganda faqat kutilayotgan to'lovni bekor qilish mumkin.
create function public.pay_tx_cancel_pending(p_org uuid, p_provider text, p_provider_id text, p_time bigint, p_reason smallint, p_label text)
returns setof public.payment_transactions
language plpgsql security definer set search_path = '' as $$
declare
  tx public.payment_transactions;
begin
  select * into tx from public.payment_transactions
    where organization_id = p_org and provider = p_provider and provider_id = p_provider_id for update;
  if not found then return; end if;
  if tx.state = 1 then
    select * into strict tx from public.pay_tx_cancel(p_org, p_provider, p_provider_id, p_time, p_reason, p_label);
  end if;
  return next tx;
end $$;

create function public.billing_tx_cancel_pending(p_provider_id text, p_reason integer, p_time bigint)
returns setof public.billing_payme_tx
language plpgsql security definer set search_path = '' as $$
declare
  tx public.billing_payme_tx;
begin
  select * into tx from public.billing_payme_tx where provider_id = p_provider_id for update;
  if not found then return; end if;
  if tx.state = 1 then
    select * into strict tx from public.billing_tx_cancel(p_provider_id, p_reason, p_time);
  end if;
  return next tx;
end $$;

revoke all on function public.pay_tx_cancel_pending(uuid, text, text, bigint, smallint, text),
  public.billing_tx_cancel_pending(text, integer, bigint) from public, anon, authenticated;
grant execute on function public.pay_tx_cancel_pending(uuid, text, text, bigint, smallint, text),
  public.billing_tx_cancel_pending(text, integer, bigint) to service_role;
