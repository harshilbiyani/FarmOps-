-- Public demo reference data. User-owned records are created through the API.
insert into public.markets (name, market_name, address, location)
values
  ('Pune', 'Gultekdi APMC', 'Gultekdi, Pune, Maharashtra', st_setsrid(st_makepoint(73.8666, 18.5018), 4326)::geography),
  ('Mumbai', 'Vashi APMC', 'Vashi, Navi Mumbai, Maharashtra', st_setsrid(st_makepoint(72.9986, 19.0748), 4326)::geography),
  ('Nashik', 'Nashik APMC', 'Panchavati, Nashik, Maharashtra', st_setsrid(st_makepoint(73.7898, 20.0110), 4326)::geography)
on conflict (name, market_name) do nothing;

insert into public.market_prices (market_id, commodity, modal_price_per_kg, observed_at, source, is_sample)
select id, 'Tomato', case name when 'Pune' then 32 when 'Mumbai' then 34 else 28 end, now(), 'AgriBridge demo seed', true
from public.markets
on conflict do nothing;
