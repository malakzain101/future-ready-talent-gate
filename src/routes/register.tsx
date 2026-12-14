import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Check, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AuthShell } from "@/components/AuthShell";
import { PasswordInput } from "@/components/PasswordInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { checkPassword, isStrongPassword } from "@/lib/password";
import { birthDateError, maxBirthDate } from "@/lib/student-rules";
import { isValidUsername, normalizeUsername } from "@/lib/username";

export const Route = createFileRoute("/register")({
  head: () => ({
    meta: [
      { title: "Student registration — Micro-Internship" },
      { name: "description", content: "Create a student account to apply to micro-internship tasks." },
      { property: "og:title", content: "Student registration — Micro-Internship" },
      { property: "og:description", content: "Create a student account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Register,
});

function Register() {
  const [f, setF] = useState({ first_name: "", second_name: "", username: "", email: "", date_of_birth: "", std_uni: "", phone: "" });
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!f.first_name.trim() || !f.second_name.trim() || !f.username.trim() || !f.email.trim() || !f.date_of_birth || !password || !confirm) { setError("Please fill in all required fields"); return; }
    if (!isValidUsername(f.username)) { setError("Username must be 3–30 characters using lowercase letters, numbers, and underscores only"); return; }
    const dobErr = birthDateError(f.date_of_birth);
    if (dobErr) { setError(dobErr); return; }
    if (!isStrongPassword(password)) { setError("Password doesn't meet the requirements"); return; }
    if (password !== confirm) { setError("Passwords do not match"); return; }
    setBusy(true);
    const { error: err } = await supabase.auth.signUp({
      email: f.email.trim(), password,
      options: { emailRedirectTo: window.location.origin, data: { std_name: `${f.first_name.trim()} ${f.second_name.trim()}`, username: normalizeUsername(f.username), date_of_birth: f.date_of_birth, std_uni: f.std_uni.trim(), phone: f.phone.trim() } },
    });
    setBusy(false);
    if (err) {
      setError(err.message.toLowerCase().includes("database error saving new user") ? "This username is already taken. Please choose another one." : err.message);
      return;
    }
    setDone(true);
  }

  const checks = checkPassword(password);
  return (
    <AuthShell side={<div className="max-w-md"><h1 className="font-display text-5xl leading-tight">Join as a student</h1><p className="mt-5 text-lg opacity-90">Company accounts are not created here — the company uses its single admin login.</p></div>}>
      {done ? (
        <div><h2 className="font-display text-3xl">Check your email</h2><p className="mt-2 text-muted-foreground">Confirm your address from the link we sent, then sign in.</p><Link to="/" className="mt-6 inline-block font-medium text-primary">Back to sign in</Link></div>
      ) : (
        <>
          <h2 className="font-display text-3xl">Create student account</h2>
          <form onSubmit={submit} noValidate className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5"><Label htmlFor="fn">First name *</Label><Input id="fn" value={f.first_name} onChange={set("first_name")} maxLength={50} /></div>
            <div className="space-y-1.5"><Label htmlFor="sn">Second name *</Label><Input id="sn" value={f.second_name} onChange={set("second_name")} maxLength={50} /></div>
            <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="username">Username *</Label><Input id="username" value={f.username} onChange={set("username")} maxLength={30} autoCapitalize="none" autoComplete="username" placeholder="e.g. omar_dev" /><p className="text-xs text-muted-foreground">3–30 lowercase letters, numbers, or underscores. This is separate from your first and second names.</p></div>
            <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="email">Email *</Label><Input id="email" type="email" value={f.email} onChange={set("email")} maxLength={255} /></div>
            <div className="space-y-1.5"><Label htmlFor="dob">Date of birth *</Label><Input id="dob" type="date" max={maxBirthDate()} value={f.date_of_birth} onChange={set("date_of_birth")} aria-invalid={!!birthDateError(f.date_of_birth)} />{birthDateError(f.date_of_birth) && <p className="text-xs text-destructive">{birthDateError(f.date_of_birth)}</p>}</div>
            <div className="space-y-1.5"><Label htmlFor="phone">Phone</Label><Input id="phone" value={f.phone} onChange={set("phone")} maxLength={30} /></div>
            <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="uni">University</Label><Input id="uni" value={f.std_uni} onChange={set("std_uni")} maxLength={150} /></div>
            <div className="space-y-1.5"><Label htmlFor="pw">Password *</Label><PasswordInput id="pw" value={password} onChange={setPassword} autoComplete="new-password" /></div>
            <div className="space-y-1.5"><Label htmlFor="pw2">Confirm password *</Label><PasswordInput id="pw2" value={confirm} onChange={setConfirm} autoComplete="new-password" /></div>
            <ul className="grid gap-1 text-sm sm:col-span-2 sm:grid-cols-2">
              {checks.map((c) => <li key={c.label} className={`flex items-center gap-1.5 ${c.ok ? "text-success" : "text-muted-foreground"}`}>{c.ok ? <Check className="size-4" /> : <X className="size-4" />}{c.label}</li>)}
              <li className={`flex items-center gap-1.5 ${confirm && confirm === password ? "text-success" : "text-muted-foreground"}`}>{confirm && confirm === password ? <Check className="size-4" /> : <X className="size-4" />}Passwords match</li>
            </ul>
            {error && <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive sm:col-span-2">{error}</p>}
            <Button type="submit" className="sm:col-span-2" disabled={busy}>{busy ? "Creating…" : "Create account"}</Button>
          </form>
          <p className="mt-6 text-sm text-muted-foreground">Already registered? <Link to="/" className="font-medium text-primary">Sign in</Link></p>
        </>
      )}
    </AuthShell>
  );
}
