-- Optional Supabase schema for SquadOrder
-- Enable Realtime on group_orders and notifications in your Supabase dashboard.

create table if not exists public.group_orders (
  code text primary key,
  status text not null default 'OPEN',
  payload jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.squads (
  id text primary key,
  name text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id text primary key,
  group_code text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security with permissive hackathon demo policies
alter table public.group_orders enable row level security;
alter table public.squads enable row level security;
alter table public.notifications enable row level security;

create policy "Demo public access group_orders" on public.group_orders
  for all using (true) with check (true);

create policy "Demo public access squads" on public.squads
  for all using (true) with check (true);

create policy "Demo public access notifications" on public.notifications
  for all using (true) with check (true);
