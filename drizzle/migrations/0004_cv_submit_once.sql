CREATE OR REPLACE FUNCTION public.lock_student_cv() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
begin
  if old.cv_status <> 'Not submitted' then
    if (new.cv, new.gpa, new.gpa_scale, new.course_source, new.has_certificate, new.volunteer_programs, new.english_level, new.education_progress)
       is distinct from (old.cv, old.gpa, old.gpa_scale, old.course_source, old.has_certificate, old.volunteer_programs, old.english_level, old.education_progress) then
      raise exception 'Your CV has already been submitted and evaluated';
    end if;
    new.cv_status := old.cv_status; new.cv_score := old.cv_score; new.cv_reason := old.cv_reason;
    return new;
  end if;
  return public_screen_passthrough(new);
end $$;
