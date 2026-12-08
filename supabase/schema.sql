-- ---------------------------------------------------------------------------
-- Hafnyx — Supabase schema for sample-to-auth conversion, caching,
-- campaign budget estimation, and /dashboard.
-- Run once in the Supabase SQL Editor.
-- ---------------------------------------------------------------------------

create extension if not exists pgcrypto;

-- 0. Asynchronous buyer pipeline ------------------------------------------
create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade,
  source_url text,
  plain_text_offer text,
  niche text,
  sample_session_token text,
  offer_summary text,
  target_roles text,
  target_regions text[] default array['Ghana', 'United States', 'United Kingdom'],
  tier text default 'FREE_SAMPLE' check (tier in ('FREE_SAMPLE', 'PAID_SPRINT')),
  status text default 'PROCESSING',
  progress_message text default 'Initializing pipeline...',
  created_at timestamptz default now()
);

alter table public.campaigns
  add column if not exists niche text,
  add column if not exists sample_session_token text,
  add column if not exists user_id uuid references auth.users (id) on delete cascade;

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid references public.campaigns(id) on delete cascade,
  company_name text not null,
  website text not null,
  country text,
  contact_name text,
  job_title text,
  email text,
  phone text,
  linkedin_url text,
  fit_score int check (fit_score between 0 and 98),
  fit_reason text,
  personalization_hook text,
  email_subject text,
  email_draft text,
  whatsapp_draft text,
  human_approved boolean default false,
  created_at timestamptz default now()
);

create table if not exists public.treg_usage_logs (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid references public.campaigns(id) on delete cascade,
  tool_endpoint text not null,
  request_hash text unique not null,
  raw_response jsonb,
  created_at timestamptz default now()
);

-- 1. One row per authenticated user ----------------------------------------
create table if not exists public.profiles (
  id                   uuid primary key references auth.users (id) on delete cascade,
  email                text not null,
  business_name        text,
  website_url          text,
  has_website          boolean not null default true,
  subscription_status  text not null default 'inactive'
                       check (subscription_status in ('active', 'inactive')),
  outreach_paused      boolean not null default false,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

-- 2. Onboarding & ICP profiles (supports post-sample sign-up linking) --------
create table if not exists public.onboarding_profiles (
  id                          uuid primary key default gen_random_uuid(),
  user_id                     uuid references auth.users (id) on delete cascade,
  sample_session_token        text unique,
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
  selected_plan               text check (selected_plan in ('pipeline_2500', 'custom_budget')),
  needs_domain_provisioning   boolean not null default false,
  dedicated_domain_requested  boolean not null default false,
  created_at                  timestamptz not null default now(),
  updated_at                  timestamptz not null default now()
);

create index if not exists onboarding_profiles_user_updated_idx
  on public.onboarding_profiles (user_id, updated_at desc);

create index if not exists onboarding_profiles_session_idx
  on public.onboarding_profiles (sample_session_token);

-- 3. Sample runs created BEFORE sign-up, then claimed on auth --------------
create table if not exists public.sample_runs (
  id                    uuid primary key default gen_random_uuid(),
  session_token         text not null,
  claimed_by_user_id    uuid references auth.users (id) on delete set null,
  claimed_at            timestamptz,
  input_fingerprint     text not null,
  website_url           text,
  business_summary      text not null default '',
  icp_summary           text not null default '',
  estimated_matches     integer not null default 0,
  estimated_replies     integer not null default 0,
  estimated_meetings    integer not null default 0,
  sample_leads_json     jsonb not null default '[]'::jsonb,
  selected_budget_ghs   numeric(10, 2),
  estimated_leads_count integer,
  expires_at            timestamptz not null default (now() + interval '14 days'),
  created_at            timestamptz not null default now()
);

create index if not exists sample_runs_session_idx
  on public.sample_runs (session_token, created_at desc);

create index if not exists sample_runs_claimed_user_idx
  on public.sample_runs (claimed_by_user_id, created_at desc);

-- 4. Server-side cache tables (protects API credits across runs/clients) --
create table if not exists public.scraper_cache (
  cache_key         text primary key,
  source_url        text,
  scraper_provider  text not null,
  extracted_text    text not null default '',
  structured_json   jsonb not null default '{}'::jsonb,
  expires_at        timestamptz not null default (now() + interval '7 days'),
  created_at        timestamptz not null default now()
);

create index if not exists scraper_cache_expires_idx
  on public.scraper_cache (expires_at);

create table if not exists public.lead_search_cache (
  cache_key         text primary key,
  query_summary     text not null,
  location_scope    text not null default '',
  providers_used    text[] not null default '{}',
  total_matches     integer not null default 0,
  leads_payload     jsonb not null default '[]'::jsonb,
  expires_at        timestamptz not null default (now() + interval '7 days'),
  created_at        timestamptz not null default now()
);

create index if not exists lead_search_cache_expires_idx
  on public.lead_search_cache (expires_at);

create table if not exists public.ai_fit_cache (
  cache_key         text primary key,
  business_hash     text not null,
  lead_hash         text not null,
  fit_reason        text not null,
  tailored_pitch    text not null,
  expires_at        timestamptz not null default (now() + interval '7 days'),
  created_at        timestamptz not null default now()
);

alter table public.ai_fit_cache
  add column if not exists expires_at timestamptz not null default (now() + interval '7 days');

create index if not exists ai_fit_cache_expires_idx
  on public.ai_fit_cache (expires_at);

-- 5. Campaigns & budget selections once client signs up & commits ---------
create table if not exists public.outreach_campaigns (
  id                     uuid primary key default gen_random_uuid(),
  user_id                uuid not null references auth.users (id) on delete cascade,
  sample_run_id          uuid references public.sample_runs (id) on delete set null,
  engine_mode            text not null default 'treg' check (engine_mode in ('treg', 'explee')),
  status                 text not null default 'draft'
                         check (status in ('draft', 'queued', 'running', 'paused', 'completed')),
  budget_amount_ghs      numeric(10, 2) not null default 400,
  target_leads_count     integer not null default 70,
  expected_replies       integer not null default 0,
  expected_meetings      integer not null default 0,
  delivery_channels      text[] not null default array['whatsapp_preview', 'email'],
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);

create index if not exists outreach_campaigns_user_idx
  on public.outreach_campaigns (user_id, created_at desc);

create unique index if not exists outreach_campaigns_user_sample_unique
  on public.outreach_campaigns (user_id, sample_run_id);

-- Row Level Security --------------------------------------------------------
grant usage on schema public to authenticated, service_role;

alter table public.profiles enable row level security;
alter table public.campaigns enable row level security;
alter table public.leads enable row level security;
alter table public.treg_usage_logs enable row level security;
alter table public.onboarding_profiles enable row level security;
alter table public.sample_runs enable row level security;
alter table public.outreach_campaigns enable row level security;
alter table public.scraper_cache enable row level security;
alter table public.lead_search_cache enable row level security;
alter table public.ai_fit_cache enable row level security;

revoke all on public.campaigns from anon;
grant select, insert, update, delete on public.campaigns to authenticated;
grant all on public.campaigns to service_role;
revoke all on public.leads, public.treg_usage_logs from anon, authenticated;
grant all on public.leads, public.treg_usage_logs to service_role;

drop policy if exists "campaigns: owner read" on public.campaigns;
drop policy if exists "campaigns: owner insert" on public.campaigns;
drop policy if exists "campaigns: owner update" on public.campaigns;
drop policy if exists "campaigns: owner delete" on public.campaigns;
drop policy if exists "campaigns: service role access" on public.campaigns;
create policy "campaigns: owner read" on public.campaigns
  for select to authenticated using (auth.uid() = user_id);
create policy "campaigns: owner insert" on public.campaigns
  for insert to authenticated with check (auth.uid() = user_id);
create policy "campaigns: owner update" on public.campaigns
  for update to authenticated using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
create policy "campaigns: owner delete" on public.campaigns
  for delete to authenticated using (auth.uid() = user_id);
create policy "campaigns: service role access" on public.campaigns
  for all to service_role using (true) with check (true);

drop policy if exists "leads: service role access" on public.leads;
create policy "leads: service role access" on public.leads
  for all to service_role using (true) with check (true);
drop policy if exists "treg usage: service role access" on public.treg_usage_logs;
create policy "treg usage: service role access" on public.treg_usage_logs
  for all to service_role using (true) with check (true);

drop policy if exists "profiles: owner read" on public.profiles;
drop policy if exists "profiles: owner insert" on public.profiles;
drop policy if exists "profiles: owner update" on public.profiles;
create policy "profiles: owner read" on public.profiles for select using (auth.uid() = id);
create policy "profiles: owner insert" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles: owner update" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "onboarding: owner read" on public.onboarding_profiles;
drop policy if exists "onboarding: owner insert" on public.onboarding_profiles;
drop policy if exists "onboarding: owner update" on public.onboarding_profiles;
create policy "onboarding: owner read" on public.onboarding_profiles for select using (auth.uid() = user_id);
create policy "onboarding: owner insert" on public.onboarding_profiles for insert with check (auth.uid() = user_id);
create policy "onboarding: owner update" on public.onboarding_profiles for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "sample_runs: claimed user read" on public.sample_runs;
drop policy if exists "sample_runs: claimed user update" on public.sample_runs;
create policy "sample_runs: claimed user read" on public.sample_runs for select using (auth.uid() = claimed_by_user_id);
create policy "sample_runs: claimed user update" on public.sample_runs for update using (auth.uid() = claimed_by_user_id) with check (auth.uid() = claimed_by_user_id);

drop policy if exists "campaigns: owner read" on public.outreach_campaigns;
drop policy if exists "campaigns: owner insert" on public.outreach_campaigns;
drop policy if exists "campaigns: owner update" on public.outreach_campaigns;
create policy "campaigns: owner read" on public.outreach_campaigns for select using (auth.uid() = user_id);
create policy "campaigns: owner insert" on public.outreach_campaigns for insert with check (auth.uid() = user_id);
create policy "campaigns: owner update" on public.outreach_campaigns for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Cache tables are accessed server-side via service role / backend API;
-- no direct anon/authenticated client read/write policies needed.