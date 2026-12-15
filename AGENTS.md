<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- CV screening score is computed in the `screen_application` DB trigger, never in the client — students cannot forge scores.
- The single company admin is provisioned by `ensureCompanyAdmin` from secrets on login; the signup trigger skips users with app_metadata.is_company.
- Roles live in `user_roles` (company/student) checked via `has_role`.
- Task access for students is gated in RLS by `cv_accepted()`; profile CV is screened by the `screen_student_cv` trigger — never trust client status.
- Automatic solution evaluation runs only in `submitSolution` through Lovable AI; the server computes the 70% pass result from requirement evidence, and clients never write automatic evaluations.
- Task opening timestamps live in `task_openings`, separate from protected application decisions; students insert their own opening once and companies read it.
- No company approval: `screen_application` trigger inserts every application as Accepted (CV must be accepted), copying profile CV data; `openTaskForWork` creates it on Start Task.
- Age (18+) and GPA (0–4.00) rules live in `src/lib/student-rules.ts`; DB trigger `validate_student_dob` enforces 18+ too.
- `eligibility_email_sent_at` (on `students`, the profile table) is set only via `claim_eligibility()` RPC, which re-counts passed evaluations server-side.
- Account deletion runs in `deleteMyAccount` server fn with the admin client (rows, storage, auth user).

- Company recommendation badges use the shared ten-passed-task threshold and a database count scoped to the student; never equate a single passed submission with recommendation.
- Render private CV PDFs with client-loaded PDF.js in CvViewer, using authenticated storage downloads and revoked object URLs; do not embed the browser PDF plugin or upload CVs to external viewers.
- CompanyTaskDetails owns task-detail editing and confirmed deletion, invalidating affected lists and metrics so all entry points stay consistent.
- CompanyLogo uses the cropped background brand asset when no custom logo is uploaded, keeping the sidebar, Home and profile consistent.
