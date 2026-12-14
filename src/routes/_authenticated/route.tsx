import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, ClipboardCheck, FileCheck2, Home, ListChecks, LogOut, UserRound } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { StudentAvatar } from "@/components/StudentAvatar";
import { CompanyLogo } from "@/components/CompanyLogo";
import paper from "@/assets/kodar-paper.jpg.asset.json";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/" });
    return { user: data.user };
  },
  component: Layout,
});

function Layout() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: roles = [] } = useQuery({
    queryKey: ["my-roles", user.id],
    queryFn: async () => (await supabase.from("user_roles").select("role").eq("user_id", user.id)).data ?? [],
  });
  const isCompany = roles.some((role) => role.role === "company");
  const { data: student } = useQuery({
    queryKey: ["student-summary", user.id],
    queryFn: async () => (await supabase.from("students").select("std_name, username, avatar_path").eq("std_id", user.id).maybeSingle()).data,
    enabled: !isCompany,
  });
  const { data: company } = useQuery({
    queryKey: ["company-summary", user.id],
    queryFn: async () => (await supabase.from("companies").select("comp_name, logo_path").eq("user_id", user.id).maybeSingle()).data,
    enabled: isCompany,
  });

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  }

  const linkCls = "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground";
  const active = { className: "bg-secondary text-secondary-foreground" };
  const nav = isCompany ? <>
    <Link to="/company" search={{ tab: "home" }} className={linkCls} activeProps={active}><Home className="size-4" />Home</Link>
    <Collapsible defaultOpen>
      <CollapsibleTrigger className={linkCls + " w-full group"}><ListChecks className="size-4" />Tasks<ChevronDown className="ml-auto size-4 transition-transform group-data-[state=open]:rotate-180" /></CollapsibleTrigger>
      <CollapsibleContent className="ml-6 mt-1 flex flex-col gap-1 border-l pl-2">
        <Link to="/company" search={{ tab: "tasks" }} className={linkCls} activeProps={active}>Manage Tasks</Link>
        <Link to="/company" search={{ tab: "apps" }} className={linkCls} activeProps={active}><ClipboardCheck className="size-4" />Review Applications</Link>
        <Link to="/company" search={{ tab: "subs" }} className={linkCls} activeProps={active}><FileCheck2 className="size-4" />Submissions</Link>
      </CollapsibleContent>
    </Collapsible>
    <Link to="/company" search={{ tab: "profile" }} className={linkCls} activeProps={active}><UserRound className="size-4" />Company Profile</Link>
  </> : <>
    <Link to="/student" search={{ tab: "home" }} className={linkCls} activeProps={active}><Home className="size-4" />Home</Link>
    <Collapsible defaultOpen>
      <CollapsibleTrigger className={linkCls + " w-full group"}><ListChecks className="size-4" />Tasks<ChevronDown className="ml-auto size-4 transition-transform group-data-[state=open]:rotate-180" /></CollapsibleTrigger>
      <CollapsibleContent className="ml-6 mt-1 flex flex-col gap-1 border-l pl-2">
        <Link to="/student" search={{ tab: "tasks" }} className={linkCls} activeProps={active}>Browse tasks</Link>
        <Link to="/student" search={{ tab: "apps" }} className={linkCls} activeProps={active}>My applications</Link>
      </CollapsibleContent>
    </Collapsible>
    <Link to="/student" search={{ tab: "profile" }} className={linkCls} activeProps={active}><UserRound className="size-4" />Profile</Link>
  </>;

  return (
    <div className="min-h-screen md:grid md:grid-cols-[250px_1fr]">
      <aside className="flex flex-col border-b bg-card md:min-h-screen md:border-b-0 md:border-r">
        <div className="flex items-center gap-3 px-5 py-5">
          {isCompany ? <Link to="/company" search={{ tab: "home" }} title="Company home" className="shrink-0 rounded-full"><CompanyLogo path={company?.logo_path} name={company?.comp_name ?? "Company"} /></Link> : <Link to="/student" search={{ tab: "profile" }} title="Open profile" className="shrink-0 rounded-full"><StudentAvatar path={student?.avatar_path} name={student?.std_name ?? "Student"} /></Link>}
          <div className="min-w-0">{isCompany ? <Link to="/company" search={{ tab: "home" }} className="block hover:underline"><span className="block font-display text-lg leading-tight">Microtask</span><span className="block text-xs text-muted-foreground">Company workspace</span></Link> : <Link to="/student" search={{ tab: "profile" }} title="Open profile" className="block hover:underline"><span className="block truncate font-display text-lg leading-tight">{student?.std_name || "Student"}</span>{student?.username && <span className="block truncate text-xs text-muted-foreground">@{student.username}</span>}</Link>}</div>
        </div>
        <nav className="flex gap-2 px-4 pb-4 md:flex-col md:pt-4" aria-label="Workspace navigation">
          {nav}
        </nav>
        <div className="mt-auto border-t p-4">
          <Button variant="outline" className="w-full justify-start" onClick={signOut}><LogOut className="size-4" />Sign out</Button>
        </div>
      </aside>
      <main className="min-w-0 bg-cover bg-center bg-fixed px-5 py-7 sm:px-8 md:px-10" style={{ backgroundImage: `url(${paper.url})` }}><div className="mx-auto max-w-6xl"><Outlet /></div></main>
    </div>
  );
}
