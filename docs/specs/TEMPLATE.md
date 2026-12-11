# Feature Spec: <Feature Title>

- **Status:** Draft | Ready for Implementation | In Progress | Shipped
- **Owner:** <name>
- **Affected Packages:** e.g. `packages/shared`, `apps/invites`, `supabase/migrations`

---

## 1. Problem & Goal

Briefly explain the user problem and what success looks like in 2–4 sentences.

## 2. Non-Goals (Out of Scope)

List what this change will **not** do so agents stay tightly scoped.

- Non-goal 1
- Non-goal 2

## 3. Acceptance Criteria

Write concrete, testable behaviors:

- [ ] Criterion 1 (e.g. "POST `/api/...` validates payload and returns `201` with created record")
- [ ] Criterion 2 (e.g. "UI filters results by province and keyword in both EN and NE")
- [ ] Criterion 3 (e.g. "Passes `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`")

## 4. Technical Design & File Ownership

| Slice / Owner | Target Files | Notes |
|---|---|---|
| Shared / DB (run first) | `packages/shared/src/...`, `supabase/migrations/...` | Types, helpers, schema |
| App Implementation | `apps/<name>/src/...` | UI, API route, tests |

### Environment Variables / Migrations
- New env vars (add to `.env.example` & Vercel): _None / list here_
- Supabase SQL migrations: _None / `supabase/migrations/00X_....sql`_

## 5. Verification Plan

- **Unit / Integration Tests:** `pnpm --filter @nepal-in-motion/<app> test`
- **Manual / Browser Check:** Describe exact URL, click path, and expected result.
- **Full Gate:** `pnpm lint && pnpm typecheck && pnpm test && pnpm build`
