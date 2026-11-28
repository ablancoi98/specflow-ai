# Agent workflow
1. Orchestrator prepares task packet: ID, requirements, acceptance, scope, gates and base status.
2. Actual Develop subagent implements and self-checks, returns report.
3. Actual Testing subagent independently inspects candidate, runs gates, optionally adds tests, returns findings and verdict.
4. Orchestrator forwards FAIL findings to Develop, waits, then requests Testing retest. Maximum three correction rounds. On BLOCKED stop. No concurrent writers. No fabricated failure if first review passes.
5. On PASS record reviewed candidate, sanitized evidence and actual commands; update backlog and traceability, stop for human review/commit. Any subsequent production/test changes need new review.
Use thread names/session references only if exposed by Codex; do not publish raw transcripts or credentials. The two custom TOML files register roles and reference the Markdown directives. Configuration reference: https://developers.openai.com/codex/subagents .
