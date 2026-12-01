-- Bulutda davomat, bekor qilingan dars, imtihon va baholar ham amallar jurnaliga yoziladi (avval faqat lokal rejimda).
-- Bu jadvallarda server audit trigger'i yo'q (har katak uchun alohida yozuv jurnalni to'ldirib yuborardi) — ilova bitta
-- amalga bitta yozuv yuboradi. Yozuv har doim kirgan xodim nomidan va faqat o'z markaziga (write_audit)
create or replace function public.log_event(p_action text, p_summary text default '', p_entity text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if public.current_org_id() is null then
    raise exception 'not a member' using errcode = '42501';
  end if;
  if p_action not in ('auth.login', 'auth.logout', 'auth.password', 'data.export', 'data.backup', 'data.import', 'session.revoke',
                      'settings.update', 'reminder.sent', 'import.run', 'import.undo',
                      'attendance.mark', 'lesson.cancel', 'lesson.restore', 'exam.save', 'exam.delete', 'grade.set') then
    raise exception 'action not allowed: %', p_action using errcode = '22023';
  end if;
  perform public.write_audit(public.current_org_id(), p_action, p_summary, p_entity);
end $$;
