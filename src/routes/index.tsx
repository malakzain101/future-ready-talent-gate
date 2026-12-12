import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { ensureCompanyAdmin } from "@/lib/admin.functions";
import { AuthShell } from "@/components/AuthShell";
import { PasswordInput } from "@/components/PasswordInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Sign in — Micro-Internship Skill Verifier" },
      { name: "description", content: "Sign in to apply to micro-internship tasks or manage your company's tasks." },
      { property: "og:title", content: "Micro-Internship & Real-World Skill Verifier" },
      { property: "og:description", content: "Real tasks, verified skills." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Login,
});

function Login() {
  const navigate = useNavigate();
  const ensureAdmin = useServerFn(ensureCompanyAdmin);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) { setError("Invalid credentials"); return; }
    setBusy(true);
    try {
      await ensureAdmin({ data: { email, password } }).catch(() => null);
      const { data, error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (err || !data.user) { setError("Invalid credentials"); return; }
      const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", data.user.id);
      const isCompany = roles?.some((r) => r.role === "company");
      navigate({ to: isCompany ? "/company" : "/student" });
    } finally { setBusy(false); }
  }

  return (
    <AuthShell side={<Intro />}>
      <h2 className="font-display text-3xl">Welcome back</h2>
      <p className="mt-1 text-sm text-muted-foreground">Students and the company admin sign in here.</p>
      <form onSubmit={submit} noValidate className="mt-6 space-y-4">
        <div className="space-y-1.5"><Label htmlFor="email">Email</Label><Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></div>
        <div className="space-y-1.5"><Label htmlFor="password">Password</Label><PasswordInput id="password" value={password} onChange={setPassword} /></div>
        {error && <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">{error}</p>}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
      </form>
      <p className="mt-6 text-sm text-muted-foreground">New student? <Link to="/register" className="font-medium text-primary underline-offset-4 hover:underline">Create a student account</Link></p>
    </AuthShell>
  );
}

function Intro() {
  return (
    <div className="max-w-md">
      <p className="text-sm uppercase tracking-[0.2em] opacity-80">Micro-Internship</p>
      <h1 className="mt-3 font-display text-5xl leading-tight">Real-world tasks.<br />Verified skills.</h1>
      <p className="mt-5 text-lg opacity-90">Browse company tasks, apply with your CV, submit your solution and get evaluated.</p>
    </div>
  );
}
