create extension if not exists pgcrypto;

create table if not exists public.couples (
  id uuid primary key default gen_random_uuid(),
  invite_code text not null unique,
  self_name text not null,
  partner_name text not null,
  self_timezone text not null,
  partner_timezone text not null,
  started_at_day_key text not null,
  vibe text not null check (vibe in ('mostly-goofy', 'balanced', 'mostly-deeper')),
  theme text not null check (theme in ('light', 'dark')),
  notification_start_hour integer not null default 19 check (notification_start_hour between 0 and 23),
  notification_end_hour integer not null default 22 check (notification_end_hour between 0 and 23),
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.couple_members (
  couple_id uuid not null references public.couples(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  persona_id text not null check (persona_id in ('self', 'partner')),
  created_at timestamptz not null default now(),
  primary key (couple_id, user_id),
  unique (user_id),
  unique (couple_id, persona_id)
);

create table if not exists public.daily_prompt_sets (
  couple_id uuid not null references public.couples(id) on delete cascade,
  day_key text not null,
  prompt_instance_ids text[] not null,
  created_at timestamptz not null default now(),
  primary key (couple_id, day_key)
);

create table if not exists public.prompt_instances (
  id text primary key,
  couple_id uuid not null references public.couples(id) on delete cascade,
  day_key text not null,
  slot integer not null check (slot in (1, 2, 3)),
  prompt_id text not null,
  created_at timestamptz not null default now(),
  verdict_label text,
  reactions jsonb not null default '{}'::jsonb
);

create table if not exists public.responses (
  instance_id text not null references public.prompt_instances(id) on delete cascade,
  couple_id uuid not null references public.couples(id) on delete cascade,
  persona_id text not null check (persona_id in ('self', 'partner')),
  response_type text not null check (response_type in ('text', 'photo', 'voice')),
  text text,
  media_id text,
  media_kind text check (media_kind in ('photo', 'voice')),
  media_name text,
  media_mime_type text,
  media_size bigint,
  media_path text,
  media_public_url text,
  duration_sec integer,
  created_at timestamptz not null default now(),
  primary key (instance_id, persona_id)
);

create table if not exists public.custom_prompts (
  id text primary key,
  couple_id uuid not null references public.couples(id) on delete cascade,
  text text not null,
  category text not null,
  bucket text not null check (bucket in ('visual', 'playful', 'deeper')),
  suggested_response_type text not null check (suggested_response_type in ('text', 'photo', 'voice')),
  text_guidance text,
  source text not null check (source in ('onboarding', 'suggestion')),
  created_by text not null check (created_by in ('self', 'partner')),
  created_at timestamptz not null default now(),
  available_from_day_key text not null,
  expires_after_day_key text
);

create index if not exists idx_couple_members_user_id on public.couple_members (user_id);
create index if not exists idx_prompt_instances_couple_id on public.prompt_instances (couple_id);
create index if not exists idx_prompt_instances_day_key on public.prompt_instances (day_key);
create index if not exists idx_responses_couple_id on public.responses (couple_id);
create index if not exists idx_custom_prompts_couple_id on public.custom_prompts (couple_id);

create or replace function public.is_couple_member(target_couple_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.couple_members
    where couple_id = target_couple_id
      and user_id = auth.uid()
  );
$$;

create or replace function public.find_couple_by_invite(p_invite_code text)
returns table (
  id uuid,
  invite_code text,
  self_name text,
  partner_name text,
  self_timezone text,
  partner_timezone text,
  started_at_day_key text,
  vibe text,
  theme text,
  notification_start_hour integer,
  notification_end_hour integer,
  created_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select
    couples.id,
    couples.invite_code,
    couples.self_name,
    couples.partner_name,
    couples.self_timezone,
    couples.partner_timezone,
    couples.started_at_day_key,
    couples.vibe,
    couples.theme,
    couples.notification_start_hour,
    couples.notification_end_hour,
    couples.created_at
  from public.couples
  where invite_code = upper(trim(p_invite_code))
  limit 1;
$$;

alter table public.couples enable row level security;
alter table public.couple_members enable row level security;
alter table public.daily_prompt_sets enable row level security;
alter table public.prompt_instances enable row level security;
alter table public.responses enable row level security;
alter table public.custom_prompts enable row level security;

drop policy if exists "couples_select_members" on public.couples;
create policy "couples_select_members"
on public.couples
for select
to authenticated
using (public.is_couple_member(id));

drop policy if exists "couples_insert_creator" on public.couples;
create policy "couples_insert_creator"
on public.couples
for insert
to authenticated
with check (auth.uid() = created_by);

drop policy if exists "couples_update_members" on public.couples;
create policy "couples_update_members"
on public.couples
for update
to authenticated
using (public.is_couple_member(id))
with check (public.is_couple_member(id));

drop policy if exists "couple_members_select_self_or_couple" on public.couple_members;
create policy "couple_members_select_self_or_couple"
on public.couple_members
for select
to authenticated
using (user_id = auth.uid() or public.is_couple_member(couple_id));

drop policy if exists "couple_members_insert_self" on public.couple_members;
create policy "couple_members_insert_self"
on public.couple_members
for insert
to authenticated
with check (user_id = auth.uid());

drop policy if exists "daily_prompt_sets_member_access" on public.daily_prompt_sets;
create policy "daily_prompt_sets_member_access"
on public.daily_prompt_sets
for all
to authenticated
using (public.is_couple_member(couple_id))
with check (public.is_couple_member(couple_id));

drop policy if exists "prompt_instances_member_access" on public.prompt_instances;
create policy "prompt_instances_member_access"
on public.prompt_instances
for all
to authenticated
using (public.is_couple_member(couple_id))
with check (public.is_couple_member(couple_id));

drop policy if exists "responses_member_access" on public.responses;
create policy "responses_member_access"
on public.responses
for all
to authenticated
using (public.is_couple_member(couple_id))
with check (public.is_couple_member(couple_id));

drop policy if exists "custom_prompts_member_access" on public.custom_prompts;
create policy "custom_prompts_member_access"
on public.custom_prompts
for all
to authenticated
using (public.is_couple_member(couple_id))
with check (public.is_couple_member(couple_id));

insert into storage.buckets (id, name, public)
values
  ('parallel-play-photos', 'parallel-play-photos', true),
  ('parallel-play-voice', 'parallel-play-voice', true)
on conflict (id) do nothing;

drop policy if exists "storage_upload_parallel_play" on storage.objects;
create policy "storage_upload_parallel_play"
on storage.objects
for insert
to authenticated
with check (
  bucket_id in ('parallel-play-photos', 'parallel-play-voice')
);

drop policy if exists "storage_update_parallel_play" on storage.objects;
create policy "storage_update_parallel_play"
on storage.objects
for update
to authenticated
using (
  bucket_id in ('parallel-play-photos', 'parallel-play-voice')
)
with check (
  bucket_id in ('parallel-play-photos', 'parallel-play-voice')
);

drop policy if exists "storage_select_parallel_play" on storage.objects;
create policy "storage_select_parallel_play"
on storage.objects
for select
to authenticated
using (
  bucket_id in ('parallel-play-photos', 'parallel-play-voice')
);

alter publication supabase_realtime add table public.couples;
alter publication supabase_realtime add table public.couple_members;
alter publication supabase_realtime add table public.daily_prompt_sets;
alter publication supabase_realtime add table public.prompt_instances;
alter publication supabase_realtime add table public.responses;
alter publication supabase_realtime add table public.custom_prompts;
