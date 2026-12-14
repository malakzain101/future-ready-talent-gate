CREATE OR REPLACE FUNCTION public.screen_application()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
declare s record;
begin
  if tg_op = 'UPDATE' then raise exception 'not allowed'; end if;
  select cv, cv_score, cv_reason, gpa, gpa_scale, course_source, has_certificate, volunteer_programs, english_level, education_progress, cv_status
    into s from public.students where std_id = new.std_id;
  if s is null or s.cv_status <> 'Accepted' then raise exception 'Your CV must pass before starting tasks'; end if;
  new.applied_at := now();
  new.cv := s.cv; new.gpa := s.gpa; new.gpa_scale := s.gpa_scale; new.course_source := s.course_source;
  new.has_certificate := s.has_certificate; new.volunteer_programs := s.volunteer_programs;
  new.english_level := s.english_level; new.education_progress := s.education_progress;
  new.match_score := s.cv_score; new.screening_reason := s.cv_reason;
  new.application_status := 'Accepted';
  return new;
end $function$;

ALTER TABLE public.applications DISABLE TRIGGER screen_application;
UPDATE public.applications a SET application_status = 'Accepted'
  WHERE a.application_status <> 'Accepted' AND public.cv_accepted(a.std_id);
ALTER TABLE public.applications ENABLE TRIGGER screen_application;

DROP POLICY IF EXISTS "company decides" ON public.applications;