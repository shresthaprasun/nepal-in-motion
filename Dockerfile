# syntax=docker/dockerfile:1.7

FROM node:24-bookworm-slim AS base

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
ENV CI=true

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@11.9.0 --activate

# ---------------------------------------------------------------------------
# Stage 1: deps — install workspace dependencies with pnpm store cache
# ---------------------------------------------------------------------------
FROM base AS deps

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/walk/package.json ./apps/walk/package.json
COPY packages/shared/package.json ./packages/shared/package.json
COPY apps/web/package.json ./apps/web/package.json

RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile

# ---------------------------------------------------------------------------
# Stage 2: dev — hot-reloading development container
# ---------------------------------------------------------------------------
FROM deps AS dev

ENV NODE_ENV=development

COPY . .

RUN pnpm --filter @nepal-invites/shared build

EXPOSE 5173

CMD ["sleep", "infinity"]

# ---------------------------------------------------------------------------
# Stage 3: builder — compile shared package and production walk PWA bundle
# ---------------------------------------------------------------------------
FROM deps AS builder

COPY . .

RUN pnpm build

# ---------------------------------------------------------------------------
# Stage 4: dev-server — lightweight runtime serving built PWA + /api routes
# ---------------------------------------------------------------------------
FROM base AS dev-server

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4173

COPY --from=builder /app/package.json /app/pnpm-lock.yaml /app/pnpm-workspace.yaml ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/shared/package.json ./packages/shared/package.json
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/apps/walk/package.json ./apps/walk/package.json
COPY --from=builder /app/apps/walk/node_modules ./apps/walk/node_modules
COPY --from=builder /app/apps/walk/vite.config.ts ./apps/walk/vite.config.ts
COPY --from=builder /app/apps/walk/server ./apps/walk/server
COPY --from=builder /app/apps/walk/dist ./apps/walk/dist

EXPOSE 4173

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:4173/').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["pnpm", "--filter", "@nepal-invites/walk", "exec", "vite", "preview", "--host", "0.0.0.0", "--port", "4173", "--strictPort"]
