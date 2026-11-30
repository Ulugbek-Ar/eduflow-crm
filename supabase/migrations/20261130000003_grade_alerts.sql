-- Baho qo'yilganda ota-onaga xabar (bot ulangan va o'quvchiga ota-ona bog'langan bo'lsa). Cron (outbox) yuboradi;
-- yuborishdan oldin ball hali o'sha ekanini tekshiradi (o'qituvchi tuzatgan bo'lsa — eskisi yuborilmaydi).
-- Sozlama: organizations.settings.botGradeAlerts (standart — yoqilgan)
alter table public.notification_outbox drop constraint if exists notification_outbox_kind_check;
alter table public.notification_outbox add constraint notification_outbox_kind_check check (kind in ('absence', 'payment', 'grade'));

create or replace function public.outbox_grade() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_customer text;
  v_score jsonb;
begin
  -- Yangi qo'yilgan yoki o'zgargan ballar (olib tashlangani — xabarsiz)
  for v_customer, v_score in select key, value from jsonb_each(new.scores) loop
    if tg_op = 'UPDATE' and (old.scores -> v_customer) is not distinct from v_score then
      continue;
    end if;
    if public.outbox_wanted(new.organization_id, v_customer) then
      insert into public.notification_outbox (organization_id, customer_id, kind, payload)
      values (new.organization_id, v_customer, 'grade',
              jsonb_build_object('exam_id', new.id, 'group_id', new.group_id, 'title', new.title, 'date', new.date,
                                 'score', v_score, 'max_score', new.max_score));
    end if;
  end loop;
  return new;
end $$;

drop trigger if exists exams_outbox on public.exams;
create trigger exams_outbox after insert or update of scores on public.exams
  for each row execute function public.outbox_grade();
revoke execute on function public.outbox_grade() from public, anon, authenticated;
