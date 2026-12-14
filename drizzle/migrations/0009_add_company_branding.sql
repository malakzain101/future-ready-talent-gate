ALTER TABLE public.companies
  ADD COLUMN logo_path text,
  ADD COLUMN description text;

CREATE POLICY "company reads own logos"
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'company-logos'
  AND (storage.foldername(name))[1] = (select auth.uid())::text
  AND (select public.has_role((select auth.uid()), 'company'))
);

CREATE POLICY "company uploads own logos"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'company-logos'
  AND (storage.foldername(name))[1] = (select auth.uid())::text
  AND (select public.has_role((select auth.uid()), 'company'))
);

CREATE POLICY "company updates own logos"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'company-logos'
  AND (storage.foldername(name))[1] = (select auth.uid())::text
  AND (select public.has_role((select auth.uid()), 'company'))
)
WITH CHECK (
  bucket_id = 'company-logos'
  AND (storage.foldername(name))[1] = (select auth.uid())::text
  AND (select public.has_role((select auth.uid()), 'company'))
);

CREATE POLICY "company deletes own logos"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'company-logos'
  AND (storage.foldername(name))[1] = (select auth.uid())::text
  AND (select public.has_role((select auth.uid()), 'company'))
);