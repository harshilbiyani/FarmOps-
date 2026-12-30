alter table public.market_prices
  add column if not exists min_price_per_kg numeric(12, 2),
  add column if not exists max_price_per_kg numeric(12, 2),
  add column if not exists source_record_key text;

do $$ begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'market_prices_source_record_key_key'
  ) then
    alter table public.market_prices
      add constraint market_prices_source_record_key_key unique (source_record_key);
  end if;
end $$;

drop index if exists public.market_prices_source_record_key_uidx;

create index if not exists market_prices_live_lookup_idx
  on public.market_prices(commodity, observed_at desc)
  where is_sample = false;

grant select on public.markets to authenticated;
grant select on public.market_prices to authenticated;
