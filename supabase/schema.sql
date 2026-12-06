-- ---------------------------------------------------------------------------
-- Hafnyx — Supabase schema for the onboarding flow and /dashboard.
-- Run once in the Supabase SQL editor. Every column below is read or written by
-- src/lib/authSync.ts (post-sign-up flush) or src/lib/dashboardData.ts (dashboard).
-- ---------------------------------------------------------------------------

-- One row per auth user ------------------------------------------------------
create table if not exists public.profiles (
  id                   uuid primary key references auth.users (id) on delete cascade,
  email                text not null,
  business_name        text,
  website_url          text,
  has_website          boolean not null default true,
  -- Owned by the billing webhook once Stripe is connected.
  subscription_status  text not null default 'inactive'
                       check (subscription_status in ('active', 'inactive')),
  outreach_paused      boolean not null default false,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

-- The Explee AutoGTM setup, plus the raw answers the dashboard edits ---------
create table if not exists public.onboarding_profiles (
  id                          uuid primary key default gen_random_uuid(),
  user_id                     uuid not null references auth.users (id) on delete cascade,
  -- Idempotency token from the browser: a refreshed callback can never duplicate a row.
  client_request_id           text not null unique,
  business_name               text,
  website_url                 text,
  has_website                 boolean not null default true,
  social_link                 text,
  sender_name                 text,
  what_you_sell               text,
  ideal_buyer                 text,
  business_description        text not null default '',
  target_icp_description      text not null default '',
  target_countries            text[] not null default '{}',
  email_tone                  text not null default 'Friendly & Direct',
  booking_link                text,
  notification_email          text,
  selected_plan               text check (selected_plan in ('pipeline_2500')),
  needs_domain_provisioning   boolean not null default false,
  dedicated_domain_requested  boolean not null default false,
  created_at                  timestamptz not null default now(),
  updated_at                  timestamptz not null default now()
);

create index if not exists onboarding_profiles_user_updated_idx
  on public.onboarding_profiles (user_id, updated_at desc);

-- Row-level security: each user sees and edits only their own rows -----------
alter table public.profiles enable row level security;
alter table public.onboarding_profiles enable row level security;

drop policy if exists "profiles: owner read"   on public.profiles;
drop policy if exists "profiles: owner insert" on public.profiles;
drop policy if exists "profiles: owner update" on public.profiles;
create policy "profiles: owner read"   on public.profiles for select using (auth.uid() = id);
create policy "profiles: owner insert" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles: owner update" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "onboarding: owner read"   on public.onboarding_profiles;
drop policy if exists "onboarding: owner insert" on public.onboarding_profiles;
drop policy if exists "onboarding: owner update" on public.onboarding_profiles;
create policy "onboarding: owner read"   on public.onboarding_profiles for select using (auth.uid() = user_id);
create policy "onboarding: owner insert" on public.onboarding_profiles for insert with check (auth.uid() = user_id);
create policy "onboarding: owner update" on public.onboarding_profiles for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- NOTE: before taking real payments, stop clients from setting subscription_status
-- themselves — e.g. revoke update on that column and let only the Stripe webhook
-- (service role) write it. The dashboard's "Activate Plan & Launch" is a placeholder
-- until billing is wired in.
