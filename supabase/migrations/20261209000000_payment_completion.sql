-- Bir xil provayder xabarlari parallel kelganda faqat holatni o'zgartirgan so'rov push yuboradi.
create function public.pay_tx_complete(p_org uuid, p_provider text, p_provider_id text, p_time bigint,
  p_label text, p_split jsonb default null, p_decline boolean default false)
returns table (payment jsonb, changed boolean)
language plpgsql security definer set search_path = '' as $$
declare
  tx public.payment_transactions;
begin
  select * into tx from public.payment_transactions
    where organization_id = p_org and provider = p_provider and provider_id = p_provider_id for update;
  if not found then return; end if;

  changed := tx.state = 1;
  if changed then
    if p_decline then
      select * into strict tx from public.pay_tx_cancel(p_org, p_provider, p_provider_id, p_time, null::smallint, p_label);
    else
      select * into strict tx from public.pay_tx_perform(p_org, p_provider, p_provider_id, p_time, p_label, p_split);
    end if;
  end if;
  payment := to_jsonb(tx);
  return next;
end $$;

revoke all on function public.pay_tx_complete(uuid, text, text, bigint, text, jsonb, boolean) from public, anon, authenticated;
grant execute on function public.pay_tx_complete(uuid, text, text, bigint, text, jsonb, boolean) to service_role;
