create type public.app_role as enum ('company','student');
create table public.user_roles (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade not null, role app_role not null, unique(user_id, role));
grant select on public.user_roles to authenticated; grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "own roles" on public.user_roles for select to authenticated using (user_id = (select auth.uid()));
create or replace function public.has_role(_user_id uuid, _role app_role) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from public.user_roles where user_id=_user_id and role=_role) $$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create table public.companies (comp_id uuid primary key default gen_random_uuid(), user_id uuid unique references auth.users(id) on delete cascade, comp_name text not null default 'Company', industry text, web_url text, comp_email text, required_skills text, min_cv_score int not null default 80, created_at timestamptz not null default now());
grant select, update on public.companies to authenticated; grant all on public.companies to service_role;
alter table public.companies enable row level security;
create policy "read companies" on public.companies for select to authenticated using (true);
create policy "company updates own" on public.companies for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create table public.students (std_id uuid primary key references auth.users(id) on delete cascade, std_name text not null, date_of_birth date, std_uni text, skill text[] not null default '{}', email text not null, phone text[] not null default '{}', access_status text not null default 'Active', created_at timestamptz not null default now());
grant select, update on public.students to authenticated; grant all on public.students to service_role;
alter table public.students enable row level security;
create policy "read students" on public.students for select to authenticated using (std_id = (select auth.uid()) or (select public.has_role((select auth.uid()),'company')));
create policy "update own student" on public.students for update to authenticated using (std_id = (select auth.uid())) with check (std_id = (select auth.uid()));

create table public.tasks (task_id uuid primary key default gen_random_uuid(), title text not null, task_discrip text not null, category text not null, comp_id uuid not null references public.companies(comp_id) on delete cascade, created_at timestamptz not null default now());
create index on public.tasks(comp_id);
grant select, insert, update, delete on public.tasks to authenticated; grant all on public.tasks to service_role;
alter table public.tasks enable row level security;
create policy "read tasks" on public.tasks for select to authenticated using (true);
create policy "company insert tasks" on public.tasks for insert to authenticated with check ((select public.has_role((select auth.uid()),'company')));
create policy "company update tasks" on public.tasks for update to authenticated using ((select public.has_role((select auth.uid()),'company')));
create policy "company delete tasks" on public.tasks for delete to authenticated using ((select public.has_role((select auth.uid()),'company')));

create table public.applications (
  std_id uuid not null references public.students(std_id) on delete cascade,
  task_id uuid not null references public.tasks(task_id) on delete cascade,
  cv text, applied_at timestamptz not null default now(), application_status text not null default 'Pending',
  gpa numeric, gpa_scale numeric, course_source text, has_certificate boolean not null default false,
  volunteer_programs int not null default 0, english_level text, education_progress text,
  match_score int, screening_reason text,
  primary key (std_id, task_id));
create index on public.applications(task_id);
grant select, insert, update on public.applications to authenticated; grant all on public.applications to service_role;
alter table public.applications enable row level security;
create policy "read applications" on public.applications for select to authenticated using (std_id = (select auth.uid()) or (select public.has_role((select auth.uid()),'company')));
create policy "student applies" on public.applications for insert to authenticated with check (std_id = (select auth.uid()) and (select public.has_role((select auth.uid()),'student')));
create policy "company decides" on public.applications for update to authenticated using ((select public.has_role((select auth.uid()),'company')));

create or replace function public.screen_application() returns trigger language plpgsql set search_path = public as $$
declare edu int := 0; eng int := 0; vol int := 0; missing text[] := '{}'; norm numeric; total int;
begin
  if tg_op = 'UPDATE' then
    if not public.has_role(auth.uid(),'company') then raise exception 'not allowed'; end if;
    if new.application_status not in ('Accepted','Rejected') then raise exception 'invalid status'; end if;
    if old.application_status in ('Screened Out','Incomplete') and new.application_status = 'Accepted' then raise exception 'CV did not pass screening'; end if;
    new.std_id := old.std_id; new.task_id := old.task_id; new.match_score := old.match_score; new.screening_reason := old.screening_reason;
    new.gpa := old.gpa; new.gpa_scale := old.gpa_scale; new.course_source := old.course_source; new.has_certificate := old.has_certificate;
    new.volunteer_programs := old.volunteer_programs; new.english_level := old.english_level; new.education_progress := old.education_progress; new.cv := old.cv; new.applied_at := old.applied_at;
    return new;
  end if;
  new.applied_at := now();
  if new.gpa is null then missing := missing || 'GPA'; end if;
  if new.course_source is null then missing := missing || 'Software course'; end if;
  if new.english_level is null then missing := missing || 'English level'; end if;
  if new.education_progress is null then missing := missing || 'Education progress'; end if;
  if array_length(missing,1) > 0 then
    new.application_status := 'Incomplete'; new.match_score := 0;
    new.screening_reason := 'Missing required information: ' || array_to_string(missing, ', '); return new;
  end if;
  if coalesce(new.gpa_scale,4) <> 4 then
    if new.gpa_scale = 5 then norm := new.gpa * 4 / 5; elsif new.gpa_scale = 100 then norm := new.gpa * 4 / 100;
    else new.application_status := 'Incomplete'; new.match_score := 0; new.screening_reason := 'Scale mismatch: please give your GPA on a 4.0 scale'; return new; end if;
  else norm := new.gpa; end if;
  if norm <= 2.0 then new.application_status := 'Screened Out'; new.match_score := 0; new.screening_reason := 'GPA must be above 2.0 (4.0 scale) — mandatory'; return new; end if;
  if new.course_source = 'none' then new.application_status := 'Screened Out'; new.match_score := 0; new.screening_reason := 'A related software course is mandatory'; return new; end if;
  if new.course_source = 'outside' and not new.has_certificate then new.application_status := 'Screened Out'; new.match_score := 0; new.screening_reason := 'A software course taken outside college needs a certificate'; return new; end if;
  eng := case new.english_level when 'A1' then 5 when 'A2' then 15 when 'B1' then 30 when 'B2' then 30 when 'C1' then 30 when 'C2' then 30 else 0 end;
  vol := case when new.volunteer_programs >= 1 then 25 else 0 end;
  edu := case new.education_progress when 'year1' then 15 when 'year2' then 25 when 'year3' then 35 when 'year4' then 45 when 'graduate' then 45 else 0 end;
  total := eng + vol + edu; new.match_score := total;
  new.screening_reason := format('English %s/30, Volunteering %s/25, Education progress %s/45', eng, vol, edu);
  if total >= 80 then new.application_status := 'Pending'; else new.application_status := 'Screened Out'; new.screening_reason := new.screening_reason || ' — below 80%'; end if;
  return new;
end $$;
create trigger screen_application before insert or update on public.applications for each row execute function public.screen_application();

create table public.submissions (std_id uuid not null, task_id uuid not null, sol_link text not null, submitted_at timestamptz not null default now(), primary key (std_id, task_id), foreign key (std_id, task_id) references public.applications(std_id, task_id) on delete cascade);
grant select, insert on public.submissions to authenticated; grant all on public.submissions to service_role;
alter table public.submissions enable row level security;
create policy "read submissions" on public.submissions for select to authenticated using (std_id = (select auth.uid()) or (select public.has_role((select auth.uid()),'company')));
create policy "submit after accepted" on public.submissions for insert to authenticated with check (std_id = (select auth.uid()) and exists (select 1 from public.applications a where a.std_id = submissions.std_id and a.task_id = submissions.task_id and a.application_status = 'Accepted'));

create table public.evaluations (std_id uuid not null, task_id uuid not null, grade numeric not null check (grade >= 0 and grade <= 100), comment text, evaluated_at timestamptz not null default now(), primary key (std_id, task_id), foreign key (std_id, task_id) references public.submissions(std_id, task_id) on delete cascade);
grant select, insert, update on public.evaluations to authenticated; grant all on public.evaluations to service_role;
alter table public.evaluations enable row level security;
create policy "read evaluations" on public.evaluations for select to authenticated using (std_id = (select auth.uid()) or (select public.has_role((select auth.uid()),'company')));
create policy "company evaluates" on public.evaluations for insert to authenticated with check ((select public.has_role((select auth.uid()),'company')));
create policy "company re-evaluates" on public.evaluations for update to authenticated using ((select public.has_role((select auth.uid()),'company')));

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(new.raw_app_meta_data->>'is_company','') = 'true' then return new; end if;
  insert into public.students (std_id, std_name, date_of_birth, std_uni, email, phone, skill)
  values (new.id, coalesce(new.raw_user_meta_data->>'std_name',''), nullif(new.raw_user_meta_data->>'date_of_birth','')::date, new.raw_user_meta_data->>'std_uni', new.email,
    case when coalesce(new.raw_user_meta_data->>'phone','')='' then '{}' else array[new.raw_user_meta_data->>'phone'] end, '{}');
  insert into public.user_roles (user_id, role) values (new.id, 'student');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create policy "student uploads cv" on storage.objects for insert to authenticated with check (bucket_id='cvs' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "read cvs" on storage.objects for select to authenticated using (bucket_id='cvs' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.has_role((select auth.uid()),'company'))));