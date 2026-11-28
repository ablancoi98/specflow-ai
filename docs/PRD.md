# Product requirements — SpecFlow AI v2
A single-owner workspace for software consultancies: from agreed requirements to delivery, with auditable scope changes and GitHub issue integration. Audience: project manager/developer; no real customer data. UI in English. No runtime LLM, billing, multi-user collaboration or mobile store publishing.
## Core user journeys
- RF-01: Sign in/out with email/password; protected workspace, invalid login feedback. Demo user precreated; no public signup required.
- RF-02: Create, view, edit, delete own projects; name, client label, description, status; search and filter, confirm deletion and cascade impact.
- RF-03: Manage specifications within a project, title/description/status and acceptance checklist. Show completion blockers. Complete only with at least one checked criterion and no unfinished tasks. Reopen explicitly before invalidating completed work.
- RF-04: Create/update/delete tasks linked to a specification, priority and status (todo/in_progress/in_review/done). Kanban columns with keyboard-friendly status control; drag optional. Persist after reload.
- RF-05: Record change requests, scope (in_scope/out_of_scope), rationale, estimate hours, cost in EUR, delivery impact days, approval status and decision note. New requests pending. Approval is a project-owner recording of an external client decision, not actual client authentication. Approved requests can be converted exactly once to a specification and initial task atomically; rejected/pending cannot. No payments or client notifications.
- RF-06: Link one public GitHub repository per project using owner/repo; display metadata and paginated issues (exclude pull requests); import selected issue into a task under a selected specification. Show duplicate/limit/error states, preserve already imported records. No write-back or OAuth.
- RF-07: Dashboard real counts, completion percentage (0 when no tasks), pending requests, recent activity; no hardcoded metrics. Record relevant status changes, approvals and imports with actor and timestamp; owner-readable only.
- RF-08: Accessible, responsive UI, empty/loading/error states, no exposed secrets, robust persistence and public production URL with demo credentials privately supplied.
## Demo path
Login → create project → create specification and criterion → create task → attempt completion (blocked) → finish task and criterion → complete → record out-of-scope request → approve → convert → link public repo and import issue → see dashboard/activity update.
## Scope control
T01–T05 and public delivery are essentials. T06–T08 are planned differentiators; if schedule pressure arises, request human scope decision, disclose omissions, never claim unbuilt features. CSV, drag-and-drop, runtime AI, mobile stores are optional and excluded from baseline.
