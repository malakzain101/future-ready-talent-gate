ALTER TABLE public.students ADD COLUMN IF NOT EXISTS eligibility_email_sent_at timestamptz;

CREATE OR REPLACE FUNCTION public.validate_student_dob() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.date_of_birth IS NOT NULL AND NEW.date_of_birth > (current_date - interval '18 years')::date THEN
    RAISE EXCEPTION 'Must be at least 18 years old to register.';
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.eligibility_email_sent_at IS DISTINCT FROM OLD.eligibility_email_sent_at AND current_setting('app.eligibility', true) IS DISTINCT FROM 'on' THEN
    NEW.eligibility_email_sent_at := OLD.eligibility_email_sent_at;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS validate_student_dob ON public.students;
CREATE TRIGGER validate_student_dob BEFORE INSERT OR UPDATE ON public.students FOR EACH ROW EXECUTE FUNCTION public.validate_student_dob();

CREATE OR REPLACE FUNCTION public.claim_eligibility() RETURNS timestamptz LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE passed int; ts timestamptz;
BEGIN
  SELECT count(DISTINCT task_id) INTO passed FROM evaluations WHERE std_id = auth.uid() AND grade >= 70;
  SELECT eligibility_email_sent_at INTO ts FROM students WHERE std_id = auth.uid();
  IF ts IS NULL AND passed >= 10 THEN
    PERFORM set_config('app.eligibility', 'on', true);
    UPDATE students SET eligibility_email_sent_at = now() WHERE std_id = auth.uid() RETURNING eligibility_email_sent_at INTO ts;
  END IF;
  RETURN ts;
END $$;
REVOKE EXECUTE ON FUNCTION public.claim_eligibility() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.claim_eligibility() TO authenticated;