-- Unified User Roles (Nepal Walks) & Host Types (Nepal Invites)
-- Extends public.profiles created in 001_passwordless_auth.sql.
-- Enforces:
--   1. Nepal Invites host types: 'individual' | 'group' | 'organization' (nullable until onboarding)
--   2. Nepal Walks roles: 'admin' | 'editor' | 'visitor' (default 'visitor')
--   3. Strict RBAC: ONLY 'admin' users can assign 'editor' or 'visitor' to non-admin users.
--      No user can self-escalate or grant/revoke 'admin' via the application.

alter table public.profiles
  add column if not exists invites_host_type text
    check (invites_host_type in ('individual', 'group', 'organization'));

alter table public.profiles
  add column if not exists walks_role text not null default 'visitor'
    check (walks_role in ('admin', 'editor', 'visitor'));

alter table public.profiles
  add column if not exists walks_editor_sites text[] not null default '{}';

create index if not exists idx_profiles_walks_role
  on public.profiles (walks_role);

-- Helper function to check whether the current authenticated caller is a Nepal Walks admin
create or replace function public.is_walks_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and walks_role = 'admin'
  );
$$;

-- Admins can list profiles to manage Nepal Walks editor/visitor roles
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and policyname = 'Walks admins can view all profiles'
  ) then
    create policy "Walks admins can view all profiles"
      on public.profiles for select
      using (public.is_walks_admin());
  end if;

  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and policyname = 'Walks admins can assign editor or visitor roles'
  ) then
    create policy "Walks admins can assign editor or visitor roles"
      on public.profiles for update
      using (public.is_walks_admin() and walks_role in ('editor', 'visitor'))
      with check (public.is_walks_admin() and walks_role in ('editor', 'visitor'));
  end if;
end;
$$;

-- Trigger enforcing strict role-change guard (prevents self-escalation & admin mutation from app)
create or replace function public.enforce_walks_role_assignment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (new.walks_role is distinct from old.walks_role)
     or (new.walks_editor_sites is distinct from old.walks_editor_sites) then
    -- Allow service_role / SQL migrations unrestricted changes
    if auth.role() = 'service_role' or auth.uid() is null then
      return new;
    end if;

    -- Must be a Nepal Walks admin
    if not public.is_walks_admin() then
      raise exception 'Only Nepal Walks admins can assign editor or visitor roles';
    end if;

    -- Cannot modify an existing admin or promote anyone to admin via app
    if old.walks_role = 'admin' or new.walks_role = 'admin' then
      raise exception 'Admin role cannot be assigned or revoked via the application';
    end if;

    if new.walks_role not in ('editor', 'visitor') then
      raise exception 'Only editor or visitor roles can be assigned';
    end if;
  end if;

  return new;
end;
$$;

do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname = 'trg_enforce_walks_role_assignment'
  ) then
    create trigger trg_enforce_walks_role_assignment
      before update on public.profiles
      for each row execute function public.enforce_walks_role_assignment();
  end if;
end;
$$;
