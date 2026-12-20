-- EMA app database. Paste this whole file into Supabase > SQL Editor and run it once.

-- One row per member: who they are and whether their membership is active.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  name text,
  stripe_customer_id text unique,
  stripe_subscription_id text,
  subscription_status text,          -- trialing, active, past_due, canceled, ...
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  had_trial boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Members can read their own profile. Only the server (Stripe webhook)
-- can change membership details, so there is no update policy for members.
drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles
  for select using (auth.uid() = id);

-- Create a profile automatically when someone signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, name)
  values (new.id, new.email, new.raw_user_meta_data ->> 'name')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- True when the signed-in person has a paid or trial membership.
create or replace function public.is_member()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and subscription_status in ('active', 'trialing')
  );
$$;

-- Daily symptom entries: one per member per day.
create table if not exists public.symptom_logs (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  log_date date not null,
  hot_flushes smallint not null default 0 check (hot_flushes between 0 and 100),
  night_sweats smallint not null default 0 check (night_sweats between 0 and 100),
  sleep_quality smallint check (sleep_quality between 0 and 10),
  mood smallint check (mood between 0 and 10),
  energy smallint check (energy between 0 and 10),
  brain_fog smallint check (brain_fog between 0 and 10),
  aches smallint check (aches between 0 and 10),
  bleeding boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, log_date)
);

alter table public.symptom_logs enable row level security;

-- Members always see their own history (even if their membership lapses),
-- but only current members can add or change entries.
drop policy if exists "read own logs" on public.symptom_logs;
create policy "read own logs" on public.symptom_logs
  for select using (auth.uid() = user_id);

drop policy if exists "members add logs" on public.symptom_logs;
create policy "members add logs" on public.symptom_logs
  for insert with check (auth.uid() = user_id and public.is_member());

drop policy if exists "members edit logs" on public.symptom_logs;
create policy "members edit logs" on public.symptom_logs
  for update using (auth.uid() = user_id and public.is_member())
  with check (auth.uid() = user_id and public.is_member());

drop policy if exists "members delete logs" on public.symptom_logs;
create policy "members delete logs" on public.symptom_logs
  for delete using (auth.uid() = user_id);
