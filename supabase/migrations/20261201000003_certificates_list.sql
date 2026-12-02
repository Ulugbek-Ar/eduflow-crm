-- O'quvchi kartasida berilgan sertifikatlar ro'yxati (bekor qilish uchun)
create or replace function public.list_certificates(p_customer text)
returns table (code text, course_name text, group_name text, issued_at timestamptz, revoked boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_permission('customers.edit') then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  return query select c.code, c.course_name, c.group_name, c.issued_at, c.revoked from public.certificates c
    where c.organization_id = public.current_org_id() and c.customer_id = p_customer order by c.issued_at desc;
end $$;
revoke execute on function public.list_certificates(text) from public, anon;
grant execute on function public.list_certificates(text) to authenticated;
