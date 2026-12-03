# Traceability
Test IDs below are planned, not implemented. Add actual file/test names and review links after verification.

## T01 verified acceptance

| Acceptance | Evidence | Status |
|---|---|---|
| Foundation smoke and accessible shell | `tests/e2e/foundation.spec.ts`; GitHub Actions browser job 142617542531 | PASS |
| Lint, typecheck, formatting, unit/component tests, coverage and build | GitHub Actions quality job 142617209628 | PASS |
| Reproducible install | `npm ci` in quality and browser jobs | PASS |
| Browser installation and E2E smoke | `npx playwright install --with-deps chromium`; 1/1 Playwright test passed | PASS |
| Database gate | N/A until T02 | N/A |

Review: `docs/reviews/T01.md`; commit `a4da39f3311c2cd48bd1ec14f415748453b737dc`.

| Requirement | Phase | Planned test | Status |
|---|---|---|---|
| RF-01 | T02 | `tests/e2e/auth.spec.ts` AUTH-01; CI workflow 47151660426 | PASS |
| RF-02 | T03 | `src/app/projects/`, `tests/projects-validation.test.ts`; workflow 47176253606 | PASS |
| RF-03 | T04 | SPEC-01 | PENDING |
| RF-04 | T05 | TASK-01 | PENDING |
| RF-05 | T06 | CR-01 | PENDING |
| RF-06 | T07 | GH-01 | PENDING |
| RF-07 | T08 | DASH-01 | PENDING |
| RF-08 | T09/T10 | RELEASE-01 | PENDING |
| BR-001 | T02/T03 | T02 RLS-01; T03 project isolation in workflow 47176253606 | PASS for T02/T03 |
| BR-002 | T04 | SPEC-02 | PENDING |
| BR-003 | T04/T05 | SPEC-03 | PENDING |
| BR-004 | T06 | CR-02 | PENDING |
| BR-005 | T06 | CR-03 | PENDING |
| BR-006 | T06 | CR-04 | PENDING |
| BR-007 | T07 | GH-02 | PENDING |
| BR-008 | T07 | GH-03 | PENDING |
| BR-009 | T02–T09 | T02 AUTHZ-01; T03 project authorization in workflow 47176253606 | PASS for T02/T03 |
| BR-010 | T08 | AUDIT-01 | PENDING |

## T02 verified acceptance

| Acceptance | Evidence | Status |
|---|---|---|
| RF-01 authentication, protected route, reload persistence and logout | `tests/e2e/auth.spec.ts`; GitHub Actions workflow 47151660426; 5/5 Playwright | PASS |
| BR-001 anonymous and two-user read/update/delete isolation | `scripts/test-db.mjs`; isolated local Supabase database job in workflow 47151660426 | PASS |
| BR-009 identity and ownership authorization with RLS | Migration policies, direct Supabase checks, workflow 47151660426 | PASS |
| Mandatory quality gates | Workflow 47151660426; local Testing checks in `docs/reviews/T02.md` | PASS |

Review: `docs/reviews/T02.md`; candidate commit `6a0d140764ca9f908175348d14bcaa9dc38901aa`.

## T03 verified acceptance

| Acceptance | Evidence | Status |
|---|---|---|
| RF-02 project CRUD, search/filter, confirmation and persistence | `src/app/projects/`, `tests/projects-validation.test.ts`, human browser verification, workflow 47176253606 | PASS |
| BR-001 anonymous and cross-user project isolation | Local Supabase RLS checks in workflow 47176253606 | PASS |
| BR-009 ownership-scoped project authorization | Server actions, RLS and workflow 47176253606 | PASS |
| Mandatory quality gates | Independent Testing checks and workflow 47176253606 | PASS |

Review: `docs/reviews/T03.md`; candidate commit `a1a1d5f0a1ed5d21a6d134a309f1f89bea2f47a0`.
