ALTER TABLE public.students ADD COLUMN avatar_path text;
ALTER TABLE public.tasks ADD COLUMN requirements text NOT NULL DEFAULT '';
ALTER TABLE public.applications ADD COLUMN opened_at timestamptz;
ALTER TABLE public.submissions ADD COLUMN solution_summary text NOT NULL DEFAULT '';
ALTER TABLE public.evaluations ADD COLUMN requirement_results jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.evaluations ADD COLUMN evaluation_source text NOT NULL DEFAULT 'Company';

CREATE POLICY "avatar read own or company"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'avatars'
  AND (
    (storage.foldername(name))[1] = (select auth.uid())::text
    OR (select public.has_role((select auth.uid()), 'company'))
  )
);
CREATE POLICY "avatar insert own"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "avatar update own"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (select auth.uid())::text)
WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (select auth.uid())::text);
CREATE POLICY "avatar delete own"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = (select auth.uid())::text);