# Feature Spec: Unified User Identity, Invites Host Types & Walks Roles

- **Status:** Shipped
- **Owner:** Prasun Shrestha
- **Affected Packages:** `supabase/migrations`, `packages/shared`, `packages/auth`, `apps/accounts`, `apps/invites`, `apps/walks`

---

## 1. Problem & Goal

Users currently authenticate via passwordless SSO on `account.nepalinmotion.com`, while `public.profiles` only tracks a single coarse `role` (`participant | host | admin`) and `apps/walks` relies on link-based editor capabilities.

The goal is to establish a single, consistent user identity and role model across the Nepal in Motion ecosystem:
1. **Persistent Cross-App SSO:** Logging in once keeps the user authenticated across all `*.nepalinmotion.com` apps (`portal`, `invites`, `walks`, `makes`, `competes`, `invests`, `innovates`, `accounts`), and signing out clears the session everywhere.
2. **Nepal Invites Host Types:** Support three distinct host types — **`individual`**, **`group`**, and **`organization`** — driving onboarding/KYC/KYB requirements and host profile badges.
3. **Nepal Walks Roles:** Support three explicit user roles — **`admin`**, **`editor`**, and **`visitor`** — governing heritage studio editing, site creation, and read-only walk access.

---

## 2. Non-Goals (Out of Scope)

- Password-based authentication (ecosystem remains strictly passwordless: OAuth, Passkeys, Email OTP).
- Automated government ID / OCR document verification API integrations (manual/admin KYC review remains in scope).
- Per-stop granular permissions or multi-tenant billing/payout splits for `group` hosts.
- Roles for `makes`, `competes`, `invests`, or `innovates` beyond standard authenticated user status.

---

## 3. Domain Model

### 3.1 Cross-App SSO Session
- Single Supabase Auth session (`auth.users`) shared via `.nepalinmotion.com` cookies (`SameSite=Lax`, `Secure` in production, `HttpOnly=false` for `@supabase/ssr` client sync).
- Every app reads session state via `@nepal-in-motion/auth` (`useAuthSession` / `createServerSupabaseClient`) and re-syncs on tab focus/visibility change.

### 3.2 Nepal Invites Host Types (`InvitesHostType`)
A logged-in user who applies or registers as a host on Nepal Invites selects one of three types:

| Host Type | Value | Description | Verification / Onboarding Scope |
|---|---|---|---|
| **Individual** | `individual` | Independent facilitator, guide, workshop host, or solo organizer | Individual KYC (Citizenship/Passport/License, PAN, live selfie) |
| **Group** | `group` | Community club, trekking collective, student society, or recurring meetup group | Lead organizer KYC + group name, description & co-organizer contacts |
| **Organization** | `organization` | Legally registered company, venue, event firm, cooperative, or NGO | Full KYB (OCR/DOI registration, PAN/VAT, Ward registration, authorized signatory ID) |

*(Users who are only attending events have `invitesHostType: null` until they onboard as a host.)*

### 3.3 Nepal Walks Roles (`WalksUserRole`)
Every user has an explicit role in Nepal Walks (defaulting to `visitor`):

| Role | Value | Capabilities |
|---|---|---|
| **Visitor** | `visitor` | Default role. Browse hub, explore 2.5D heritage maps, play audio walks (worship/sightseeing), download offline packs, vote on upcoming sites. |
| **Editor** | `editor` | All `visitor` capabilities + enter Studio Editor mode, edit/move stops, routes, shapes, icon stamps, and save drafts/updates for assigned sites (`walksEditorSites` or `*`). Cannot create/delete sites or assign roles. |
| **Admin** | `admin` | All `editor` capabilities across all sites (`*`) + create/delete heritage sites, open Studio Admin modal, manage restricted zones, and assign `editor` or `visitor` roles to non-admin users. |

**Role Assignment Rules (Strict):**
- **Only `admin` users** can assign or change a user's role between `editor` and `visitor` (promote `visitor` → `editor`, or demote `editor` → `visitor`).
- Neither `editor` nor `visitor` users can view or modify anyone's role (including their own).
- In-app role assignment is restricted to target roles `'editor'` and `'visitor'` on non-admin users; `admin` accounts cannot be granted or revoked through the app UI/API (provisioned only via Supabase SQL / `service_role`).

---

## 4. Acceptance Criteria

### Cross-App SSO Persistence
- [ ] Signing in via Google, Facebook, Passkey, or Email OTP on `account.nepalinmotion.com` sets session cookies with `Domain=.nepalinmotion.com` and redirects safely back to `?next=`.
- [ ] Navigating to `portal`, `invites`, `walks`, `makes`, `competes`, `invests`, or `innovates` shows the user as logged in (`<AccountBadge />`) without re-authenticating.
- [ ] Signing out from any app's `<AccountBadge />` or `account.nepalinmotion.com` signs the user out across all apps (and open tabs update on focus).

### Nepal Invites Host Types
- [ ] `InvitesHostType = "individual" | "group" | "organization"` is exported from `@nepal-in-motion/shared` and persisted on `public.profiles` (`invites_host_type`) and KYC submissions (`host_type`).
- [ ] Host onboarding / KYC submission UI in `apps/invites` lets hosts choose between **Individual**, **Group**, and **Organization**, displaying the tailored document/field checklist for each type.
- [ ] Host cards, event details, and the Admin KYC review panel clearly display the host's type badge (`Individual`, `Group`, or `Organization`).

### Nepal Walks Roles
- [ ] `WalksUserRole = "admin" | "editor" | "visitor"` is exported from `@nepal-in-motion/shared` and persisted on `public.profiles` (`walks_role`, default `'visitor'`) plus optional `walks_editor_sites text[]`.
- [ ] RLS policy and API validation enforce strict role-assignment boundaries:
  - Non-admin users (`visitor`, `editor`) cannot modify `walks_role` or `walks_editor_sites` on any profile (including self-escalation).
  - Only `admin` users can assign `'editor'` or `'visitor'` roles (and `walks_editor_sites`) to non-admin users; attempts to assign `'admin'` or modify an existing `'admin'` via the app UI/API return `403`.
- [ ] `apps/walks` derives editor/admin UI visibility and API authorization from the authenticated user's `walks_role`:
  - `visitor`: Studio Editor and Studio Admin controls are hidden; save and role-assignment APIs return `403`.
  - `editor`: Studio Editor is available for assigned sites; Studio Admin and role-assignment controls remain hidden (`403` on role-assignment API).
  - `admin`: Full Studio Editor and Studio Admin access across all sites, including a role-management control to switch non-admin users between `editor` and `visitor`.
- [ ] `apps/accounts` profile dashboard displays the user's current `invites_host_type` (if set) and `walks_role` (read-only badge).

### Quality Gate
- [ ] Unit tests cover type guards, role permission helpers (`canEditWalkSite`, `isWalksAdmin`), host-type validation, and SSO cookie/redirect helpers.
- [ ] Passes `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` with 0 errors and 0 warnings.

---

## 5. Technical Design & File Ownership

Execute **Slice 1** first and build shared packages before fanning out Slices 2–4 in parallel.

| Slice / Owner | Target Files | Notes |
|---|---|---|
| **1. DB & Shared Contracts (run first)** | `supabase/migrations/003_user_roles_and_host_types.sql`, `packages/shared/src/platform.ts`, `packages/shared/src/types.ts`, `packages/auth/src/config.ts`, `packages/auth/src/react.tsx` | Add `invites_host_type`, `walks_role`, `walks_editor_sites` columns + RLS guard; export `InvitesHostType`, `WalksUserRole`, `canEditWalkSite()`; hydrate profile role fields in `useAuthSession()` |
| **2. Accounts UI** | `apps/accounts/src/components/AccountsPortal.tsx`, `apps/accounts/src/components/ProfileCard.tsx` | Display user's `walks_role` badge and `invites_host_type` status on the account dashboard |
| **3. Nepal Invites Host Types** | `apps/invites/src/components/HostPortalView.tsx`, `apps/invites/src/components/AdminPanelView.tsx`, `apps/invites/src/data/seedData.ts`, `apps/invites/src/app/api/kyc/route.ts`, `apps/invites/tests/seedData.test.ts` | Support `individual`, `group`, and `organization` selection in host onboarding/KYC form, API validation, and admin review UI |
| **4. Nepal Walks RBAC** | `apps/walks/src/lib/editorAuth.ts`, `apps/walks/src/views/SiteWalkPage.tsx`, `apps/walks/src/components/walk/SiteHeader.tsx`, `apps/walks/src/components/walk/StudioAdminModal.tsx`, `apps/walks/server/routes/siteSave.ts`, `apps/walks/server/routes/roles.ts`, `apps/walks/tests/unit/entitlements-and-geo.test.ts` | Gate Studio Editor (`editor`/`admin`), Studio Admin (`admin` only), server-side save route, and admin-only `editor`/`visitor` role-assignment endpoint + UI |

### Environment Variables / Migrations
- **New env vars:** None required (reuses `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_COOKIE_DOMAIN=.nepalinmotion.com`, `NEXT_PUBLIC_ACCOUNTS_URL`, `SUPABASE_SERVICE_ROLE_KEY`).
- **Supabase SQL migration:** `supabase/migrations/003_user_roles_and_host_types.sql`
  - `alter table public.profiles add column if not exists invites_host_type text check (invites_host_type in ('individual', 'group', 'organization'));`
  - `alter table public.profiles add column if not exists walks_role text not null default 'visitor' check (walks_role in ('admin', 'editor', 'visitor'));`
  - `alter table public.profiles add column if not exists walks_editor_sites text[] not null default '{}';`
  - Trigger/RLS policy enforcing: (a) non-admin users cannot modify `walks_role` or `walks_editor_sites`; (b) `admin` users can only update `walks_role` on non-admin users to `'editor'` or `'visitor'` (never `'admin'`, and cannot alter existing `'admin'` rows).

---

## 6. Verification Plan

- **Unit & API Integration Tests:**
  - `pnpm --filter @nepal-in-motion/shared test`
  - `pnpm --filter @nepal-in-motion/auth test`
  - `pnpm --filter @nepal-in-motion/invites test`
  - `pnpm --filter @nepal-in-motion/walks test`
  - `pnpm --filter @nepal-in-motion/accounts test`
- **Manual / Browser Check:**
  1. Sign in once on `https://account.nepalinmotion.com` → verify logged-in `<AccountBadge />` appears on `www.nepalinmotion.com`, `invite.nepalinmotion.com`, and `walk.nepalinmotion.com`.
  2. On `invite.nepalinmotion.com` → Host Portal → switch between `Individual`, `Group`, and `Organization` host types and submit a KYC request; confirm the host type appears in Admin Panel.
  3. On `walk.nepalinmotion.com/pashupati` → verify `visitor` sees no editor controls, `editor` sees Studio Editor only, and `admin` sees Studio Editor + Studio Admin and can promote a `visitor` to `editor` and demote an `editor` back to `visitor` (while `editor`/`visitor` receive `403` on the role endpoint).
  4. Click **Log Out** on any app → verify all other apps reflect signed-out state on reload/tab focus.
- **Full Gate:** `pnpm lint && pnpm typecheck && pnpm test && pnpm build`
