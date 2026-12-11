# Nepal in Motion (`nepalinmotion.com`)

A `pnpm` + Next.js 16 (App Router) monorepo powering the **Nepal in Motion** umbrella ecosystem—six interconnected civic, cultural, and economic platforms sharing one passwordless SSO account across `*.nepalinmotion.com`.

## Ecosystem Architecture

| App / Package | Package Name | Domain | Local Port | Status |
|---|---|---|---|---|
| `apps/portal` | `@nepal-in-motion/portal` | `nepalinmotion.com` | `5170` | Live (Umbrella Hub) |
| `apps/invites` | `@nepal-in-motion/invites` | `invites.nepalinmotion.com` | `5174` | Live (Experiences, Host KYC & Safety) |
| `apps/walks` | `@nepal-in-motion/walks` | `walks.nepalinmotion.com` | `5173` | Live (2.5D Heritage Maps & Audio Tours) |
| `apps/makes` | `@nepal-in-motion/makes` | `makes.nepalinmotion.com` | `5176` | Live (Made-in-Nepal Goods & Makers) |
| `apps/competes` | `@nepal-in-motion/competes` | `competes.nepalinmotion.com` | `5177` | Live (Trail Races, Hackathons, Esports & Challenges) |
| `apps/invests` | `@nepal-in-motion/invests` | `invests.nepalinmotion.com` | `5178` | Live (Diaspora & Local Capital for Nepali Founders & SMEs) |
| `apps/innovates` | `@nepal-in-motion/innovates` | `innovates.nepalinmotion.com` | `5179` | Live (Open R&D, Civic Tech & Himalayan Climate Labs) |
| `apps/accounts` | `@nepal-in-motion/accounts` | `accounts.nepalinmotion.com` | `5175` | Live (Passwordless SSO: Google, Facebook, Passkeys, Email OTP) |
| `packages/shared` | `@nepal-in-motion/shared` | — | — | Shared domain types, geo projection & design tokens |
| `packages/auth` | `@nepal-in-motion/auth` | — | — | Shared Supabase SSR/browser client & `<AccountBadge />` |

## Quick Commands

```bash
pnpm install
pnpm build
pnpm typecheck
pnpm lint
pnpm test
pnpm test:e2e:invites
pnpm test:e2e:walks
```

Run all apps together (`pnpm dev`) or any individual app locally:

```bash
pnpm dev:portal     # http://localhost:5170
pnpm dev:walks      # http://localhost:5173
pnpm dev:invites    # http://localhost:5174
pnpm dev:accounts   # http://localhost:5175
pnpm dev:makes      # http://localhost:5176
pnpm dev:competes   # http://localhost:5177
pnpm dev:invests    # http://localhost:5178
pnpm dev:innovates  # http://localhost:5179
```

## Docker & Nix Development

```bash
pnpm dev:local                      # Build & start container in background
pnpm dev:local:start                # Start ALL apps inside Docker (5170, 5173-5179)
pnpm dev:local:start portal         # Or start a single app (invites, walks, makes, competes, invests, innovates, accounts)
pnpm dev:local:shell                # Open bash inside container
pnpm dev:local:exec pnpm test       # Run any command inside container
pnpm dev:local:down                 # Stop container
```

## Vercel Deployment (Build Commands)

Each app deploys as its own Vercel project from this repo with its **Root Directory** set to `apps/<name>`:

- `apps/portal` → `cd ../.. && pnpm --filter @nepal-in-motion/portal... build` (`nepalinmotion.com`)
- `apps/invites` → `cd ../.. && pnpm --filter @nepal-in-motion/invites... build` (`invites.nepalinmotion.com`)
- `apps/walks` → `cd ../.. && pnpm --filter @nepal-in-motion/walks... build` (`walks.nepalinmotion.com`)
- `apps/makes` → `cd ../.. && pnpm --filter @nepal-in-motion/makes... build` (`makes.nepalinmotion.com`)
- `apps/competes` → `cd ../.. && pnpm --filter @nepal-in-motion/competes... build` (`competes.nepalinmotion.com`)
- `apps/invests` → `cd ../.. && pnpm --filter @nepal-in-motion/invests... build` (`invests.nepalinmotion.com`)
- `apps/innovates` → `cd ../.. && pnpm --filter @nepal-in-motion/innovates... build` (`innovates.nepalinmotion.com`)
- `apps/accounts` → `cd ../.. && pnpm --filter @nepal-in-motion/accounts... build` (`accounts.nepalinmotion.com`)
