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
COPY apps/portal/package.json ./apps/portal/package.json
COPY apps/invites/package.json ./apps/invites/package.json
COPY apps/walks/package.json ./apps/walks/package.json
COPY apps/makes/package.json ./apps/makes/package.json
COPY apps/competes/package.json ./apps/competes/package.json
COPY apps/invests/package.json ./apps/invests/package.json
COPY apps/innovates/package.json ./apps/innovates/package.json
COPY apps/accounts/package.json ./apps/accounts/package.json
COPY packages/shared/package.json ./packages/shared/package.json
COPY packages/auth/package.json ./packages/auth/package.json

RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile

# ---------------------------------------------------------------------------
# Stage 2: dev — hot-reloading development container
# ---------------------------------------------------------------------------
FROM deps AS dev

ENV NODE_ENV=development

COPY . .

RUN pnpm --filter @nepal-in-motion/shared build && pnpm --filter @nepal-in-motion/auth build

EXPOSE 5170 5173 5174 5175 5176 5177 5178 5179

CMD ["sleep", "infinity"]

# ---------------------------------------------------------------------------
# Stage 3: builder — compile shared packages and production Next.js apps
# ---------------------------------------------------------------------------
FROM deps AS builder

COPY . .

RUN pnpm build

# ---------------------------------------------------------------------------
# Stage 4: dev-server — lightweight runtime serving built walks PWA + /api routes
# ---------------------------------------------------------------------------
FROM base AS dev-server

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=4173

COPY --from=builder /app/package.json /app/pnpm-lock.yaml /app/pnpm-workspace.yaml ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/shared/package.json ./packages/shared/package.json
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/packages/auth/package.json ./packages/auth/package.json
COPY --from=builder /app/packages/auth/dist ./packages/auth/dist
COPY --from=builder /app/apps/walks/package.json ./apps/walks/package.json
COPY --from=builder /app/apps/walks/node_modules ./apps/walks/node_modules
COPY --from=builder /app/apps/walks/next.config.ts ./apps/walks/next.config.ts
COPY --from=builder /app/apps/walks/public ./apps/walks/public
COPY --from=builder /app/apps/walks/.next ./apps/walks/.next

EXPOSE 4173

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:4173/').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["pnpm", "--filter", "@nepal-in-motion/walks", "exec", "next", "start", "-H", "0.0.0.0", "-p", "4173"]
