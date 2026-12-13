ALTER TABLE public.students ADD COLUMN username text;

UPDATE public.students
SET username = 'student_' || substr(replace(std_id::text, '-', ''), 1, 12)
WHERE username IS NULL;

ALTER TABLE public.students
  ADD CONSTRAINT students_username_format
  CHECK (username IS NULL OR username ~ '^[a-z0-9_]{3,30}$');

CREATE UNIQUE INDEX students_username_unique_idx
  ON public.students (lower(username))
  WHERE username IS NOT NULL;

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF coalesce(new.raw_app_meta_data->>'is_company','') = 'true' THEN RETURN new; END IF;
  INSERT INTO public.students (std_id, std_name, username, date_of_birth, std_uni, email, phone, skill)
  VALUES (
    new.id,
    coalesce(new.raw_user_meta_data->>'std_name',''),
    coalesce(nullif(lower(trim(new.raw_user_meta_data->>'username')), ''), 'student_' || substr(replace(new.id::text, '-', ''), 1, 12)),
    nullif(new.raw_user_meta_data->>'date_of_birth','')::date,
    new.raw_user_meta_data->>'std_uni',
    new.email,
    CASE WHEN coalesce(new.raw_user_meta_data->>'phone','')='' THEN '{}' ELSE array[new.raw_user_meta_data->>'phone'] END,
    '{}'
  );
  INSERT INTO public.user_roles (user_id, role) VALUES (new.id, 'student');
  RETURN new;
END $$;