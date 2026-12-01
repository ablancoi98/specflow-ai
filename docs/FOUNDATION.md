# Foundation

T01 establishes the Next.js App Router shell for SpecFlow AI. It is intentionally runnable without Supabase or environment variables; authentication, persistence, domain entities and business workflows start in T02 and later.

## Local commands

```bash
npm ci
npm run dev
npm run lint
npm run typecheck
npm test
npm run test:coverage
npx playwright install chromium
npm run test:e2e
npm run build
```

`npm run test:db` is an explicit N/A placeholder until T02 provisions the isolated database test harness. Unit coverage targets `src/lib/**/*.ts`; generated Next.js output and UI composition are excluded. CI uses Node 24.22.3 and no production credentials.
