-- Uy vazifalari: exams jadvalida kind = 'homework' (date — topshirish muddati, note — vazifa matni, scores[o'quvchi] = 1 —
-- bajardi). Huquqlar imtihon bilan bir xil (o'qituvchi — faqat o'z guruhida). Baho xabari uy vazifasiga yuborilmaydi
alter table public.exams add column if not exists kind text not null default 'exam';
alter table public.exams drop constraint if exists exams_kind_check;
alter table public.exams add constraint exams_kind_check check (kind in ('exam', 'homework'));
alter table public.exams add column if not exists note text not null default '';
alter table public.exams drop constraint if exists exams_note_check;
alter table public.exams add constraint exams_note_check check (char_length(note) <= 2000);

create or replace function public.outbox_grade() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_customer text;
  v_score jsonb;
begin
  if new.kind = 'homework' then
    return new;
  end if;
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
revoke execute on function public.outbox_grade() from public, anon, authenticated;
