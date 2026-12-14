import { TASK_CATEGORIES } from "@/lib/categories";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { ArrowRight, Clock3, FileCheck2, FilePlus2, ListChecks } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { formatDateTime, readRequirementResults } from "@/lib/evaluation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { StatusBadge } from "@/components/StatusBadge";
import { StudentAvatar } from "@/components/StudentAvatar";
import { CompanyLogo } from "@/components/CompanyLogo";

export const Route = createFileRoute("/_authenticated/company")({
  validateSearch: (search): { tab?: string } => ({ tab: typeof search["tab"] === "string" ? search["tab"] : "home" }),
  beforeLoad: async ({ context }) => {
    const { data } = await supabase.from("user_roles").select("role").eq("user_id", context.user.id);
    if (!data?.some((r) => r.role === "company")) throw redirect({ to: "/student" });
  },
  head: () => ({ meta: [{ title: "Company workspace — Microtask" }, { name: "description", content: "Publish tasks, review applications and evaluate submissions." }, { property: "og:title", content: "Microtask company workspace" }, { property: "og:description", content: "Manage tasks, applicants and submitted solutions." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: CompanyPage,
});

const err = (e: unknown) => toast.error(e instanceof Error ? e.message : "Something went wrong");

type Company = { comp_id: string; user_id: string | null; comp_name: string; industry: string | null; web_url: string | null; comp_email: string | null; required_skills: string | null; logo_path: string | null; description: string | null };

function CompanyPage() {
  const { user } = Route.useRouteContext();
  const { tab } = Route.useSearch();
  const navigate = useNavigate();
  const { data: company } = useQuery({ queryKey: ["company", user.id], queryFn: async () => {
    const { data } = await supabase.from("companies").select("comp_id, user_id, comp_name, industry, web_url, required_skills, logo_path, description").eq("user_id", user.id).single();
    if (!data) return null;
    const { data: email } = await supabase.rpc("get_my_company_email");
    return { ...data, comp_email: email ?? null };
  } });
  if (!company) return null;
  return (
    <Tabs value={tab ?? "home"} onValueChange={(value) => navigate({ to: "/company", search: { tab: value } })}>
      <TabsContent value="home"><CompanyHome company={company} /></TabsContent>
      <TabsContent value="tasks"><TasksTab compId={company.comp_id} /></TabsContent>
      <TabsContent value="apps"><AppsTab /></TabsContent>
      <TabsContent value="subs"><SubsTab /></TabsContent>
      <TabsContent value="profile"><CompanyProfile key={company.comp_id} c={company} uid={user.id} /></TabsContent>
    </Tabs>
  );
}

function CompanyHome({ company }: { company: Company }) {
  const navigate = useNavigate();
  const { data: metrics = { tasks: 0, pending: 0, submissions: 0 } } = useQuery({
    queryKey: ["company-metrics", company.comp_id],
    queryFn: async () => {
      const [tasks, pending, submissions] = await Promise.all([
        supabase.from("tasks").select("task_id", { count: "exact", head: true }).eq("comp_id", company.comp_id),
        supabase.from("applications").select("task_id", { count: "exact", head: true }).eq("application_status", "Pending"),
        supabase.from("submissions").select("task_id", { count: "exact", head: true }),
      ]);
      const error = tasks.error ?? pending.error ?? submissions.error;
      if (error) throw error;
      return { tasks: tasks.count ?? 0, pending: pending.count ?? 0, submissions: submissions.count ?? 0 };
    },
  });

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-2xl border bg-card/95 shadow-sm backdrop-blur-sm">
        <div className="flex flex-col gap-6 p-6 sm:p-8 md:flex-row md:items-center">
          <CompanyLogo path={company.logo_path} name={company.comp_name} className="size-24 rounded-2xl border shadow-sm" />
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">Microtask · Company workspace</p>
            <h1 className="mt-2 font-display text-3xl sm:text-4xl">Welcome back, {company.comp_name}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">Publish meaningful tasks, review student applications, and follow every submitted solution from one warm, simple workspace.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 border-t bg-muted/70 px-6 py-4 sm:px-8">
          <Button onClick={() => navigate({ to: "/company", search: { tab: "tasks" } })}><FilePlus2 className="size-4" />Publish New Task</Button>
          <Button variant="outline" onClick={() => navigate({ to: "/company", search: { tab: "apps" } })}>Review Applications<ArrowRight className="size-4" /></Button>
        </div>
      </section>

      <section aria-label="Company summary" className="grid gap-4 sm:grid-cols-3">
        <MetricCard icon={<ListChecks className="size-5" />} label="Active Tasks" value={metrics.tasks} detail="Published opportunities" />
        <MetricCard icon={<Clock3 className="size-5" />} label="Pending Applications" value={metrics.pending} detail="Waiting for your review" />
        <MetricCard icon={<FileCheck2 className="size-5" />} label="Submitted Solutions" value={metrics.submissions} detail="Ready to evaluate" />
      </section>
    </div>
  );
}

function MetricCard({ icon, label, value, detail }: { icon: ReactNode; label: string; value: number; detail: string }) {
  return (
    <article className="rounded-xl border bg-card/95 p-5 shadow-sm backdrop-blur-sm">
      <div className="flex items-center justify-between gap-3"><p className="text-sm font-medium text-muted-foreground">{label}</p><span className="flex size-10 items-center justify-center rounded-full bg-secondary text-secondary-foreground">{icon}</span></div>
      <p className="mt-3 font-display text-4xl">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
    </article>
  );
}

type TaskDraft = { task_id?: string; title: string; task_discrip: string; category: string; requirements: string };

function TasksTab({ compId }: { compId: string }) {
  const qc = useQueryClient();
  const empty: TaskDraft = { title: "", task_discrip: "", category: "", requirements: "" };
  const [d, setD] = useState<TaskDraft>(empty);
  const { data: tasks = [] } = useQuery({ queryKey: ["tasks"], queryFn: async () => (await supabase.from("tasks").select("*").order("created_at", { ascending: false })).data ?? [] });
  const save = useMutation({
    mutationFn: async () => {
      if (!d.title.trim() || !d.task_discrip.trim() || !d.category.trim()) throw new Error("Title, description and category are required");
      if (!d.requirements.split("\n").some((line) => line.trim())) throw new Error("Add at least one requirement for automatic evaluation");
      const row = { title: d.title.trim(), task_discrip: d.task_discrip.trim(), category: d.category.trim(), requirements: d.requirements.trim() };
      const { error } = d.task_id ? await supabase.from("tasks").update(row).eq("task_id", d.task_id) : await supabase.from("tasks").insert({ ...row, comp_id: compId });
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["tasks"] }); qc.invalidateQueries({ queryKey: ["company-metrics", compId] }); toast.success(d.task_id ? "Task updated" : "Task published"); setD(empty); },
    onError: err,
  });
  const del = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("tasks").delete().eq("task_id", id); if (error) throw error; },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["tasks"] }); qc.invalidateQueries({ queryKey: ["company-metrics", compId] }); toast.success("Task deleted"); },
    onError: err,
  });
  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.3fr]">
      <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="h-fit space-y-4 rounded-xl border bg-card/95 p-6 shadow-sm backdrop-blur-sm">
        <h2 className="font-display text-2xl">{d.task_id ? "Edit task" : "Publish a task"}</h2>
        <div className="space-y-1.5"><Label htmlFor="tt">Title</Label><Input id="tt" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} maxLength={150} /></div>
        <div className="space-y-1.5"><Label htmlFor="tc">Category</Label><select id="tc" className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm" value={d.category} onChange={(e) => setD({ ...d, category: e.target.value })}><option value="">Select…</option>{TASK_CATEGORIES.map((c) => <option key={c}>{c}</option>)}{d.category && !(TASK_CATEGORIES as readonly string[]).includes(d.category) && <option>{d.category}</option>}</select></div>
        <div className="space-y-1.5"><Label htmlFor="td">Description</Label><Textarea id="td" rows={5} value={d.task_discrip} onChange={(e) => setD({ ...d, task_discrip: e.target.value })} maxLength={3000} /></div>
        <div className="space-y-1.5"><Label htmlFor="tr">Requirements — one per line</Label><Textarea id="tr" rows={6} value={d.requirements} onChange={(e) => setD({ ...d, requirements: e.target.value })} maxLength={5000} placeholder={"Responsive on mobile and desktop\nAccessible form labels and keyboard navigation\nInput validation with clear error messages"} /><p className="text-xs text-muted-foreground">Solutions are evaluated automatically against each line. Pass mark: 70%.</p></div>
        <div className="flex gap-2"><Button type="submit" disabled={save.isPending}>{d.task_id ? "Save changes" : "Publish"}</Button>{d.task_id && <Button type="button" variant="outline" onClick={() => setD(empty)}>Cancel</Button>}</div>
      </form>
      <div className="space-y-3">
        {tasks.length === 0 && <p className="text-muted-foreground">No tasks yet.</p>}
        {tasks.map((t) => (
          <article key={t.task_id} className="rounded-xl border bg-card/95 p-5 shadow-sm backdrop-blur-sm">
            <div className="flex items-start justify-between gap-3"><h3 className="font-display text-lg">{t.title}</h3><Badge variant="secondary">{t.category}</Badge></div>
            <p className="mt-2 text-sm text-muted-foreground">{t.task_discrip}</p>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">{t.requirements.split("\n").filter(Boolean).map((r) => <li key={r}>{r}</li>)}</ul>
            <div className="mt-3 flex gap-2"><Button size="sm" variant="outline" onClick={() => setD(t)}>Edit</Button><Button size="sm" variant="destructive" onClick={() => confirm("Delete this task?") && del.mutate(t.task_id)}>Delete</Button></div>
          </article>
        ))}
      </div>
    </div>
  );
}

function AppsTab() {
  const qc = useQueryClient();
  const { data: apps = [] } = useQuery({ queryKey: ["all-apps"], queryFn: async () => (await supabase.from("applications").select("*, tasks(title), students(std_name, username, email, std_uni, avatar_path)").order("match_score", { ascending: false })).data ?? [] });
  const decide = useMutation({
    mutationFn: async (v: { std_id: string; task_id: string; status: "Accepted" | "Rejected" }) => {
      const { error } = await supabase.from("applications").update({ application_status: v.status }).eq("std_id", v.std_id).eq("task_id", v.task_id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["all-apps"] }); qc.invalidateQueries({ queryKey: ["company-metrics"] }); toast.success("Application updated"); },
    onError: err,
  });
  async function openCv(path: string | null) {
    if (!path) return;
    const { data } = await supabase.storage.from("cvs").createSignedUrl(path, 300);
    if (data) window.open(data.signedUrl, "_blank", "noopener");
  }
  if (apps.length === 0) return <p className="mt-8 text-muted-foreground">No applications yet.</p>;
  return <div className="mt-6 space-y-3">{apps.map((a) => {
    const passed = a.application_status !== "Screened Out" && a.application_status !== "Incomplete";
    return <article key={a.std_id + a.task_id} className="rounded-xl border bg-card/95 p-5 shadow-sm backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-2"><div className="flex min-w-0 items-center gap-3"><StudentAvatar path={a.students?.avatar_path} name={a.students?.std_name ?? "Student"} /><div><h3 className="font-display text-lg">{a.students?.std_name}</h3><p className="text-xs text-muted-foreground">{a.students?.username ? `@${a.students.username} · ` : ""}{a.students?.email} · {a.students?.std_uni} · {a.tasks?.title}</p></div></div><StatusBadge s={a.application_status} /></div>
      <p className="mt-2 text-sm"><span className="font-medium">CV score {a.match_score ?? 0}%</span> · <span className="text-muted-foreground">{a.screening_reason}</span></p>
      <p className="mt-1 text-xs text-muted-foreground">GPA {a.gpa}/{a.gpa_scale} · Course: {a.course_source}{a.course_source === "outside" && (a.has_certificate ? " (certified)" : " (no certificate)")} · Volunteer programs: {a.volunteer_programs} · English {a.english_level} · {a.education_progress}</p>
      <div className="mt-3 flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => openCv(a.cv)}>View CV</Button>{passed && a.application_status === "Pending" && <><Button size="sm" onClick={() => decide.mutate({ std_id: a.std_id, task_id: a.task_id, status: "Accepted" })}>Accept</Button><Button size="sm" variant="destructive" onClick={() => decide.mutate({ std_id: a.std_id, task_id: a.task_id, status: "Rejected" })}>Reject</Button></>}</div>
    </article>;
  })}</div>;
}

function SubsTab() {
  const { data: subs = [] } = useQuery({ queryKey: ["all-subs"], queryFn: async () => (await supabase.from("submissions").select("*, applications(tasks(title), students(std_name, username, avatar_path))").order("submitted_at", { ascending: false })).data ?? [] });
  const { data: evs = [] } = useQuery({ queryKey: ["all-evs"], queryFn: async () => (await supabase.from("evaluations").select("*")).data ?? [] });
  const { data: openings = [] } = useQuery({ queryKey: ["all-openings"], queryFn: async () => (await supabase.from("task_openings").select("*")).data ?? [] });
  if (subs.length === 0) return <p className="mt-8 text-muted-foreground">No submissions yet.</p>;
  return <div className="mt-6 space-y-3">{subs.map((s) => <SubCard key={s.std_id + s.task_id} s={s} openedAt={openings.find((o) => o.std_id === s.std_id && o.task_id === s.task_id)?.opened_at ?? null} ev={evs.find((e) => e.std_id === s.std_id && e.task_id === s.task_id)} />)}</div>;
}

function SubCard({ s, openedAt, ev }: { s: { std_id: string; task_id: string; sol_link: string; solution_summary: string; submitted_at: string; applications: { tasks: { title: string } | null; students: { std_name: string; username: string | null; avatar_path: string | null } | null } | null }; openedAt: string | null; ev: { grade: number; comment: string | null; evaluation_source: string; requirement_results: unknown } | undefined }) {
  const qc = useQueryClient();
  const [grade, setGrade] = useState(ev ? String(ev.grade) : "");
  const [comment, setComment] = useState(ev?.comment ?? "");
  const results = readRequirementResults(ev?.requirement_results);
  const m = useMutation({
    mutationFn: async () => {
      const g = Number(grade);
      if (grade === "" || Number.isNaN(g) || g < 0 || g > 100) throw new Error("Grade must be between 0 and 100");
      const { error } = await supabase.from("evaluations").upsert({ std_id: s.std_id, task_id: s.task_id, grade: g, comment: comment.trim() || null, evaluated_at: new Date().toISOString(), evaluation_source: "Company", requirement_results: [] });
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["all-evs"] }); toast.success("Evaluation saved"); },
    onError: err,
  });
  return <article className="rounded-xl border bg-card/95 p-5 shadow-sm backdrop-blur-sm">
    <div className="flex items-center gap-3"><StudentAvatar path={s.applications?.students?.avatar_path} name={s.applications?.students?.std_name ?? "Student"} /><div><h3 className="font-display text-lg">{s.applications?.students?.std_name} — {s.applications?.tasks?.title}</h3>{s.applications?.students?.username && <p className="text-xs text-muted-foreground">@{s.applications.students.username}</p>}</div></div>
    <div className="mt-3 grid gap-1 text-xs text-muted-foreground sm:grid-cols-2"><p>Opened at: {formatDateTime(openedAt)}</p><p>Submitted at: {formatDateTime(s.submitted_at)}</p></div>
    <a href={s.sol_link} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm text-primary underline">{s.sol_link}</a>
    {s.solution_summary && <p className="mt-3 whitespace-pre-wrap rounded-lg bg-muted p-3 text-sm">{s.solution_summary}</p>}
    {ev ? <div className="mt-4 rounded-lg border p-4"><div className="flex flex-wrap items-center justify-between gap-2"><p className="font-medium">{ev.grade}/100 · {ev.grade >= 70 ? "Passed" : "Did not pass"}</p><Badge variant="secondary">{ev.evaluation_source} evaluation</Badge></div>{ev.comment && <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{ev.comment}</p>}{results.length > 0 && <ul className="mt-3 space-y-2">{results.map((r) => <li key={r.requirement} className="text-sm"><span className={r.met ? "font-medium text-success" : "font-medium text-destructive"}>{r.met ? "Met" : "Not met"}: </span>{r.requirement}{r.evidence && <p className="mt-1 text-xs text-muted-foreground">{r.evidence}</p>}</li>)}</ul>}</div> : <p className="mt-4 text-sm text-muted-foreground">Automatic evaluation is unavailable; you can evaluate this solution below.</p>}
    <details className="mt-4"><summary className="cursor-pointer text-sm font-medium">Company review</summary><div className="mt-3 grid gap-2 sm:grid-cols-[120px_1fr_auto]"><Input aria-label="Grade" type="number" min={0} max={100} placeholder="Grade" value={grade} onChange={(e) => setGrade(e.target.value)} /><Input aria-label="Comment" placeholder="Comment" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} /><Button onClick={() => m.mutate()} disabled={m.isPending}>{ev ? "Update" : "Evaluate"}</Button></div></details>
  </article>;
}

function CompanyProfile({ c, uid }: { c: Company; uid: string }) {
  const qc = useQueryClient();
  const [f, setF] = useState({ comp_name: c.comp_name, industry: c.industry ?? "", web_url: c.web_url ?? "", comp_email: c.comp_email ?? "", required_skills: c.required_skills ?? "", description: c.description ?? "" });
  const [logo, setLogo] = useState<File | null>(null);
  const m = useMutation({
    mutationFn: async () => {
      if (!f.comp_name.trim()) throw new Error("Company name is required");
      let logoPath = c.logo_path;
      if (logo) {
        if (!logo.type.startsWith("image/")) throw new Error("Choose an image file");
        if (logo.size > 5 * 1024 * 1024) throw new Error("Company logo must be 5 MB or smaller");
        const extension = logo.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
        logoPath = `${uid}/logo-${Date.now()}.${extension}`;
        const { error } = await supabase.storage.from("company-logos").upload(logoPath, logo, { contentType: logo.type });
        if (error) throw error;
      }
      const { error } = await supabase.from("companies").update({ comp_name: f.comp_name.trim(), industry: f.industry.trim() || null, web_url: f.web_url.trim() || null, comp_email: f.comp_email.trim() || null, required_skills: f.required_skills.trim() || null, description: f.description.trim() || null, logo_path: logoPath }).eq("comp_id", c.comp_id);
      if (error) throw error;
      if (logo && c.logo_path && c.logo_path !== logoPath) await supabase.storage.from("company-logos").remove([c.logo_path]);
    },
    onSuccess: () => {
      setLogo(null);
      qc.invalidateQueries({ queryKey: ["company", uid] });
      qc.invalidateQueries({ queryKey: ["company-summary", uid] });
      toast.success("Company profile saved");
    },
    onError: err,
  });
  return (
    <form onSubmit={(e) => { e.preventDefault(); m.mutate(); }} className="mt-6 max-w-4xl space-y-5">
      <section className="rounded-2xl border bg-card/95 p-6 shadow-sm backdrop-blur-sm sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <CompanyLogo path={c.logo_path} name={c.comp_name} className="size-24 rounded-2xl border shadow-sm" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">Company Profile</p>
            <h1 className="mt-1 font-display text-3xl">{c.comp_name}</h1>
            <Badge variant="secondary" className="mt-3">{c.industry || "Microtask partner"}</Badge>
          </div>
          <div className="space-y-1.5 sm:max-w-xs"><Label htmlFor="company-logo">Company logo</Label><Input id="company-logo" type="file" accept="image/*" onChange={(e) => setLogo(e.target.files?.[0] ?? null)} /><p className="text-xs text-muted-foreground">Image up to 5 MB. Initials appear until a logo is uploaded.</p></div>
        </div>
      </section>

      <div className="grid gap-5 md:grid-cols-2">
        <section className="space-y-4 rounded-xl border bg-card/95 p-6 shadow-sm backdrop-blur-sm">
          <div><h2 className="font-display text-xl">Company Details</h2><p className="mt-1 text-xs text-muted-foreground">The identity students see on your tasks.</p></div>
          <div className="space-y-1.5"><Label htmlFor="comp_name">Company name</Label><Input id="comp_name" value={f.comp_name} onChange={(e) => setF({ ...f, comp_name: e.target.value })} maxLength={255} /></div>
          <div className="space-y-1.5"><Label htmlFor="required_skills">Required skills</Label><Input id="required_skills" value={f.required_skills} onChange={(e) => setF({ ...f, required_skills: e.target.value })} maxLength={255} placeholder="e.g. React, research, communication" /></div>
        </section>

        <section className="space-y-4 rounded-xl border bg-card/95 p-6 shadow-sm backdrop-blur-sm">
          <div><h2 className="font-display text-xl">Industry</h2><p className="mt-1 text-xs text-muted-foreground">Help students understand your field.</p></div>
          <div className="space-y-1.5"><Label htmlFor="industry">Industry</Label><Input id="industry" value={f.industry} onChange={(e) => setF({ ...f, industry: e.target.value })} maxLength={255} placeholder="e.g. Software and technology" /></div>
        </section>

        <section className="space-y-4 rounded-xl border bg-card/95 p-6 shadow-sm backdrop-blur-sm">
          <div><h2 className="font-display text-xl">Description</h2><p className="mt-1 text-xs text-muted-foreground">A short introduction to your company and its work.</p></div>
          <div className="space-y-1.5"><Label htmlFor="description">Company description</Label><Textarea id="description" rows={6} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} maxLength={2000} placeholder="Tell students about your company, mission, and the work you do." /></div>
        </section>

        <section className="space-y-4 rounded-xl border bg-card/95 p-6 shadow-sm backdrop-blur-sm">
          <div><h2 className="font-display text-xl">Contact Info</h2><p className="mt-1 text-xs text-muted-foreground">Your company email and public website.</p></div>
          <div className="space-y-1.5"><Label htmlFor="comp_email">Company email</Label><Input id="comp_email" type="email" value={f.comp_email} onChange={(e) => setF({ ...f, comp_email: e.target.value })} maxLength={255} /></div>
          <div className="space-y-1.5"><Label htmlFor="web_url">Website</Label><Input id="web_url" type="url" value={f.web_url} onChange={(e) => setF({ ...f, web_url: e.target.value })} maxLength={255} placeholder="https://example.com" /></div>
        </section>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border bg-card/95 p-5 shadow-sm backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">Minimum CV score: 80% · Task solution pass mark: 70%</p>
        <Button type="submit" disabled={m.isPending}>{m.isPending ? "Saving…" : "Save Company Profile"}</Button>
      </div>
    </form>
  );
}
