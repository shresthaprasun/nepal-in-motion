# Nepal Invites Monorepo

A `pnpm` workspace monorepo for the **Nepal Invites** platform (Next.js 16 App Router), featuring the main experience & safety web platform in `apps/web`, the mobile-first heritage audio walk PWA in `apps/walk`, and shared domain/geospatial/UI token utilities in `packages/shared`.

## Workspace Structure

- `apps/web` (`@nepal-invites/web`) — Main Nepal Invites platform web app (Discovery Portal, Host KYC/KYB Onboarding & Dashboard, Admin KYC & Geofence Safety Panel)
- `apps/walk` (`@nepal-invites/walk`) — Mobile-first self-guided heritage audio walk PWA (Pashupatinath & Kathmandu Valley)
- `packages/shared` (`@nepal-invites/shared`) — Shared TypeScript domain types, Nepal Invites platform constants/safety/refund helpers, and Leaflet `CRS.Simple` geo projection utilities
- `docs/` — WalkLikeLocals specs (`docs/walk/*.md`) and Nepal Invites platform specs (`docs/platform/*.md`)

## Quick Commands

```bash
pnpm install
pnpm build
pnpm typecheck
pnpm lint
pnpm test
pnpm test:e2e
```

## Nix-Managed Scripting & DevShell

All development, Docker, and dev-server deployment scripts are managed in `flake.nix`.

Enter the reproducible dev shell (puts `node`, `pnpm`, `docker`, `openssh`, `rsync`, and all `ni-*` scripts on `PATH`):

```bash
nix develop
ni-help
```

Or run any script directly via `nix run`:

```bash
# Local workspace
nix run .#dev            # Build @nepal-invites/shared & start Vite dev server
nix run .#build          # Build all workspace packages
nix run .#check          # Run typecheck, lint, and unit tests
nix run .#test-e2e       # Run end-to-end tests

# Docker local development (container-first workflow)
pnpm dev:local           # Build & start dev container in background (keeps deps inside Docker)
pnpm dev:local:start     # Run Vite dev server inside the running container (http://localhost:5173)
pnpm dev:local:shell     # Open an interactive bash shell inside the container
pnpm dev:local:exec ...  # Run any command inside the container (e.g. pnpm dev:local:exec pnpm test)
pnpm dev:local:down      # Stop & remove local dev container

# Dev-server preview & deployment
pnpm deploy:dev:test     # Build & run dev-server image locally on http://localhost:4173
pnpm deploy:dev          # Build & deploy container to remote dev server over SSH
nix run .#deploy-status  # Check container status & HTTP health on dev server
nix run .#deploy-logs    # Tail container logs from dev server
```

### Dev Server Deployment Setup

1. Copy `.env.example` to `.env` and fill in `DEV_SERVER_HOST`, `DEV_SERVER_USER`, `DEV_SERVER_DIR`, and any runtime secrets (`ENTITLEMENT_SECRET`, Stripe/Resend keys).
2. Place a matching `.env` in `DEV_SERVER_DIR` on the remote dev server for runtime secrets.
3. Run `nix run .#deploy-dev`.
   - `DEPLOY_MODE=image` (default): builds the `dev-server` Docker image locally (`DOCKER_PLATFORM=linux/amd64`), streams it over SSH via `docker save | gzip | ssh ... docker load` (no external container registry required), and restarts `docker-compose.dev-server.yml`.
   - `DEPLOY_MODE=sync`: `rsync`s the workspace to `DEV_SERVER_DIR` and builds/restarts remotely.
