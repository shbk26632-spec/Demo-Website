create table if not exists public.app_state (
  key text primary key check (key in ('projects', 'workflow')),
  revision bigint not null default 1,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.app_state enable row level security;

create table if not exists public.app_sessions (
  session_id text primary key,
  session_data jsonb not null,
  expires_at timestamptz not null
);

create index if not exists app_sessions_expires_at_idx
  on public.app_sessions (expires_at);

alter table public.app_sessions enable row level security;

insert into storage.buckets (id, name, public)
values ('portfolio-uploads', 'portfolio-uploads', true)
on conflict (id) do update set public = excluded.public;
