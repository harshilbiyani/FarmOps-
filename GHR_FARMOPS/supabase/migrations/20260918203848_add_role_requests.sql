-- Account roles are authorization data. Users may request a business role,
-- but only an operator can approve it through the server-side API.
create table public.role_requests (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  requested_role text not null check (requested_role in ('transporter', 'buyer')),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  details jsonb not null default '{}'::jsonb,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id, requested_role, status)
);

create index role_requests_pending_idx on public.role_requests (status, created_at);
alter table public.role_requests enable row level security;
revoke all on public.role_requests from anon, authenticated;

create trigger role_requests_set_updated_at
  before update on public.role_requests
  for each row execute procedure public.set_updated_at();
