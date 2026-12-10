-- Nepal Invites Shared Passwordless Account Schema (Supabase Postgres)
-- Shared across nepalinvites.com, walk.nepalinvites.com, and accounts.nepalinvites.com.
-- Zero passwords stored: authentication uses OAuth, Passkeys (WebAuthn), and Email Magic Link / 6-digit OTP.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  preferred_locale text not null default 'en' check (preferred_locale in ('en', 'ne')),
  role text not null default 'participant' check (role in ('participant', 'host', 'admin')),
  emergency_contact_name text,
  emergency_contact_relationship text,
  emergency_contact_phone text,
  blood_group text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view their own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Auto-create a profile row whenever a passwordless user signs up via OAuth, Passkey, or Email OTP
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'on_auth_user_created'
  ) then
    create trigger on_auth_user_created
      after insert on auth.users
      for each row execute function public.handle_new_user();
  end if;
end;
$$;

-- WebAuthn Passkeys bound to Supabase auth.users
create table if not exists public.user_passkeys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  credential_id text not null unique,
  public_key text not null,
  counter bigint not null default 0,
  device_name text not null default 'This device',
  transports text[] not null default '{}',
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);

create index if not exists idx_user_passkeys_user_id on public.user_passkeys (user_id);

alter table public.user_passkeys enable row level security;

create policy "Users can view their own passkeys"
  on public.user_passkeys for select
  using (auth.uid() = user_id);

create policy "Users can register their own passkeys"
  on public.user_passkeys for insert
  with check (auth.uid() = user_id);

create policy "Users can revoke their own passkeys"
  on public.user_passkeys for delete
  using (auth.uid() = user_id);
