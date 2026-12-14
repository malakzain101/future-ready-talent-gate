import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const uid = context.userId;
    const { data: roles } = await supabaseAdmin.from("user_roles").select("role").eq("user_id", uid);
    if (!roles?.some((r) => r.role === "student")) throw new Error("Only student accounts can be deleted here");
    for (const bucket of ["cvs", "avatars"]) {
      const { data: files } = await supabaseAdmin.storage.from(bucket).list(uid);
      if (files?.length) await supabaseAdmin.storage.from(bucket).remove(files.map((f) => `${uid}/${f.name}`));
    }
    for (const table of ["evaluations", "submissions", "task_openings", "applications"] as const) {
      const { error } = await supabaseAdmin.from(table).delete().eq("std_id", uid);
      if (error) throw new Error("Could not delete your data");
    }
    await supabaseAdmin.from("students").delete().eq("std_id", uid);
    await supabaseAdmin.from("user_roles").delete().eq("user_id", uid);
    const { error } = await supabaseAdmin.auth.admin.deleteUser(uid);
    if (error) throw new Error("Could not delete your account");
    return { ok: true };
  });
