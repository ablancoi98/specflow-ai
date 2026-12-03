# Backlog
All tasks initially PENDING. Orchestrator updates only after actual independent review.

## T01 — Foundation
Status: COMPLETE (independent PASS)
Prerequisite: None
Scope: Establish Next.js foundation, versions, scripts, CI, test harness, shared UI shell and smoke tests. Verify real agents preflight.
Acceptance: Foundation smoke, lint/typecheck/test/build, browser smoke; DB N/A.
Evidence: docs/reviews/T01.md

## T02 — Authentication and database
Status: COMPLETE (independent PASS)
Prerequisite: T01
Scope: Create versioned schema for core entities, RLS, SSR login/logout, route protection and isolated test users; additional feature tables may arrive later.
Acceptance: RF-01, BR-001, BR-009; direct cross-user/anon tests.
Evidence: docs/reviews/T02.md; commit `6a0d140764ca9f908175348d14bcaa9dc38901aa`; GitHub Actions workflow `47151660426`

## T03 — Projects
Status: COMPLETE (independent PASS)
Prerequisite: T02
Scope: Implement project CRUD, client label, search/filter, deletion confirmation and persistence.
Acceptance: RF-02, BR-001, BR-009; two-user CRUD and reload.
Evidence: docs/reviews/T03.md; commit `a1a1d5f0a1ed5d21a6d134a309f1f89bea2f47a0`; GitHub Actions workflow `47176253606`

## T04 — Specifications
Status: PENDING
Prerequisite: T03
Scope: Implement specs and criteria CRUD, completion/reopen rules including child invalidation and concurrency. Coordinate task table from T02.
Acceptance: RF-03, BR-002, BR-003; direct DB and race tests.
Evidence: docs/reviews/T04.md (not created yet)

## T05 — Tasks
Status: PENDING
Prerequisite: T04
Scope: Implement task board, status controls, priority and persistence; enforce completion invariants on child mutation.
Acceptance: RF-04, BR-003, BR-009; E2E board and direct bypass.
Evidence: docs/reviews/T05.md (not created yet)

## T06 — Scope changes
Status: PENDING
Prerequisite: T05
Scope: Implement change requests, decision notes, estimates, atomic approved conversion and provenance.
Acceptance: RF-05, BR-004–006; pending/rejected/concurrent conversion tests.
Evidence: docs/reviews/T06.md (not created yet)

## T07 — GitHub integration
Status: PENDING
Prerequisite: T06
Scope: Implement public repo adapter, metadata/issues, import into selected spec, dedupe and recoverable errors.
Acceptance: RF-06, BR-007–009; mocked faults and real public smoke.
Evidence: docs/reviews/T07.md (not created yet)

## T08 — Dashboard and activity
Status: PENDING
Prerequisite: T07
Scope: Add real metrics, responsive polish and audit history. Ensure earlier state changes are logged from their initial migrations or document migration gap; never fabricate historical entries.
Acceptance: RF-07, BR-010; metric, transaction, actor and history tests.
Evidence: docs/reviews/T08.md (not created yet)

## T09 — Quality assurance
Status: PENDING
Prerequisite: T08
Scope: Run full regression, security, concurrency, accessibility, mobile and production build; fix all blocking findings through agents.
Acceptance: All RF/BR; full isolated DB + E2E + coverage.
Evidence: docs/reviews/T09.md (not created yet)

## T10 — Release
Status: PENDING
Prerequisite: T09
Scope: Prepare README, demo seed, delivery evidence, deployment and public URL checks. Human performs or explicitly authorizes external changes.
Acceptance: RF-08; CI, production incognito and demo smoke; no PASS until evidence.
Evidence: docs/reviews/T10.md (not created yet)
