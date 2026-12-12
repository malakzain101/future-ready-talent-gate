import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BriefcaseBusiness, LayoutDashboard, LogOut, UserRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { StudentAvatar } from "@/components/StudentAvatar";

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
    queryFn: async () => (await supabase.from("students").select("std_name, avatar_path").eq("std_id", user.id).maybeSingle()).data,
    enabled: !isCompany,
  });

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/", replace: true });
  }

  const dashboardLink = isCompany
    ? <Link to="/company" search={{ tab: "tasks" }} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground" activeProps={{ className: "bg-secondary text-secondary-foreground" }}><LayoutDashboard className="size-4" />Company</Link>
    : <Link to="/student" search={{ tab: "tasks" }} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground" activeProps={{ className: "bg-secondary text-secondary-foreground" }}><LayoutDashboard className="size-4" />Student</Link>;
  const profileLink = isCompany
    ? <Link to="/company" search={{ tab: "profile" }} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground" activeProps={{ className: "bg-secondary text-secondary-foreground" }}><UserRound className="size-4" />Company profile</Link>
    : <Link to="/student" search={{ tab: "profile" }} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground" activeProps={{ className: "bg-secondary text-secondary-foreground" }}><UserRound className="size-4" />Profile</Link>;

  return (
    <div className="min-h-screen md:grid md:grid-cols-[250px_1fr]">
      <aside className="flex flex-col border-b bg-card md:min-h-screen md:border-b-0 md:border-r">
        <div className="flex items-center gap-3 px-5 py-5">
          {isCompany ? <span className="flex size-10 items-center justify-center rounded-full bg-secondary"><BriefcaseBusiness className="size-5" /></span> : <StudentAvatar path={student?.avatar_path} name={student?.std_name ?? "Student"} />}
          <div><p className="font-display text-lg leading-tight">Micro-Internship</p><p className="text-xs text-muted-foreground">{isCompany ? "Company workspace" : "Student workspace"}</p></div>
        </div>
        <nav className="flex gap-2 px-4 pb-4 md:flex-col md:pt-4" aria-label="Workspace navigation">
          {dashboardLink}
          {profileLink}
        </nav>
        <div className="mt-auto border-t p-4">
          <Button variant="outline" className="w-full justify-start" onClick={signOut}><LogOut className="size-4" />Sign out</Button>
        </div>
      </aside>
      <main className="min-w-0 px-5 py-7 sm:px-8 md:px-10"><div className="mx-auto max-w-6xl"><Outlet /></div></main>
    </div>
  );
}
