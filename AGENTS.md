# Agentic Engineering Guide — `nepal-in-motion`

This repository is a `pnpm` + Next.js 16 (App Router) monorepo powering the **Nepal in Motion** ecosystem (`nepalinmotion.com`). Every AI agent and subagent working in this repo must follow these conventions and verification gates.

---

## 1. Monorepo Architecture & Ownership Boundaries

| Path | Package | Dev Port | Responsibility |
|---|---|---|---|
| `apps/portal` | `@nepal-in-motion/portal` | `5170` | Umbrella hub (`nepalinmotion.com`) |
| `apps/walks` | `@nepal-in-motion/walks` | `5173` | 2.5D heritage maps, audio walks & studio editor |
| `apps/invites` | `@nepal-in-motion/invites` | `5174` | Verified experiences, host KYC & hazard alerts |
| `apps/accounts` | `@nepal-in-motion/accounts` | `5175` | Passwordless SSO (OAuth, Passkeys, Email OTP) |
| `apps/makes` | `@nepal-in-motion/makes` | `5176` | Made-in-Nepal goods & makers showcase |
| `apps/competes` | `@nepal-in-motion/competes` | `5177` | Trail races, hackathons, esports & challenges |
| `apps/invests` | `@nepal-in-motion/invests` | `5178` | Diaspora & local capital deal rooms |
| `apps/innovates` | `@nepal-in-motion/innovates` | `5179` | Open R&D, civic tech & climate telemetry labs |
| `packages/shared` | `@nepal-in-motion/shared` | — | Shared types, geo helpers, ecosystem URLs, catalog repo & `pillar-shell.css` |
| `packages/auth` | `@nepal-in-motion/auth` | — | Cross-subdomain Supabase SSO client & `<AccountBadge />` |
| `supabase/migrations` | — | — | Idempotent Postgres migrations & RLS policies |

Read the per-app `AGENTS.md` inside `apps/<name>/AGENTS.md` before editing that app.

---

## 2. Standard 5-Stage Agentic Workflow

1. **Specify** — For any non-trivial feature, create or update a spec in `docs/specs/<feature>.md` using [docs/specs/TEMPLATE.md](docs/specs/TEMPLATE.md).
2. **Plan & Decompose** — Inspect affected packages first. Identify exact files to modify and verify whether work touches shared packages (`packages/shared`, `packages/auth`) before spawning parallel workers.
3. **Implement in Small Slices** — Keep edits cohesive and scoped to the spec. Never silently expand scope or touch unrelated apps.
4. **Verify (Hard Gate)** — Run the full verification commands below and fix every failure before reporting completion.
5. **Review** — Audit `git diff` for security, SOLID/DRY adherence, edge cases, and env/migration impacts.

---

## 3. Multi-Agent Orchestration Rules

- **Default to 1 agent** for bug fixes and single-app changes (1–5 files).
- **Scale to 3–5 agents** only when work splits cleanly across independent package boundaries:
  - **Coordinator (1):** Owns the spec, sequence (`packages/*` first, then `apps/*`), integration, and final checks.
  - **Implementers (1–3):** Each owns a disjoint directory (e.g., `apps/walks` vs `apps/competes`). Never assign two write-enabled agents to the same file or package concurrently.
  - **Verifier / Reviewer (1):** Runs tests/E2E and reviews the diff independently of the implementer.
- **Shared-package rule:** Always land and build `packages/shared` or `packages/auth` changes *before* fanning out edits to dependent `apps/*`.

---

## 4. Non-Negotiable Verification Gate

Every change must pass before merge (enforced in `.github/workflows/ci.yml`):

```bash
pnpm lint        # Biome lint across all apps, packages, and scripts (0 warnings)
pnpm typecheck   # TypeScript strict check across all 10 workspaces
pnpm test        # Unit & API integration tests across all 10 workspaces
pnpm build       # Production builds for shared packages + all 8 Next.js apps
```

For targeted iteration inside one app:

```bash
pnpm --filter @nepal-in-motion/<app> typecheck
pnpm --filter @nepal-in-motion/<app> test
```

---

## 5. Key Codebase Conventions

- **Shared primitives first:** Reuse `NepalProvince`, `NEPAL_PROVINCES`, `LocalizedLabel`, `getEcosystemUrls()`, `matchesSearchQuery()`, `parseCommaList()`, `createGlobalStore()`, and `createPillarCatalogRepository()` from `@nepal-in-motion/shared` instead of re-implementing them per app.
- **Pillar styling:** Import `@nepal-in-motion/shared/styles/tokens.css` and `@nepal-in-motion/shared/styles/pillar-shell.css`, overriding only `--pillar-accent*` tokens and pillar-specific rules.
- **Cross-subdomain SSO:** Always use `@nepal-in-motion/auth` (`<AccountBadge />`, `useAuthSession`, `createServerSupabaseClient`). Never hardcode `localhost` URLs when `getEcosystemUrls()` applies.
- **Persistence:** New catalog/directory features should persist via Supabase Postgres (`supabase/migrations/`) with graceful in-memory fallback for offline/local tests.
- **Secrets:** Never commit `.env`, `.env.local`, `.env.dev`, or real keys. Document new variables in `.env.example`.
