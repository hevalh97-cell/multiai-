create table if not exists public.integrations (
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('google', 'github')),
  account_email text,
  account_name text,
  scopes text[] not null default '{}',
  access_token_enc text not null,
  refresh_token_enc text,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, provider)
);

alter table public.integrations enable row level security;

-- Tokens are only read/written by the server using the service role key.
-- No client-side policies are intentionally created.
revoke all on public.integrations from anon, authenticated;
grant all on public.integrations to service_role;

create index if not exists integrations_provider_idx on public.integrations(provider);
