CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$ select _user_id = auth.uid() and exists (select 1 from public.user_roles where user_id=_user_id and role=_role) $$;

CREATE OR REPLACE FUNCTION public.cv_accepted(_uid uuid)
 RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$ select _uid = auth.uid() and exists (select 1 from public.students where std_id = _uid and cv_status = 'Accepted') $$;

REVOKE SELECT ON public.companies FROM anon, authenticated;
GRANT SELECT (comp_id, user_id, comp_name, industry, web_url, required_skills, min_cv_score, created_at, logo_path, description) ON public.companies TO authenticated;