revoke select on public.companies from authenticated;
grant select (comp_id, user_id, comp_name, industry, web_url, required_skills, min_cv_score, created_at) on public.companies to authenticated;
create or replace function public.get_my_company_email() returns text language sql stable security definer set search_path = public as $$ select comp_email from public.companies where user_id = auth.uid() $$;
revoke execute on function public.get_my_company_email() from public, anon;
grant execute on function public.get_my_company_email() to authenticated;