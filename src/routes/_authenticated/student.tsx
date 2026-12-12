import { TASK_CATEGORIES } from "@/lib/categories";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/student")({
  head: () => ({ meta: [{ title: "Student dashboard — Micro-Internship" }, { name: "description", content: "Browse tasks, apply and track your applications." }, { property: "og:title", content: "Student dashboard" }, { property: "og:description", content: "Browse tasks and apply." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: StudentPage,
});

const sel = "h-9 w-full rounded-md border border-input bg-card px-3 text-sm";

function StudentPage() {
  const { user } = Route.useRouteContext();
  const { data: me, isLoading } = useQuery({ queryKey: ["student", user.id], queryFn: async () => (await supabase.from("students").select("*").eq("std_id", user.id).single()).data });
  if (isLoading || !me) return null;
  if (me.cv_status === "Rejected") return (
    <div className="max-w-2xl rounded-xl border bg-card p-6">
      <h2 className="font-display text-2xl">Your CV was not accepted</h2>
      <p className="mt-3 text-sm"><StatusBadge s="Rejected" /> <span className="ml-2 font-medium">Score: {me.cv_score ?? 0}%</span> · <span className="text-muted-foreground">{me.cv_reason}</span></p>
      <p className="mt-3 text-sm text-muted-foreground">The CV can be submitted only once, so you don't have access to the tasks.</p>
    </div>
  );
  if (me.cv_status !== "Accepted") return (
    <div>
      <div className="max-w-2xl rounded-xl border bg-card p-6">
        <h2 className="font-display text-2xl">Submit your CV first</h2>
        <p className="mt-1 text-sm text-muted-foreground">You can submit your CV only once. The company evaluates it automatically: if it is accepted, all task categories open for you; if it is rejected, you won't have access to the tasks.</p>
      </div>
      <CvSection uid={user.id} />
    </div>
  );
  return (
    <Tabs defaultValue="tasks">
      <TabsList><TabsTrigger value="tasks">Browse tasks</TabsTrigger><TabsTrigger value="apps">My applications</TabsTrigger><TabsTrigger value="profile">Profile</TabsTrigger></TabsList>
      <TabsContent value="tasks"><BrowseTasks uid={user.id} /></TabsContent>
      <TabsContent value="apps"><MyApplications uid={user.id} /></TabsContent>
      <TabsContent value="profile"><Profile uid={user.id} /><div className="mt-4 max-w-2xl rounded-xl border bg-card p-4 text-sm"><StatusBadge s="Accepted" /> <span className="ml-2">Your CV was accepted ({me.cv_score}%).</span></div></TabsContent>
    </Tabs>
  );
}

function BrowseTasks({ uid }: { uid: string }) {
  const [cat, setCat] = useState("");
  const [applyTo, setApplyTo] = useState<{ task_id: string; title: string } | null>(null);
  const { data: tasks = [] } = useQuery({ queryKey: ["tasks"], queryFn: async () => (await supabase.from("tasks").select("*, companies(comp_name)").order("created_at", { ascending: false })).data ?? [] });
  const { data: mine = [] } = useQuery({ queryKey: ["my-apps", uid], queryFn: async () => (await supabase.from("applications").select("task_id").eq("std_id", uid)).data ?? [] });
  const cats = [...new Set([...TASK_CATEGORIES, ...tasks.map((t) => t.category)])];
  const shown = cat ? tasks.filter((t) => t.category === cat) : tasks;
  return (
    <section className="mt-6">
      <div className="flex items-center gap-3"><Label htmlFor="cat">Category</Label><select id="cat" className={`${sel} max-w-xs`} value={cat} onChange={(e) => setCat(e.target.value)}><option value="">All</option>{cats.map((c) => <option key={c}>{c}</option>)}</select></div>
      {shown.length === 0 && <p className="mt-8 text-muted-foreground">No tasks published yet.</p>}
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {shown.map((t) => {
          const applied = mine.some((m) => m.task_id === t.task_id);
          return (
            <article key={t.task_id} className="rounded-xl border bg-card p-5">
              <div className="flex items-start justify-between gap-3"><h3 className="font-display text-xl">{t.title}</h3><Badge variant="secondary">{t.category}</Badge></div>
              <p className="mt-1 text-xs text-muted-foreground">{t.companies?.comp_name}</p>
              <p className="mt-3 text-sm">{t.task_discrip}</p>
              <Button className="mt-4" size="sm" disabled={applied} onClick={() => setApplyTo(t)}>{applied ? "Applied" : "Apply with CV"}</Button>
            </article>
          );
        })}
      </div>
      <Dialog open={!!applyTo} onOpenChange={(o) => !o && setApplyTo(null)}>
        <DialogContent className="max-w-lg"><DialogHeader><DialogTitle>Apply: {applyTo?.title}</DialogTitle></DialogHeader>{applyTo && <ApplyForm uid={uid} taskId={applyTo.task_id} onDone={() => setApplyTo(null)} />}</DialogContent>
      </Dialog>
    </section>
  );
}

function ApplyForm({ uid, taskId, onDone }: { uid: string; taskId: string; onDone: () => void }) {
  const qc = useQueryClient();
  const { data: p } = useQuery({ queryKey: ["student", uid], queryFn: async () => (await supabase.from("students").select("*").eq("std_id", uid).single()).data });
  const m = useMutation({
    mutationFn: async () => {
      if (!p?.cv) throw new Error("Upload your CV in your Profile first");
      const { data, error } = await supabase.from("applications").insert({
        std_id: uid, task_id: taskId, cv: p.cv, gpa: p.gpa, gpa_scale: p.gpa_scale ?? 4,
        course_source: p.course_source, has_certificate: p.has_certificate,
        volunteer_programs: p.volunteer_programs, english_level: p.english_level, education_progress: p.education_progress,
      }).select("application_status, match_score, screening_reason").single();
      if (error) throw error;
      return data;
    },
    onSuccess: (d) => {
      qc.invalidateQueries({ queryKey: ["my-apps", uid] });
      qc.invalidateQueries({ queryKey: ["my-apps-full", uid] });
      d.application_status === "Pending" ? toast.success(`CV passed with ${d.match_score}% — waiting for the company`) : toast.error(`${d.application_status}: ${d.screening_reason}`);
      onDone();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not apply"),
  });
  if (!p) return null;
  if (!p.cv) return <p className="text-sm text-muted-foreground">You haven't uploaded your CV yet. Open the <span className="font-medium">Profile</span> tab, upload your CV and fill in your details, then apply.</p>;
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">Your CV and details from your profile will be screened automatically. Update them in the Profile tab if needed.</p>
      <Button className="w-full" onClick={() => m.mutate()} disabled={m.isPending}>{m.isPending ? "Screening…" : "Submit application"}</Button>
    </div>
  );
}

function CvSection({ uid }: { uid: string }) {
  const qc = useQueryClient();
  const { data: p } = useQuery({ queryKey: ["student", uid], queryFn: async () => (await supabase.from("students").select("*").eq("std_id", uid).single()).data });
  if (!p) return null;
  return <CvForm key={p.std_id + (p.cv ?? "")} p={p} uid={uid} onSaved={() => qc.invalidateQueries({ queryKey: ["student", uid] })} />;
}

type CvRow = { cv: string | null; gpa: number | null; gpa_scale: number | null; course_source: string | null; has_certificate: boolean; volunteer_programs: number; english_level: string | null; education_progress: string | null };
function CvForm({ p, uid, onSaved }: { p: CvRow; uid: string; onSaved: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [v, setV] = useState({ gpa: p.gpa?.toString() ?? "", gpa_scale: String(p.gpa_scale ?? 4), course_source: p.course_source ?? "", has_certificate: p.has_certificate, volunteer_programs: String(p.volunteer_programs), english_level: p.english_level ?? "", education_progress: p.education_progress ?? "" });
  const m = useMutation({
    mutationFn: async () => {
      let cv = p.cv;
      if (file) {
        const path = `${uid}/profile-${Date.now()}.pdf`;
        const up = await supabase.storage.from("cvs").upload(path, file, { contentType: "application/pdf" });
        if (up.error) throw up.error;
        cv = path;
      }
      if (!cv) throw new Error("Please upload your CV (PDF)");
      const { error } = await supabase.from("students").update({
        cv, gpa: v.gpa === "" ? null : Number(v.gpa), gpa_scale: Number(v.gpa_scale),
        course_source: v.course_source || null, has_certificate: v.course_source === "outside" && v.has_certificate,
        volunteer_programs: Math.max(0, Number(v.volunteer_programs) || 0),
        english_level: v.english_level || null, education_progress: v.education_progress || null,
      }).eq("std_id", uid);
      if (error) throw error;
    },
    onSuccess: () => { onSaved(); toast.success("CV submitted"); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save CV"),
  });
  const submit = (e: FormEvent) => { e.preventDefault(); m.mutate(); };
  return (
    <form onSubmit={submit} className="mt-6 grid max-w-2xl gap-4 rounded-xl border bg-card p-6 sm:grid-cols-2">
      <h3 className="font-display text-xl sm:col-span-2">My CV</h3>
      <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="cv">CV (PDF) *</Label><Input id="cv" type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />{p.cv && <p className="text-xs text-success">A CV is already uploaded. Choose a file only to replace it.</p>}</div>
      <div className="space-y-1.5"><Label htmlFor="gpa">GPA *</Label><Input id="gpa" type="number" step="0.01" min="0" value={v.gpa} onChange={(e) => setV({ ...v, gpa: e.target.value })} /></div>
      <div className="space-y-1.5"><Label htmlFor="scale">GPA scale</Label><select id="scale" className={sel} value={v.gpa_scale} onChange={(e) => setV({ ...v, gpa_scale: e.target.value })}><option value="4">Out of 4.0</option><option value="5">Out of 5.0</option><option value="100">Out of 100</option></select></div>
      <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="course">Related software course *</Label><select id="course" className={sel} value={v.course_source} onChange={(e) => setV({ ...v, course_source: e.target.value })}><option value="">Select…</option><option value="college">Studied in college</option><option value="outside">Studied outside college</option><option value="none">None</option></select></div>
      {v.course_source === "outside" && <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={v.has_certificate} onChange={(e) => setV({ ...v, has_certificate: e.target.checked })} />I have a certificate for this course</label>}
      <div className="space-y-1.5"><Label htmlFor="vol">Volunteer programs</Label><Input id="vol" type="number" min="0" value={v.volunteer_programs} onChange={(e) => setV({ ...v, volunteer_programs: e.target.value })} /></div>
      <div className="space-y-1.5"><Label htmlFor="eng">English level *</Label><select id="eng" className={sel} value={v.english_level} onChange={(e) => setV({ ...v, english_level: e.target.value })}><option value="">Select…</option>{["A1", "A2", "B1", "B2", "C1", "C2"].map((l) => <option key={l}>{l}</option>)}</select></div>
      <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="edu">Education progress *</Label><select id="edu" className={sel} value={v.education_progress} onChange={(e) => setV({ ...v, education_progress: e.target.value })}><option value="">Select…</option><option value="year1">Year 1</option><option value="year2">Year 2</option><option value="year3">Year 3</option><option value="year4">Year 4</option><option value="graduate">Graduate</option></select></div>
      <p className="text-xs text-muted-foreground sm:col-span-2">Mandatory: GPA above 2.0 and a related software course. Scored (pass at 80%): English B1+ 30, volunteering 25, education progress 45.</p>
      <Button type="submit" className="sm:col-span-2" disabled={m.isPending}>{m.isPending ? "Submitting…" : "Submit CV (one time only)"}</Button>
    </form>
  );
}

function StatusBadge({ s }: { s: string }) {
  const cls = s === "Accepted" ? "bg-success text-primary-foreground" : s === "Pending" ? "bg-secondary text-secondary-foreground" : "bg-destructive/15 text-destructive";
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${cls}`}>{s}</span>;
}

function MyApplications({ uid }: { uid: string }) {
  const qc = useQueryClient();
  const { data: apps = [] } = useQuery({ queryKey: ["my-apps-full", uid], queryFn: async () => (await supabase.from("applications").select("*, tasks(title, category)").eq("std_id", uid).order("applied_at", { ascending: false })).data ?? [] });
  const { data: subs = [] } = useQuery({ queryKey: ["my-subs", uid], queryFn: async () => (await supabase.from("submissions").select("*").eq("std_id", uid)).data ?? [] });
  const { data: evs = [] } = useQuery({ queryKey: ["my-evs", uid], queryFn: async () => (await supabase.from("evaluations").select("*").eq("std_id", uid)).data ?? [] });
  const [links, setLinks] = useState<Record<string, string>>({});
  const submit = useMutation({
    mutationFn: async (taskId: string) => {
      const link = (links[taskId] ?? "").trim();
      if (!/^https?:\/\/.+/.test(link)) throw new Error("Enter a valid solution link (https://…)");
      const { error } = await supabase.from("submissions").insert({ std_id: uid, task_id: taskId, sol_link: link });
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["my-subs", uid] }); toast.success("Solution submitted"); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not submit"),
  });
  if (apps.length === 0) return <p className="mt-8 text-muted-foreground">You haven't applied to any task yet.</p>;
  return (
    <div className="mt-6 space-y-4">
      {apps.map((a) => {
        const sub = subs.find((s) => s.task_id === a.task_id);
        const ev = evs.find((e) => e.task_id === a.task_id);
        return (
          <article key={a.task_id} className="rounded-xl border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-display text-lg">{a.tasks?.title}</h3><StatusBadge s={a.application_status} /></div>
            <p className="mt-2 text-sm"><span className="font-medium">CV score: {a.match_score ?? 0}%</span> · <span className="text-muted-foreground">{a.screening_reason}</span></p>
            {a.application_status === "Accepted" && !sub && (
              <div className="mt-4 flex gap-2"><Input placeholder="https://github.com/…" value={links[a.task_id] ?? ""} onChange={(e) => setLinks({ ...links, [a.task_id]: e.target.value })} /><Button onClick={() => submit.mutate(a.task_id)} disabled={submit.isPending}>Submit solution</Button></div>
            )}
            {sub && <p className="mt-3 text-sm">Solution: <a className="text-primary underline" href={sub.sol_link} target="_blank" rel="noreferrer">{sub.sol_link}</a></p>}
            {ev && <div className="mt-3 rounded-lg bg-muted p-3 text-sm"><p className="font-medium">Grade: {ev.grade}/100</p>{ev.comment && <p className="mt-1 text-muted-foreground">{ev.comment}</p>}</div>}
          </article>
        );
      })}
    </div>
  );
}

function Profile({ uid }: { uid: string }) {
  const qc = useQueryClient();
  const { data: s } = useQuery({ queryKey: ["student", uid], queryFn: async () => (await supabase.from("students").select("*").eq("std_id", uid).single()).data });
  if (!s) return null;
  return <ProfileForm key={s.std_id} s={s} onSaved={() => qc.invalidateQueries({ queryKey: ["student", uid] })} />;
}

function ProfileForm({ s, onSaved }: { s: { std_id: string; std_name: string; std_uni: string | null; date_of_birth: string | null; skill: string[]; phone: string[]; email: string }; onSaved: () => void }) {
  const [f, setF] = useState({ std_name: s.std_name, std_uni: s.std_uni ?? "", date_of_birth: s.date_of_birth ?? "", skill: s.skill.join(", "), phone: s.phone.join(", ") });
  const age = s.date_of_birth ? Math.floor((Date.now() - new Date(s.date_of_birth).getTime()) / 31557600000) : null;
  const m = useMutation({
    mutationFn: async () => {
      if (!f.std_name.trim()) throw new Error("Name is required");
      const split = (x: string) => x.split(",").map((t) => t.trim()).filter(Boolean);
      const { error } = await supabase.from("students").update({ std_name: f.std_name.trim(), std_uni: f.std_uni.trim() || null, date_of_birth: f.date_of_birth || null, skill: split(f.skill), phone: split(f.phone) }).eq("std_id", s.std_id);
      if (error) throw error;
    },
    onSuccess: () => { onSaved(); toast.success("Profile saved"); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save"),
  });
  return (
    <form onSubmit={(e) => { e.preventDefault(); m.mutate(); }} className="mt-6 grid max-w-2xl gap-4 rounded-xl border bg-card p-6 sm:grid-cols-2">
      <p className="text-sm text-muted-foreground sm:col-span-2">{s.email}{age !== null && ` · Age ${age}`}</p>
      <div className="space-y-1.5"><Label htmlFor="pn">Name</Label><Input id="pn" value={f.std_name} onChange={(e) => setF({ ...f, std_name: e.target.value })} /></div>
      <div className="space-y-1.5"><Label htmlFor="pu">University</Label><Input id="pu" value={f.std_uni} onChange={(e) => setF({ ...f, std_uni: e.target.value })} /></div>
      <div className="space-y-1.5"><Label htmlFor="pd">Date of birth</Label><Input id="pd" type="date" value={f.date_of_birth} onChange={(e) => setF({ ...f, date_of_birth: e.target.value })} /></div>
      <div className="space-y-1.5"><Label htmlFor="pp">Phones (comma separated)</Label><Input id="pp" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
      <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="ps">Skills (comma separated)</Label><Input id="ps" value={f.skill} onChange={(e) => setF({ ...f, skill: e.target.value })} /></div>
      <Button type="submit" className="sm:col-span-2" disabled={m.isPending}>Save profile</Button>
    </form>
  );
}
