import { TASK_CATEGORIES } from "@/lib/categories";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { openTaskForWork, submitSolution } from "@/lib/submissions.functions";
import { formatDateTime, readRequirementResults } from "@/lib/evaluation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StudentAvatar } from "@/components/StudentAvatar";
import { KodarLogo } from "@/components/KodarLogo";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { deleteMyAccount } from "@/lib/account.functions";
import { GRADUATION_TASKS, ageFrom, birthDateError, gpaError, maxBirthDate, passedTaskCount } from "@/lib/student-rules";

export const Route = createFileRoute("/_authenticated/student")({
  validateSearch: (search): { tab?: string } => ({ tab: typeof search["tab"] === "string" ? search["tab"] : "home" }),
  head: () => ({ meta: [{ title: "Student dashboard — Micro-Internship" }, { name: "description", content: "Browse tasks, apply and track your applications." }, { property: "og:title", content: "Student dashboard" }, { property: "og:description", content: "Browse tasks and apply." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: StudentPage,
});

const sel = "h-9 w-full rounded-md border border-input bg-card px-3 text-sm";
type CvResult = { cv_status: string; cv_score: number | null; cv_reason: string | null };

function StudentPage() {
  const { user } = Route.useRouteContext();
  const { tab } = Route.useSearch();
  const navigate = useNavigate();
  const [cvResult, setCvResult] = useState<CvResult | null>(null);
  const { data: me, isLoading } = useQuery({ queryKey: ["student", user.id], queryFn: async () => (await supabase.from("students").select("*").eq("std_id", user.id).single()).data });
  if (isLoading || !me) return null;
  if (cvResult) return <CvResultPage result={cvResult} onContinue={() => setCvResult(null)} />;
  if (me.cv_status === "Rejected" || me.cv_status === "Incomplete") return (
    <div className="max-w-2xl rounded-xl border bg-card p-6">
      <h2 className="font-display text-2xl">Your CV has been rejected</h2>
      <p className="mt-3 text-sm"><StatusBadge s={me.cv_status} /> <span className="ml-2 font-medium">Score: {me.cv_score ?? 0}%</span> · <span className="text-muted-foreground">{me.cv_reason}</span></p>
      <p className="mt-3 text-sm text-muted-foreground">The CV can be submitted only once, so you don't have access to the tasks.</p>
    </div>
  );
  if (me.cv_status !== "Accepted") return (
    <div>
      <div className="max-w-2xl rounded-xl border bg-card p-6">
        <h2 className="font-display text-2xl">Submit your CV first</h2>
        <p className="mt-1 text-sm text-muted-foreground">You can submit your CV only once. It is evaluated automatically and the result appears immediately.</p>
      </div>
      <CvSection uid={user.id} onEvaluated={setCvResult} />
    </div>
  );
  return (
    <Tabs value={tab ?? "home"} onValueChange={(value) => navigate({ to: "/student", search: { tab: value } })}>
      <TabsContent value="home"><GraduationProgress uid={user.id} /><section className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center"><KodarLogo className="size-24 shadow-lg rounded-2xl" /><h1 className="font-display text-5xl tracking-[0.3em]">KODAR</h1><p className="max-w-md rounded-lg bg-background/70 px-4 py-2 text-muted-foreground backdrop-blur-sm">Use the Tasks menu to browse tasks or follow your applications.</p></section></TabsContent>
      <TabsContent value="tasks"><BrowseTasks uid={user.id} /></TabsContent>
      <TabsContent value="apps"><MyApplications uid={user.id} /></TabsContent>
      <TabsContent value="profile"><GraduationProgress uid={user.id} /><Profile uid={user.id} /><div className="mt-4 max-w-2xl rounded-xl border bg-card p-4 text-sm"><StatusBadge s="Accepted" /> <span className="ml-2">Your CV passed with score {me.cv_score}%.</span></div><DeleteAccount /></TabsContent>
    </Tabs>
  );
}

function CvResultPage({ result, onContinue }: { result: CvResult; onContinue: () => void }) {
  const passed = result.cv_status === "Accepted";
  return (
    <div className="mx-auto mt-10 max-w-xl rounded-2xl border bg-card p-8 text-center shadow-sm">
      {passed ? <CheckCircle2 className="mx-auto size-14 text-success" /> : <XCircle className="mx-auto size-14 text-destructive" />}
      <h1 className="mt-5 font-display text-3xl">{passed ? `Your CV has passed with score ${result.cv_score ?? 0}%` : "Your CV has been rejected"}</h1>
      <p className="mt-3 text-muted-foreground">{result.cv_reason}</p>
      {passed ? <Button className="mt-6" onClick={onContinue}>Continue to all tasks</Button> : <p className="mt-6 text-sm text-muted-foreground">This was your one CV submission, so task access stays closed.</p>}
    </div>
  );
}

function BrowseTasks({ uid }: { uid: string }) {
  const navigate = useNavigate();
  const [cat, setCat] = useState("");
  const [applyTo, setApplyTo] = useState<{ task_id: string; title: string; requirements: string } | null>(null);
  const { data: tasks = [] } = useQuery({ queryKey: ["tasks"], queryFn: async () => (await supabase.from("tasks").select("*, companies(comp_name)").order("created_at", { ascending: false })).data ?? [] });
  const { data: mine = [] } = useQuery({ queryKey: ["my-apps", uid], queryFn: async () => (await supabase.from("applications").select("task_id").eq("std_id", uid)).data ?? [] });
  const cats = [...new Set([...TASK_CATEGORIES, ...tasks.map((t) => t.category)])];
  const shown = cat ? tasks.filter((t) => t.category === cat) : tasks;
  return (
    <section className="mt-6">
      <div className="flex items-center gap-3"><Label htmlFor="cat">Category</Label><select id="cat" className={`${sel} max-w-xs`} value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All</option>{cats.map((c) => <option key={c}>{c}</option>)}</select></div>
      {shown.length === 0 && <p className="mt-8 text-muted-foreground">No tasks published in this category yet.</p>}
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {shown.map((t) => {
          const applied = mine.some((m) => m.task_id === t.task_id);
          const requirements = t.requirements.split("\n").filter(Boolean);
          return (
            <article key={t.task_id} className="rounded-xl border bg-card p-5">
              <div className="flex items-start justify-between gap-3"><h3 className="font-display text-xl">{t.title}</h3><Badge variant="secondary">{t.category}</Badge></div>
              <p className="mt-1 text-xs text-muted-foreground">{t.companies?.comp_name}</p>
              <p className="mt-3 text-sm">{t.task_discrip}</p>
              {requirements.length > 0 && <div className="mt-4"><p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Requirements</p><ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{requirements.map((r) => <li key={r}>{r}</li>)}</ul></div>}
              <Button className="mt-4" size="sm" variant={applied ? "outline" : "default"} onClick={() => applied ? navigate({ to: "/student", search: { tab: "apps" } }) : setApplyTo(t)}>{applied ? "Open application" : "Apply to Task"}</Button>
            </article>
          );
        })}
      </div>
      <Dialog open={!!applyTo} onOpenChange={(o) => !o && setApplyTo(null)}>
        <DialogContent className="max-w-lg"><DialogHeader><DialogTitle>Apply to Task: {applyTo?.title}</DialogTitle></DialogHeader>{applyTo && <ApplyForm uid={uid} taskId={applyTo.task_id} onDone={() => setApplyTo(null)} />}</DialogContent>
      </Dialog>
    </section>
  );
}

function ApplyForm({ uid, taskId, onDone }: { uid: string; taskId: string; onDone: () => void }) {
  const qc = useQueryClient();
  const { data: p } = useQuery({ queryKey: ["student", uid], queryFn: async () => (await supabase.from("students").select("*").eq("std_id", uid).single()).data });
  const m = useMutation({
    mutationFn: async () => {
      if (!p?.cv || p.cv_status !== "Accepted") throw new Error("Your CV must pass before applying");
      const { data, error } = await supabase.from("applications").insert({
        std_id: uid, task_id: taskId, cv: p.cv, gpa: p.gpa, gpa_scale: p.gpa_scale ?? 4,
        course_source: p.course_source, has_certificate: p.has_certificate,
        volunteer_programs: p.volunteer_programs, english_level: p.english_level, education_progress: p.education_progress,
      }).select("application_status").single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-apps", uid] });
      qc.invalidateQueries({ queryKey: ["my-apps-full", uid] });
      toast.success("Application submitted — your CV has already passed");
      onDone();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not apply"),
  });
  if (!p) return null;
  return <div className="space-y-4"><p className="text-sm text-muted-foreground">Your accepted CV will be attached automatically. The company will review your application before you can submit a solution.</p><Button className="w-full" onClick={() => m.mutate()} disabled={m.isPending}>{m.isPending ? "Applying…" : "Confirm application"}</Button></div>;
}

function CvSection({ uid, onEvaluated }: { uid: string; onEvaluated: (result: CvResult) => void }) {
  const qc = useQueryClient();
  const { data: p } = useQuery({ queryKey: ["student", uid], queryFn: async () => (await supabase.from("students").select("*").eq("std_id", uid).single()).data });
  if (!p) return null;
  return <CvForm key={p.std_id + (p.cv ?? "")} p={p} uid={uid} onSaved={(result) => { qc.invalidateQueries({ queryKey: ["student", uid] }); onEvaluated(result); }} />;
}

type CvRow = { cv: string | null; gpa: number | null; gpa_scale: number | null; course_source: string | null; has_certificate: boolean; volunteer_programs: number; english_level: string | null; education_progress: string | null };
function CvForm({ p, uid, onSaved }: { p: CvRow; uid: string; onSaved: (result: CvResult) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [v, setV] = useState({ gpa: p.gpa?.toString() ?? "", gpa_scale: String(p.gpa_scale ?? 4), course_source: p.course_source ?? "", has_certificate: p.has_certificate, volunteer_programs: String(p.volunteer_programs), english_level: p.english_level ?? "", education_progress: p.education_progress ?? "" });
  const m = useMutation({
    mutationFn: async () => {
      const gErr = gpaError(v.gpa);
      if (gErr) throw new Error(gErr);
      let cv = p.cv;
      if (file) {
        if (file.type !== "application/pdf") throw new Error("Please choose a PDF file");
        const path = `${uid}/profile-${Date.now()}.pdf`;
        const up = await supabase.storage.from("cvs").upload(path, file, { contentType: "application/pdf" });
        if (up.error) throw up.error;
        cv = path;
      }
      if (!cv) throw new Error("Please upload your CV (PDF)");
      const { data, error } = await supabase.from("students").update({
        cv, gpa: v.gpa === "" ? null : Number(v.gpa), gpa_scale: 4,
        course_source: v.course_source || null, has_certificate: v.course_source === "outside" && v.has_certificate,
        volunteer_programs: Math.max(0, Number(v.volunteer_programs) || 0),
        english_level: v.english_level || null, education_progress: v.education_progress || null,
      }).eq("std_id", uid).select("cv_status, cv_score, cv_reason").single();
      if (error) throw error;
      if (!data) throw new Error("Could not read the CV result");
      return data;
    },
    onSuccess: onSaved,
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save CV"),
  });
  const submit = (e: FormEvent) => { e.preventDefault(); m.mutate(); };
  return (
    <form onSubmit={submit} className="mt-6 grid max-w-2xl gap-4 rounded-xl border bg-card p-6 sm:grid-cols-2">
      <h3 className="font-display text-xl sm:col-span-2">My CV</h3>
      <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="cv">CV (PDF) *</Label><Input id="cv" type="file" accept="application/pdf" required={!p.cv} onChange={(e) => setFile(e.target.files?.[0] ?? null)} />{p.cv && <p className="text-xs text-success">A CV is already uploaded.</p>}</div>
      <div className="space-y-1.5"><Label htmlFor="gpa">GPA *</Label><Input id="gpa" type="number" step="0.01" min="0.00" max="4.00" required value={v.gpa} aria-invalid={v.gpa !== "" && !!gpaError(v.gpa)} onChange={(e) => setV({ ...v, gpa: e.target.value })} />{v.gpa !== "" && gpaError(v.gpa) && <p className="text-xs text-destructive">{gpaError(v.gpa)}</p>}</div>
      <div className="space-y-1.5"><Label>GPA scale</Label><p className="flex h-9 items-center text-sm text-muted-foreground">Out of 4.00</p></div>
      <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="course">Related software course *</Label><select id="course" className={sel} required value={v.course_source} onChange={(e) => setV({ ...v, course_source: e.target.value })}><option value="">Select…</option><option value="college">Studied in college</option><option value="outside">Studied outside college</option><option value="none">None</option></select></div>
      {v.course_source === "outside" && <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={v.has_certificate} onChange={(e) => setV({ ...v, has_certificate: e.target.checked })} />I have a certificate for this course</label>}
      <div className="space-y-1.5"><Label htmlFor="vol">Volunteer programs</Label><Input id="vol" type="number" min="0" value={v.volunteer_programs} onChange={(e) => setV({ ...v, volunteer_programs: e.target.value })} /></div>
      <div className="space-y-1.5"><Label htmlFor="eng">English level *</Label><select id="eng" className={sel} required value={v.english_level} onChange={(e) => setV({ ...v, english_level: e.target.value })}><option value="">Select…</option>{["A1", "A2", "B1", "B2", "C1", "C2"].map((l) => <option key={l}>{l}</option>)}</select></div>
      <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="edu">Education progress *</Label><select id="edu" className={sel} required value={v.education_progress} onChange={(e) => setV({ ...v, education_progress: e.target.value })}><option value="">Select…</option><option value="year1">Year 1</option><option value="year2">Year 2</option><option value="year3">Year 3</option><option value="year4">Year 4</option><option value="graduate">Graduate</option></select></div>
      <p className="text-xs text-muted-foreground sm:col-span-2">Mandatory: GPA above 2.0 and a related software course. Scored (pass at 80%): English B1+ 30, volunteering 25, education progress 45.</p>
      <Button type="submit" className="sm:col-span-2" disabled={m.isPending}>{m.isPending ? "Evaluating…" : "Submit CV (one time only)"}</Button>
    </form>
  );
}

function StatusBadge({ s }: { s: string }) {
  const cls = s === "Accepted" ? "bg-success text-primary-foreground" : s === "Pending" ? "bg-secondary text-secondary-foreground" : "bg-destructive/15 text-destructive";
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${cls}`}>{s}</span>;
}

function MyApplications({ uid }: { uid: string }) {
  const qc = useQueryClient();
  const openTask = useServerFn(openTaskForWork);
  const sendSolution = useServerFn(submitSolution);
  const { data: apps = [] } = useQuery({ queryKey: ["my-apps-full", uid], queryFn: async () => (await supabase.from("applications").select("*, tasks(title, category, requirements)").eq("std_id", uid).order("applied_at", { ascending: false })).data ?? [] });
  const { data: subs = [] } = useQuery({ queryKey: ["my-subs", uid], queryFn: async () => (await supabase.from("submissions").select("*").eq("std_id", uid)).data ?? [] });
  const { data: evs = [] } = useQuery({ queryKey: ["my-evs", uid], queryFn: async () => (await supabase.from("evaluations").select("*").eq("std_id", uid)).data ?? [] });
  const { data: openings = [] } = useQuery({ queryKey: ["my-openings", uid], queryFn: async () => (await supabase.from("task_openings").select("*").eq("std_id", uid)).data ?? [] });
  const [drafts, setDrafts] = useState<Record<string, { link: string; summary: string }>>({});
  const [justOpened, setJustOpened] = useState<Record<string, string>>({});
  const open = useMutation({
    mutationFn: async (taskId: string) => openTask({ data: { taskId } }),
    onSuccess: (result, taskId) => {
      setJustOpened((current) => ({ ...current, [taskId]: result.openedAt }));
      qc.invalidateQueries({ queryKey: ["my-openings", uid] });
      toast.success("Task opened — add your solution link below");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not open task"),
  });
  const submit = useMutation({
    mutationFn: async (taskId: string) => {
      const draft = drafts[taskId] ?? { link: "", summary: "" };
      if (!/^https?:\/\/.+/.test(draft.link.trim())) throw new Error("Enter a valid solution link (https://…)");
      if (draft.summary.trim().length < 40) throw new Error("Explain your solution in at least 40 characters so it can be evaluated");
      return sendSolution({ data: { taskId, solLink: draft.link.trim(), solutionSummary: draft.summary.trim() } });
    },
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: ["my-subs", uid] });
      qc.invalidateQueries({ queryKey: ["my-evs", uid] });
      qc.invalidateQueries({ queryKey: ["my-apps-full", uid] });
      qc.invalidateQueries({ queryKey: ["my-openings", uid] });
      if (result.warning) toast.warning(result.warning);
      else if (result.evaluation) result.evaluation.passed ? toast.success(`Task submitted and passed with ${result.evaluation.grade}%`) : toast.error(`Task submitted — automatic score ${result.evaluation.grade}%`);
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not submit"),
  });
  if (apps.length === 0) return <p className="mt-8 text-muted-foreground">You haven't applied to any task yet.</p>;
  return (
    <div className="mt-6 space-y-4">
      {apps.map((a) => {
        const sub = subs.find((s) => s.task_id === a.task_id);
        const ev = evs.find((e) => e.task_id === a.task_id);
        const draft = drafts[a.task_id] ?? { link: "", summary: "" };
        const requirements = a.tasks?.requirements.split("\n").filter(Boolean) ?? [];
        const openedAt = justOpened[a.task_id] ?? openings.find((opening) => opening.task_id === a.task_id)?.opened_at ?? null;
        return (
          <article key={a.task_id} className="rounded-xl border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-display text-lg">{a.tasks?.title}</h3><StatusBadge s={a.application_status} /></div>
            <p className="mt-2 text-sm"><span className="font-medium">CV score: {a.match_score ?? 0}%</span> · <span className="text-muted-foreground">{a.screening_reason}</span></p>
            {openedAt && <p className="mt-2 text-xs text-muted-foreground">Opened at: {formatDateTime(openedAt)}</p>}
            {a.application_status === "Pending" && <p className="mt-3 rounded-lg bg-muted p-3 text-sm text-muted-foreground">Waiting for company acceptance. Once accepted, you can open the task and submit your solution link here.</p>}
            {a.application_status === "Rejected" && <p className="mt-3 text-sm text-muted-foreground">This application was not accepted, so solution submission is unavailable.</p>}
            {a.application_status === "Accepted" && !sub && !openedAt && <><Button className="mt-4" onClick={() => open.mutate(a.task_id)} disabled={open.isPending}>{open.isPending && open.variables === a.task_id ? "Opening…" : "Open task and submit solution"}</Button>{open.isError && open.variables === a.task_id && <p role="alert" className="mt-2 text-sm text-destructive">{open.error instanceof Error ? open.error.message : "Could not open task"}</p>}</>}
            {a.application_status === "Accepted" && !sub && openedAt && (
              <div className="mt-4 space-y-3 rounded-lg border p-4">
                <div><p className="text-sm font-medium">Requirements — automatic pass mark: 70%</p><ul className="mt-2 list-disc space-y-1 pl-5 text-sm">{requirements.map((r) => <li key={r}>{r}</li>)}</ul></div>
                <div className="space-y-1.5"><Label htmlFor={`link-${a.task_id}`}>Solution link</Label><Input id={`link-${a.task_id}`} type="url" autoComplete="url" placeholder="https://github.com/…" value={draft.link} onChange={(e) => setDrafts({ ...drafts, [a.task_id]: { ...draft, link: e.target.value } })} /></div>
                <div className="space-y-1.5"><Label htmlFor={`summary-${a.task_id}`}>Explain how your solution meets the requirements</Label><Textarea id={`summary-${a.task_id}`} rows={5} maxLength={6000} placeholder="Describe what you built and give concrete evidence for each requirement…" value={draft.summary} onChange={(e) => setDrafts({ ...drafts, [a.task_id]: { ...draft, summary: e.target.value } })} /></div>
                <Button onClick={() => submit.mutate(a.task_id)} disabled={submit.isPending}>{submit.isPending ? "Submitting and evaluating…" : "Submit solution"}</Button>
              </div>
            )}
            {sub && <div className="mt-3 text-sm"><p>Submitted at: <span className="font-medium">{formatDateTime(sub.submitted_at)}</span></p><p className="mt-1">Solution: <a className="text-primary underline" href={sub.sol_link} target="_blank" rel="noreferrer">{sub.sol_link}</a></p>{sub.solution_summary && <p className="mt-2 whitespace-pre-wrap text-muted-foreground">{sub.solution_summary}</p>}</div>}
            {ev && <EvaluationCard grade={ev.grade} comment={ev.comment} source={ev.evaluation_source} results={readRequirementResults(ev.requirement_results)} />}
          </article>
        );
      })}
    </div>
  );
}

function EvaluationCard({ grade, comment, source, results }: { grade: number; comment: string | null; source: string; results: ReturnType<typeof readRequirementResults> }) {
  return <div className="mt-4 rounded-lg bg-muted p-4 text-sm"><div className="flex flex-wrap items-center justify-between gap-2"><p className="font-medium">Grade: {grade}/100 · {grade >= 70 ? "Passed" : "Did not pass"}</p><Badge variant="secondary">{source} evaluation</Badge></div>{comment && <p className="mt-2 whitespace-pre-wrap text-muted-foreground">{comment}</p>}{results.length > 0 && <ul className="mt-3 space-y-2">{results.map((r) => <li key={r.requirement} className="rounded-md bg-card p-2"><span className={r.met ? "font-medium text-success" : "font-medium text-destructive"}>{r.met ? "Met" : "Not met"}: </span>{r.requirement}{r.evidence && <p className="mt-1 text-xs text-muted-foreground">{r.evidence}</p>}</li>)}</ul>}</div>;
}

function Profile({ uid }: { uid: string }) {
  const qc = useQueryClient();
  const { data: s } = useQuery({ queryKey: ["student", uid], queryFn: async () => (await supabase.from("students").select("*").eq("std_id", uid).single()).data });
  if (!s) return null;
  return <ProfileForm key={s.std_id} s={s} onSaved={() => { qc.invalidateQueries({ queryKey: ["student", uid] }); qc.invalidateQueries({ queryKey: ["student-summary", uid] }); }} />;
}

function ProfileForm({ s, onSaved }: { s: { std_id: string; std_name: string; username: string | null; std_uni: string | null; date_of_birth: string | null; skill: string[]; phone: string[]; email: string; avatar_path: string | null }; onSaved: () => void }) {
  const [f, setF] = useState({ std_name: s.std_name, std_uni: s.std_uni ?? "", date_of_birth: s.date_of_birth ?? "", skill: s.skill.join(", "), phone: s.phone.join(", ") });
  const [photo, setPhoto] = useState<File | null>(null);
  const age = s.date_of_birth ? ageFrom(s.date_of_birth) : null;
  const m = useMutation({
    mutationFn: async () => {
      if (!f.std_name.trim()) throw new Error("Name is required");
      const dobErr = birthDateError(f.date_of_birth);
      if (dobErr) throw new Error(dobErr);
      let avatarPath = s.avatar_path;
      if (photo) {
        if (!photo.type.startsWith("image/")) throw new Error("Choose an image file");
        if (photo.size > 5 * 1024 * 1024) throw new Error("Profile photo must be 5 MB or smaller");
        const extension = photo.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
        avatarPath = `${s.std_id}/avatar-${Date.now()}.${extension}`;
        const { error } = await supabase.storage.from("avatars").upload(avatarPath, photo, { contentType: photo.type });
        if (error) throw error;
      }
      const split = (x: string) => x.split(",").map((t) => t.trim()).filter(Boolean);
      const { error } = await supabase.from("students").update({ std_name: f.std_name.trim(), std_uni: f.std_uni.trim() || null, date_of_birth: f.date_of_birth || null, skill: split(f.skill), phone: split(f.phone), avatar_path: avatarPath }).eq("std_id", s.std_id);
      if (error) throw error;
    },
    onSuccess: () => { setPhoto(null); onSaved(); toast.success("Profile saved"); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save"),
  });
  return (
    <form onSubmit={(e) => { e.preventDefault(); m.mutate(); }} className="mt-6 grid max-w-2xl gap-4 rounded-xl border bg-card p-6 sm:grid-cols-2">
      <div className="flex items-center gap-4 sm:col-span-2"><StudentAvatar path={s.avatar_path} name={s.std_name} className="size-20" /><div className="space-y-1.5"><Label htmlFor="avatar">Profile photo</Label><Input id="avatar" type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} /><p className="text-xs text-muted-foreground">Image up to 5 MB</p></div></div>
      <div className="text-sm text-muted-foreground sm:col-span-2">{s.username && <p className="font-medium text-foreground">@{s.username}</p>}<p className="mt-1 flex flex-wrap items-center gap-2">{s.email}{age !== null && <Badge variant="secondary">Age {age}</Badge>}</p></div>
      <div className="space-y-1.5"><Label htmlFor="pn">Name</Label><Input id="pn" value={f.std_name} onChange={(e) => setF({ ...f, std_name: e.target.value })} /></div>
      <div className="space-y-1.5"><Label htmlFor="pu">University</Label><Input id="pu" value={f.std_uni} onChange={(e) => setF({ ...f, std_uni: e.target.value })} /></div>
      <div className="space-y-1.5"><Label htmlFor="pd">Date of birth</Label><Input id="pd" type="date" max={maxBirthDate()} value={f.date_of_birth} onChange={(e) => setF({ ...f, date_of_birth: e.target.value })} />{birthDateError(f.date_of_birth) && <p className="text-xs text-destructive">{birthDateError(f.date_of_birth)}</p>}</div>
      <div className="space-y-1.5"><Label htmlFor="pp">Phones (comma separated)</Label><Input id="pp" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
      <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="ps">Skills (comma separated)</Label><Input id="ps" value={f.skill} onChange={(e) => setF({ ...f, skill: e.target.value })} /></div>
      <Button type="submit" className="sm:col-span-2" disabled={m.isPending}>{m.isPending ? "Saving…" : "Save profile"}</Button>
    </form>
  );
}

function GraduationProgress({ uid }: { uid: string }) {
  const qc = useQueryClient();
  const { data: evs = [] } = useQuery({ queryKey: ["my-evs", uid], queryFn: async () => (await supabase.from("evaluations").select("*").eq("std_id", uid)).data ?? [] });
  const { data: me } = useQuery({ queryKey: ["student", uid], queryFn: async () => (await supabase.from("students").select("*").eq("std_id", uid).single()).data });
  const passed = passedTaskCount(evs);
  const eligible = passed >= GRADUATION_TASKS;
  useEffect(() => {
    if (eligible && me && !me.eligibility_email_sent_at) {
      void supabase.rpc("claim_eligibility").then(() => qc.invalidateQueries({ queryKey: ["student", uid] }));
    }
  }, [eligible, me, qc, uid]);
  return (
    <div className="mb-4 max-w-2xl space-y-3">
      {eligible && <div role="status" className="rounded-xl border border-success bg-success/15 p-5"><h3 className="font-display text-2xl">Congratulations — preliminary acceptance!</h3><p className="mt-1 text-sm">You have passed {GRADUATION_TASKS} tasks and are now eligible for the micro-internship recommendation.</p></div>}
      <div className="rounded-xl border bg-card p-4"><div className="flex items-center justify-between text-sm font-medium"><span>Passed Tasks: {Math.min(passed, GRADUATION_TASKS)} / {GRADUATION_TASKS}</span><span className="text-muted-foreground">Pass mark 70%</span></div><div className="mt-2 h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-primary" style={{ width: `${Math.min(100, (passed / GRADUATION_TASKS) * 100)}%` }} /></div></div>
    </div>
  );
}

function DeleteAccount() {
  const navigate = useNavigate();
  const del = useServerFn(deleteMyAccount);
  const m = useMutation({
    mutationFn: () => del(),
    onSuccess: async () => { await supabase.auth.signOut(); toast.success("Your account has been permanently deleted"); navigate({ to: "/" }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not delete account"),
  });
  return (
    <div className="mt-4 max-w-2xl rounded-xl border border-destructive/40 bg-card p-4">
      <h3 className="font-medium">Delete account</h3>
      <p className="mt-1 text-sm text-muted-foreground">Permanently remove your profile, CV, applications and submissions.</p>
      <AlertDialog>
        <AlertDialogTrigger asChild><Button variant="destructive" className="mt-3" disabled={m.isPending}>{m.isPending ? "Deleting…" : "Delete Account"}</Button></AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Delete your account?</AlertDialogTitle><AlertDialogDescription>This action is permanent and will delete all your profile data, applications, and submissions. It cannot be undone.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => m.mutate()}>Delete permanently</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
