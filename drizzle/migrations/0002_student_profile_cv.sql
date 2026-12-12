ALTER TABLE public.students
 ADD COLUMN cv text, ADD COLUMN gpa numeric, ADD COLUMN gpa_scale numeric DEFAULT 4,
 ADD COLUMN course_source text, ADD COLUMN has_certificate boolean NOT NULL DEFAULT false,
 ADD COLUMN volunteer_programs integer NOT NULL DEFAULT 0, ADD COLUMN english_level text,
 ADD COLUMN education_progress text;