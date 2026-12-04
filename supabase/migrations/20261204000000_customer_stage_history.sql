-- Mijoz va tarixi bitta yozuvda: ikkalasi bir tranzaksiyada saqlanadi, bir xil RLS bilan o'qiladi.
alter table public.customers add column stage_history jsonb not null default '[]';

create function public.record_customer_stage_history() returns trigger
language plpgsql set search_path = public as $$
declare
  history jsonb := '[]';
  changes jsonb := coalesce(new.stage_history, '[]'::jsonb);
  entry jsonb;
  last_stage text;
  actor_id uuid := auth.uid();
  actor_name text;
begin
  if tg_op = 'UPDATE' then
    history := old.stage_history;
    last_stage := old.status;
    if changes = history then changes := '[]'; end if;
  end if;

  if jsonb_typeof(changes) <> 'array' then raise exception 'Invalid stage changes'; end if;
  if changes = '[]' and (tg_op = 'INSERT' or last_stage = new.status) then
    new.stage_history := history;
    return new;
  end if;

  select full_name into actor_name from public.profiles where id = actor_id and organization_id = new.organization_id;
  if changes = '[]' then
    -- Eski klient yoki oddiy SQL ham haqiqiy o'tishni qayd qiladi.
    changes := jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'from', last_stage, 'to', new.status, 'at', clock_timestamp()));
  end if;

  -- Offline navbatda bir nechta o'tish bo'lishi mumkin. Qayta yuborilgan id tarixni takrorlamaydi.
  for entry in select value from jsonb_array_elements(changes) loop
    if history @> jsonb_build_array(jsonb_build_object('id', entry->>'id')) then continue; end if;
    if coalesce(length(entry->>'id'), 0) not between 1 and 100
       or coalesce(entry->>'from', '') not in ('new','contacted','thinking','paid','cancelled')
       or coalesce(entry->>'to', '') not in ('new','contacted','thinking','paid','cancelled')
       or entry->>'from' = entry->>'to' or entry->>'at' is null or not isfinite((entry->>'at')::timestamptz)
       or (last_stage is not null and entry->>'from' <> last_stage) then
      raise exception 'Invalid customer stage transition';
    end if;
    last_stage := entry->>'to';
    history := history || jsonb_build_array(jsonb_build_object(
      'id', entry->>'id', 'from', entry->>'from', 'to', last_stage, 'at', (entry->>'at')::timestamptz,
      'userId', actor_id, 'userName', coalesce(actor_name, '')
    ));
  end loop;
  if last_stage is distinct from new.status then raise exception 'Customer stage does not match history'; end if;
  new.stage_history := history;
  return new;
end $$;

create trigger customers_stage_history before insert or update of status, stage_history on public.customers
for each row execute function public.record_customer_stage_history();
