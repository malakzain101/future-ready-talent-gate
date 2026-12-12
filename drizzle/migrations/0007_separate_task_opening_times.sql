CREATE TABLE public.task_openings (
  std_id uuid NOT NULL,
  task_id uuid NOT NULL,
  opened_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (std_id, task_id),
  FOREIGN KEY (std_id, task_id) REFERENCES public.applications(std_id, task_id) ON DELETE CASCADE
);
GRANT SELECT, INSERT ON public.task_openings TO authenticated;
GRANT ALL ON public.task_openings TO service_role;
ALTER TABLE public.task_openings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read task openings" ON public.task_openings FOR SELECT TO authenticated
USING (std_id = (select auth.uid()) OR (select public.has_role((select auth.uid()), 'company')));
CREATE POLICY "student opens accepted task" ON public.task_openings FOR INSERT TO authenticated
WITH CHECK (
  std_id = (select auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.applications a
    WHERE a.std_id = task_openings.std_id AND a.task_id = task_openings.task_id AND a.application_status = 'Accepted'
  )
);
COMMENT ON COLUMN public.applications.opened_at IS 'DEPRECATED: replaced by public.task_openings.opened_at';