-- AgriBridge AI core backend. All application data lives in public but is
-- exposed only to authenticated users through explicit grants and RLS.
create extension if not exists pgcrypto;
create extension if not exists postgis;
create schema if not exists private;

do $$ begin create type public.shipment_status as enum ('awaiting_driver', 'pickup_scheduled', 'in_transit', 'arrived', 'delivered', 'cancelled'); exception when duplicate_object then null; end $$;
do $$ begin create type public.vehicle_availability as enum ('available', 'assigned', 'offline'); exception when duplicate_object then null; end $$;
do $$ begin create type public.demand_status as enum ('open', 'matched', 'fulfilled', 'cancelled'); exception when duplicate_object then null; end $$;
do $$ begin create type public.offer_status as enum ('open', 'accepted', 'declined', 'expired', 'cancelled'); exception when duplicate_object then null; end $$;

-- These tables were created during the initial API prototype. Extend them
-- rather than replacing them so its existing records remain valid.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'farmer',
  full_name text not null default '',
  phone text,
  language text default 'en',
  created_at timestamptz default now()
);
create table if not exists public.produce_batches (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.profiles(id) on delete restrict,
  crop text not null,
  variety text,
  quantity_kg numeric not null check (quantity_kg > 0),
  grade text not null,
  harvested_at timestamptz not null,
  status text default 'HARVESTED',
  created_at timestamptz default now()
);
create table if not exists public.produce_passports (
  batch_id uuid primary key references public.produce_batches(id) on delete cascade,
  public_token text not null unique default gen_random_uuid()::text,
  qr_payload text not null,
  created_at timestamptz default now()
);
create table if not exists public.vehicle_locations (
  id bigint generated always as identity primary key,
  shipment_id uuid not null,
  vehicle_id uuid not null,
  location geography(point, 4326) not null,
  latitude numeric(8, 6) not null check (latitude between -90 and 90),
  longitude numeric(9, 6) not null check (longitude between -180 and 180),
  recorded_at timestamptz not null,
  speed_kmh numeric,
  is_valid boolean not null default true
);
-- Keep installations created by the early prototype compatible with the
-- telemetry API, which needs numeric coordinates to validate plausible speed.
alter table public.vehicle_locations add column if not exists latitude numeric(8, 6);
alter table public.vehicle_locations add column if not exists longitude numeric(9, 6);
alter table public.profiles add column if not exists updated_at timestamptz not null default now();
alter table public.profiles alter column role set default 'farmer';
alter table public.produce_batches add column if not exists farm_id uuid;
alter table public.produce_batches add column if not exists photo_path text;
alter table public.produce_batches add column if not exists notes text;
alter table public.produce_batches add column if not exists updated_at timestamptz not null default now();

create table if not exists public.farms (
  id uuid primary key default gen_random_uuid(),
  farmer_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  address text,
  location geography(point, 4326),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'produce_batches_farm_id_fkey') then
    alter table public.produce_batches add constraint produce_batches_farm_id_fkey foreign key (farm_id) references public.farms(id) on delete set null;
  end if;
end $$;

alter table public.produce_passports add column if not exists qr_payload text;

create table if not exists public.markets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  market_name text not null,
  address text,
  location geography(point, 4326),
  created_at timestamptz not null default now(),
  unique (name, market_name)
);

create table if not exists public.market_prices (
  id uuid primary key default gen_random_uuid(),
  market_id uuid not null references public.markets(id) on delete cascade,
  commodity text not null,
  variety text,
  grade text,
  modal_price_per_kg numeric(12, 2) not null check (modal_price_per_kg >= 0),
  unit text not null default 'kg',
  observed_at timestamptz not null,
  source text not null,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.buyer_demands (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.profiles(id) on delete restrict,
  crop text not null,
  quantity_kg numeric(12, 2) not null check (quantity_kg > 0),
  target_price_per_kg numeric(12, 2) check (target_price_per_kg >= 0),
  delivery_location geography(point, 4326),
  due_at timestamptz,
  status public.demand_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  transporter_id uuid not null references public.profiles(id) on delete cascade,
  registration_number text not null unique,
  vehicle_type text not null,
  capacity_kg numeric(12, 2) not null check (capacity_kg > 0),
  refrigerated boolean not null default false,
  availability public.vehicle_availability not null default 'available',
  current_location geography(point, 4326),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.shipments (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null unique references public.produce_batches(id) on delete restrict,
  farmer_id uuid not null references public.profiles(id) on delete restrict,
  buyer_id uuid references public.profiles(id) on delete set null,
  vehicle_id uuid references public.vehicles(id) on delete set null,
  origin geography(point, 4326),
  destination geography(point, 4326),
  origin_label text not null,
  destination_label text not null,
  status public.shipment_status not null default 'awaiting_driver',
  planned_pickup_at timestamptz,
  picked_up_at timestamptz,
  arrived_at timestamptz,
  delivered_at timestamptz,
  estimated_freight numeric(12, 2) check (estimated_freight >= 0),
  delay_reported boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.shipment_plans (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null references public.shipments(id) on delete cascade,
  market_id uuid references public.markets(id) on delete set null,
  buyer_demand_id uuid references public.buyer_demands(id) on delete set null,
  price_per_kg numeric(12, 2) not null check (price_per_kg >= 0),
  estimated_freight numeric(12, 2) not null check (estimated_freight >= 0),
  market_fees numeric(12, 2) not null check (market_fees >= 0),
  eta_minutes integer not null check (eta_minutes >= 0),
  estimated_spoilage_cost numeric(12, 2) not null check (estimated_spoilage_cost >= 0),
  net_realization numeric(12, 2) not null,
  is_recommended boolean not null default false,
  created_at timestamptz not null default now(),
  check (num_nonnulls(market_id, buyer_demand_id) = 1)
);

create table if not exists public.vehicle_offers (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null references public.shipments(id) on delete cascade,
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  offered_freight numeric(12, 2) not null check (offered_freight >= 0),
  pickup_eta_minutes integer not null check (pickup_eta_minutes >= 0),
  status public.offer_status not null default 'open',
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (shipment_id, vehicle_id)
);

create table if not exists public.shipment_events (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null references public.shipments(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  event_type text not null,
  message text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.vehicle_locations add column if not exists created_at timestamptz not null default now();

create table if not exists public.delivery_confirmations (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null unique references public.shipments(id) on delete cascade,
  buyer_id uuid not null references public.profiles(id) on delete restrict,
  received_quantity_kg numeric(12, 2) not null check (received_quantity_kg > 0),
  proof_path text,
  notes text,
  received_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.recovery_decisions (
  id uuid primary key default gen_random_uuid(),
  shipment_id uuid not null references public.shipments(id) on delete cascade,
  operator_id uuid not null references public.profiles(id) on delete restrict,
  decision text not null,
  rationale text,
  route_payload jsonb not null default '{}'::jsonb,
  approved_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_table text not null,
  target_id uuid,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists farms_farmer_id_idx on public.farms(farmer_id);
create index if not exists farms_location_idx on public.farms using gist(location);
create index if not exists batches_farmer_status_idx on public.produce_batches(farmer_id, status);
create index if not exists market_prices_commodity_observed_idx on public.market_prices(commodity, observed_at desc);
create index if not exists market_prices_market_id_idx on public.market_prices(market_id);
create index if not exists markets_location_idx on public.markets using gist(location);
create index if not exists buyer_demands_buyer_status_idx on public.buyer_demands(buyer_id, status);
create index if not exists buyer_demands_location_idx on public.buyer_demands using gist(delivery_location);
create index if not exists vehicles_transporter_availability_idx on public.vehicles(transporter_id, availability);
create index if not exists vehicles_location_idx on public.vehicles using gist(current_location);
create index if not exists shipments_farmer_status_idx on public.shipments(farmer_id, status);
create index if not exists shipments_buyer_status_idx on public.shipments(buyer_id, status);
create index if not exists shipments_vehicle_status_idx on public.shipments(vehicle_id, status);
create index if not exists shipment_events_timeline_idx on public.shipment_events(shipment_id, created_at);
create index if not exists vehicle_locations_timeline_idx on public.vehicle_locations(shipment_id, recorded_at desc);
create index if not exists vehicle_locations_point_idx on public.vehicle_locations using gist(location);
create index if not exists audit_logs_target_idx on public.audit_logs(target_table, target_id, created_at desc);

create or replace function public.set_updated_at()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.create_profile_for_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, role, full_name, phone)
  values (
    new.id,
    'farmer',
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.phone
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.create_profile_for_user();

revoke all on function public.create_profile_for_user() from public, anon, authenticated;

drop trigger if exists profiles_set_updated_at on public.profiles;
drop trigger if exists farms_set_updated_at on public.farms;
drop trigger if exists batches_set_updated_at on public.produce_batches;
drop trigger if exists buyer_demands_set_updated_at on public.buyer_demands;
drop trigger if exists vehicles_set_updated_at on public.vehicles;
drop trigger if exists shipments_set_updated_at on public.shipments;
drop trigger if exists vehicle_offers_set_updated_at on public.vehicle_offers;
create trigger profiles_set_updated_at before update on public.profiles for each row execute procedure public.set_updated_at();
create trigger farms_set_updated_at before update on public.farms for each row execute procedure public.set_updated_at();
create trigger batches_set_updated_at before update on public.produce_batches for each row execute procedure public.set_updated_at();
create trigger buyer_demands_set_updated_at before update on public.buyer_demands for each row execute procedure public.set_updated_at();
create trigger vehicles_set_updated_at before update on public.vehicles for each row execute procedure public.set_updated_at();
create trigger shipments_set_updated_at before update on public.shipments for each row execute procedure public.set_updated_at();
create trigger vehicle_offers_set_updated_at before update on public.vehicle_offers for each row execute procedure public.set_updated_at();

create or replace function private.current_app_role()
returns text language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = (select auth.uid())
$$;

create or replace function private.is_operator()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select private.current_app_role() = 'operator'), false)
$$;

revoke all on function private.current_app_role() from public;
revoke all on function private.is_operator() from public;
grant usage on schema private to authenticated;
grant execute on function private.current_app_role(), private.is_operator() to authenticated;

-- Explicit Data API permissions: all writes run through Fastify/service_role.
grant usage on schema public to authenticated;
grant select on public.profiles, public.farms, public.produce_batches, public.produce_passports,
  public.markets, public.market_prices, public.buyer_demands, public.vehicles, public.shipments,
  public.shipment_plans, public.vehicle_offers, public.shipment_events, public.vehicle_locations,
  public.delivery_confirmations, public.recovery_decisions to authenticated;
revoke all on public.profiles, public.farms, public.produce_batches, public.produce_passports,
  public.markets, public.market_prices, public.buyer_demands, public.vehicles, public.shipments,
  public.shipment_plans, public.vehicle_offers, public.shipment_events, public.vehicle_locations,
  public.delivery_confirmations, public.recovery_decisions, public.audit_logs from anon;
revoke all on public.audit_logs from authenticated;

alter table public.profiles enable row level security;
alter table public.farms enable row level security;
alter table public.produce_batches enable row level security;
alter table public.produce_passports enable row level security;
alter table public.markets enable row level security;
alter table public.market_prices enable row level security;
alter table public.buyer_demands enable row level security;
alter table public.vehicles enable row level security;
alter table public.shipments enable row level security;
alter table public.shipment_plans enable row level security;
alter table public.vehicle_offers enable row level security;
alter table public.shipment_events enable row level security;
alter table public.vehicle_locations enable row level security;
alter table public.delivery_confirmations enable row level security;
alter table public.recovery_decisions enable row level security;
alter table public.audit_logs enable row level security;

drop policy if exists "Profiles are visible to their owner or operators" on public.profiles;
drop policy if exists "Farmers and operators can view farms" on public.farms;
drop policy if exists "Farmers and operators can view batches" on public.produce_batches;
drop policy if exists "Participants can view produce passports" on public.produce_passports;
drop policy if exists "Authenticated users can browse markets" on public.markets;
drop policy if exists "Authenticated users can browse market prices" on public.market_prices;
drop policy if exists "Buyers farmers and operators can view demand" on public.buyer_demands;
drop policy if exists "Transporters and operators can view vehicles" on public.vehicles;
drop policy if exists "Shipment participants can view shipments" on public.shipments;
drop policy if exists "Shipment participants can view plans" on public.shipment_plans;
drop policy if exists "Offer recipients and operators can view offers" on public.vehicle_offers;
drop policy if exists "Shipment participants can view events" on public.shipment_events;
drop policy if exists "Shipment participants can view locations" on public.vehicle_locations;
drop policy if exists "Shipment participants can view delivery confirmations" on public.delivery_confirmations;
drop policy if exists "Shipment participants can view recovery decisions" on public.recovery_decisions;
drop policy if exists "Operators can view audit logs" on public.audit_logs;
create policy "Profiles are visible to their owner or operators" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_operator()));
create policy "Farmers and operators can view farms" on public.farms for select to authenticated
  using (farmer_id = (select auth.uid()) or (select private.is_operator()));
create policy "Farmers and operators can view batches" on public.produce_batches for select to authenticated
  using (farmer_id = (select auth.uid()) or (select private.is_operator()));
create policy "Participants can view produce passports" on public.produce_passports for select to authenticated
  using (
    exists (select 1 from public.produce_batches b where b.id = batch_id and (b.farmer_id = (select auth.uid()) or (select private.is_operator())))
    or exists (select 1 from public.shipments s where s.batch_id = produce_passports.batch_id)
  );
create policy "Authenticated users can browse markets" on public.markets for select to authenticated using (true);
create policy "Authenticated users can browse market prices" on public.market_prices for select to authenticated using (true);
create policy "Buyers farmers and operators can view demand" on public.buyer_demands for select to authenticated
  using (buyer_id = (select auth.uid()) or status = 'open'::public.demand_status or (select private.is_operator()));
create policy "Transporters and operators can view vehicles" on public.vehicles for select to authenticated
  using (transporter_id = (select auth.uid()) or availability = 'available'::public.vehicle_availability or (select private.is_operator()));
create policy "Shipment participants can view shipments" on public.shipments for select to authenticated
  using (
    farmer_id = (select auth.uid()) or buyer_id = (select auth.uid()) or
    exists (select 1 from public.vehicles v where v.id = vehicle_id and v.transporter_id = (select auth.uid())) or
    (select private.is_operator())
  );
create policy "Shipment participants can view plans" on public.shipment_plans for select to authenticated
  using (exists (select 1 from public.shipments s where s.id = shipment_id));
create policy "Offer recipients and operators can view offers" on public.vehicle_offers for select to authenticated
  using (
    exists (select 1 from public.vehicles v where v.id = vehicle_id and v.transporter_id = (select auth.uid())) or
    exists (select 1 from public.shipments s where s.id = shipment_id) or (select private.is_operator())
  );
create policy "Shipment participants can view events" on public.shipment_events for select to authenticated
  using (exists (select 1 from public.shipments s where s.id = shipment_id));
create policy "Shipment participants can view locations" on public.vehicle_locations for select to authenticated
  using (exists (select 1 from public.shipments s where s.id = shipment_id));
create policy "Shipment participants can view delivery confirmations" on public.delivery_confirmations for select to authenticated
  using (exists (select 1 from public.shipments s where s.id = shipment_id));
create policy "Shipment participants can view recovery decisions" on public.recovery_decisions for select to authenticated
  using (exists (select 1 from public.shipments s where s.id = shipment_id));
create policy "Operators can view audit logs" on public.audit_logs for select to authenticated using ((select private.is_operator()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('harvest-evidence', 'harvest-evidence', false, 10485760, array['image/jpeg', 'image/png', 'image/webp']),
  ('delivery-evidence', 'delivery-evidence', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'shipments') then
    alter publication supabase_realtime add table public.shipments;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'shipment_events') then
    alter publication supabase_realtime add table public.shipment_events;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'vehicle_locations') then
    alter publication supabase_realtime add table public.vehicle_locations;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'recovery_decisions') then
    alter publication supabase_realtime add table public.recovery_decisions;
  end if;
end $$;
