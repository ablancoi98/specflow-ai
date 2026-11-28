# Merge into generated .gitignore
```gitignore
.env*
!.env.example
node_modules/
.next/
coverage/
playwright-report/
test-results/
playwright/.auth/
supabase/.temp/
*.local
```
Do not ignore .codex/, agents/, docs/, prompts/, or SQL migrations. Review `git check-ignore .env.local` and `git status --short` before committing.
