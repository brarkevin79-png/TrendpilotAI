create extension if not exists pgcrypto;
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text,
 created_at timestamptz not null default now()
);
create table if not exists public.social_accounts (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 platform text not null check (platform in ('instagram','youtube')), provider_account_id text not null,
 account_name text, access_token_encrypted text, refresh_token_encrypted text, token_expires_at timestamptz,
 created_at timestamptz not null default now(), unique(user_id,platform,provider_account_id)
);
create table if not exists public.trends (
 id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade,
 topic text not null, niche text not null, score numeric(5,2), source text not null default 'demo', observed_at timestamptz not null default now()
);
create table if not exists public.scripts (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 topic text not null, niche text not null, title text, script text not null, caption text, hashtags text[] default '{}', status text not null default 'draft', created_at timestamptz not null default now()
);
create table if not exists public.videos (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 script_id uuid references public.scripts(id) on delete set null, workflow text not null check (workflow in ('stock','ai_generated')),
 provider text, asset_url text, status text not null default 'draft', created_at timestamptz not null default now()
);
create table if not exists public.content_calendar (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 video_id uuid references public.videos(id) on delete set null, platform text not null check (platform in ('instagram','youtube')),
 scheduled_for timestamptz not null, approval_status text not null default 'pending' check (approval_status in ('pending','approved','rejected')),
 publish_status text not null default 'scheduled', created_at timestamptz not null default now()
);
create table if not exists public.published_posts (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 calendar_id uuid references public.content_calendar(id) on delete set null, platform text not null,
 provider_post_id text, post_url text, published_at timestamptz, status text not null default 'pending'
);
create table if not exists public.analytics (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 published_post_id uuid references public.published_posts(id) on delete cascade,
 views bigint default 0, likes bigint default 0, comments bigint default 0, recorded_at timestamptz not null default now()
);
create table if not exists public.subscriptions (
 id uuid primary key default gen_random_uuid(), user_id uuid not null unique references auth.users(id) on delete cascade,
 stripe_customer_id text, stripe_subscription_id text, plan text not null default 'free', status text not null default 'inactive', current_period_end timestamptz
);

alter table public.profiles enable row level security;
alter table public.social_accounts enable row level security;
alter table public.trends enable row level security;
alter table public.scripts enable row level security;
alter table public.videos enable row level security;
alter table public.content_calendar enable row level security;
alter table public.published_posts enable row level security;
alter table public.analytics enable row level security;
alter table public.subscriptions enable row level security;

create policy "profiles own rows" on public.profiles for all using (auth.uid()=id) with check (auth.uid()=id);
create policy "social accounts own rows" on public.social_accounts for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "trends own rows" on public.trends for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "scripts own rows" on public.scripts for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "videos own rows" on public.videos for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "calendar own rows" on public.content_calendar for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "posts own rows" on public.published_posts for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "analytics own rows" on public.analytics for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
create policy "subscriptions own rows" on public.subscriptions for all using (auth.uid()=user_id) with check (auth.uid()=user_id);
