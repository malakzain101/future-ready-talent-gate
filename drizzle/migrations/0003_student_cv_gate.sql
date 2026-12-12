ALTER TABLE public.students ADD COLUMN cv_status text NOT NULL DEFAULT 'Not submitted', ADD COLUMN cv_score integer, ADD COLUMN cv_reason text;

CREATE OR REPLACE FUNCTION public.screen_student_cv() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
declare edu int; eng int; vol int; missing text[] := '{}'; norm numeric; total int;
begin
  if new.cv is null then new.cv_status := 'Not submitted'; new.cv_score := null; new.cv_reason := null; return new; end if;
  if new.gpa is null then missing := missing || 'GPA'; end if;
  if new.course_source is null then missing := missing || 'Software course'; end if;
  if new.english_level is null then missing := missing || 'English level'; end if;
  if new.education_progress is null then missing := missing || 'Education progress'; end if;
  if array_length(missing,1) > 0 then new.cv_status := 'Incomplete'; new.cv_score := 0; new.cv_reason := 'Missing required information: ' || array_to_string(missing, ', '); return new; end if;
  if coalesce(new.gpa_scale,4) = 4 then norm := new.gpa;
  elsif new.gpa_scale = 5 then norm := new.gpa * 4 / 5; elsif new.gpa_scale = 100 then norm := new.gpa * 4 / 100;
  else new.cv_status := 'Incomplete'; new.cv_score := 0; new.cv_reason := 'Scale mismatch: please give your GPA on a 4.0 scale'; return new; end if;
  if norm <= 2.0 then new.cv_status := 'Rejected'; new.cv_score := 0; new.cv_reason := 'GPA must be above 2.0 (4.0 scale) — mandatory'; return new; end if;
  if new.course_source = 'none' then new.cv_status := 'Rejected'; new.cv_score := 0; new.cv_reason := 'A related software course is mandatory'; return new; end if;
  if new.course_source = 'outside' and not new.has_certificate then new.cv_status := 'Rejected'; new.cv_score := 0; new.cv_reason := 'A software course taken outside college needs a certificate'; return new; end if;
  eng := case when new.english_level in ('B1','B2','C1','C2') then 30 when new.english_level = 'A2' then 15 when new.english_level = 'A1' then 5 else 0 end;
  vol := case when new.volunteer_programs >= 1 then 25 else 0 end;
  edu := case new.education_progress when 'year1' then 15 when 'year2' then 25 when 'year3' then 35 when 'year4' then 45 when 'graduate' then 45 else 0 end;
  total := eng + vol + edu; new.cv_score := total;
  new.cv_reason := format('English %s/30, Volunteering %s/25, Education progress %s/45', eng, vol, edu);
  if total >= 80 then new.cv_status := 'Accepted'; else new.cv_status := 'Rejected'; new.cv_reason := new.cv_reason || ' — below 80%'; end if;
  return new;
end $$;

CREATE TRIGGER students_screen_cv BEFORE INSERT OR UPDATE ON public.students FOR EACH ROW EXECUTE FUNCTION public.screen_student_cv();

CREATE OR REPLACE FUNCTION public.cv_accepted(_uid uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  select exists (select 1 from public.students where std_id = _uid and cv_status = 'Accepted') $$;
REVOKE EXECUTE ON FUNCTION public.cv_accepted(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.cv_accepted(uuid) TO authenticated, service_role;

DROP POLICY "read tasks" ON public.tasks;
CREATE POLICY "read tasks" ON public.tasks FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'company')) OR (select public.cv_accepted((select auth.uid()))));

DROP POLICY "student applies" ON public.applications;
CREATE POLICY "student applies" ON public.applications FOR INSERT TO authenticated WITH CHECK (std_id = (select auth.uid()) AND (select public.has_role((select auth.uid()), 'student')) AND (select public.cv_accepted((select auth.uid()))));