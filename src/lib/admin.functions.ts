import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// Provisions the single company admin account from secrets. Only acts when the
// exact configured email AND password are given, so it reveals nothing otherwise.
export const ensureCompanyAdmin = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ email: z.string().max(255), password: z.string().max(200) }).parse(d))
  .handler(async ({ data }) => {
    const email = process.env["COMPANY_ADMIN_EMAIL"]?.trim().toLowerCase();
    const password = process.env["COMPANY_ADMIN_PASSWORD"];
    if (!email || !password) return { ok: false };
    if (data.email.trim().toLowerCase() !== email || data.password !== password) return { ok: false };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: list } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 });
    let user = list?.users.find((u) => u.email?.toLowerCase() === email);
    if (!user) {
      const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
        email, password, email_confirm: true, app_metadata: { is_company: true },
      });
      if (error || !created.user) { console.error(error); return { ok: false }; }
      user = created.user;
    } else {
      await supabaseAdmin.auth.admin.updateUserById(user.id, { password, app_metadata: { is_company: true } });
    }
    await supabaseAdmin.from("user_roles").upsert({ user_id: user.id, role: "company" }, { onConflict: "user_id,role" });
    const { data: comp } = await supabaseAdmin.from("companies").select("comp_id").eq("user_id", user.id).maybeSingle();
    if (!comp) await supabaseAdmin.from("companies").insert({ user_id: user.id, comp_name: "Company", comp_email: email });
    return { ok: true };
  });
