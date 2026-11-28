# Business rules and acceptance checks
| ID | Invariant / acceptance test |
|---|---|
| BR-001 | Two authenticated users: B cannot read/update/delete A's project or any descendant, even via direct Supabase requests. Anonymous denied. |
| BR-002 | Completion requires at least one acceptance criterion and all checked. Direct DB/API bypass rejected. Uncheck/add/delete criteria that would invalidate completion rejected until reopening. |
| BR-003 | Completion requires all tasks done (zero tasks allowed); adding/reopening unfinished tasks to completed spec rejected. Concurrent completion vs child mutation preserves invariant. |
| BR-004 | Only approved requests can create backlog work via conversion, atomically creating specification and initial task, same project. Concurrent retries return existing conversion or controlled conflict. |
| BR-005 | Rejected/pending requests cannot convert; decisions terminal, decision note required; direct mutation cannot forge conversion or change approved source. |
| BR-006 | Hours, EUR and impact days nonnegative, bounded and validated at DB and server; reject invalid decimals/integers and malformed inputs. |
| BR-007 | Same GitHub issue cannot be imported twice into same project, including concurrent requests; different projects allowed. PRs excluded. |
| BR-008 | GitHub 404/403/429/timeout/malformed response shows recoverable error; local data still accessible. No arbitrary outbound host or secret leakage. |
| BR-009 | Every server operation checks identity/authorization; RLS remains effective for direct access; child foreign keys cannot cross owners. |
| BR-010 | Relevant state changes, approvals and imports produce atomic activity entries with real actor; users cannot forge or edit history. |
