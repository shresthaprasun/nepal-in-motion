-- Nepal in Motion Ecosystem Catalogs (Supabase Postgres)
-- Persists community-submitted listings across makes, competes, invests, and innovates
-- so writes survive Vercel Serverless cold starts.

create table if not exists public.ecosystem_records (
  pillar text not null check (pillar in ('invites', 'makes', 'competes', 'invests', 'innovates')),
  kind text not null,
  record_id text not null,
  payload jsonb not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (pillar, kind, record_id)
);

create index if not exists idx_ecosystem_records_pillar_created
  on public.ecosystem_records (pillar, created_at desc);

alter table public.ecosystem_records enable row level security;

create policy "Anyone can read ecosystem catalog records"
  on public.ecosystem_records for select
  using (true);

create policy "Authenticated users can submit ecosystem catalog records"
  on public.ecosystem_records for insert
  with check (auth.role() = 'authenticated' or auth.role() = 'service_role');
