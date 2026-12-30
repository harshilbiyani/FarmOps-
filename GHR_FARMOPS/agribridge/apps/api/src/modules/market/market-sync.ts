import type { SupabaseClient } from '@supabase/supabase-js';

export const MANDI_RESOURCE_ID = '35985678-0d79-46b4-9ed6-6f13308a1d24';
export const MANDI_SOURCE = 'data.gov.in:agmarknet';

type GovernmentRecord = {
  Arrival_Date?: string;
  Commodity?: string;
  Commodity_Code?: string | number;
  District?: string;
  Grade?: string;
  Market?: string;
  Max_Price?: string | number;
  Min_Price?: string | number;
  Modal_Price?: string | number;
  State?: string;
  Variety?: string;
};

type GovernmentResponse = { records?: GovernmentRecord[] };

export type MarketSyncOptions = {
  apiKey: string;
  state: string;
  commodities: string[];
  limit: number;
};

export type MarketSyncResult = {
  fetched: number;
  markets: number;
  prices: number;
  dates: string[];
};

const clean = (value: unknown) => String(value ?? '').trim();

function positiveNumber(value: unknown): number | null {
  const parsed = Number(String(value ?? '').replace(/,/g, '').trim());
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function parseArrivalDate(value: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!match) return null;
  const [, day, month, year] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function isoDateDaysAgo(days: number) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return `${String(date.getUTCDate()).padStart(2, '0')}/${String(date.getUTCMonth() + 1).padStart(2, '0')}/${date.getUTCFullYear()}`;
}

async function fetchForDate(options: MarketSyncOptions, arrivalDate: string, commodity: string) {
  const params = new URLSearchParams({
    'api-key': options.apiKey,
    format: 'json',
    limit: String(options.limit),
    'filters[State]': options.state,
    'filters[Commodity]': commodity,
    'filters[Arrival_Date]': arrivalDate,
  });
  const response = await fetch(`https://api.data.gov.in/resource/${MANDI_RESOURCE_ID}?${params}`);
  if (!response.ok) throw new Error(`data.gov.in returned HTTP ${response.status}`);
  const body = await response.json() as GovernmentResponse;
  return body.records ?? [];
}

export async function fetchMandiRecords(options: MarketSyncOptions) {
  const records: GovernmentRecord[] = [];
  const dates: string[] = [];
  for (let daysAgo = 0; daysAgo < 7; daysAgo += 1) {
    const date = isoDateDaysAgo(daysAgo);
    for (const commodity of options.commodities) {
      const batch = await fetchForDate(options, date, commodity);
      records.push(...batch);
    }
    if (records.length) dates.push(date);
  }
  return { records, dates };
}

export async function syncMandiPrices(
  supabaseAdmin: SupabaseClient,
  options: MarketSyncOptions,
): Promise<MarketSyncResult> {
  const { records, dates } = await fetchMandiRecords(options);
  const normalized = records.flatMap((record) => {
    const state = clean(record.State);
    const district = clean(record.District);
    const marketName = clean(record.Market);
    const commodity = clean(record.Commodity);
    const variety = clean(record.Variety) || null;
    const grade = clean(record.Grade) || null;
    const observedAt = parseArrivalDate(clean(record.Arrival_Date));
    const minPrice = positiveNumber(record.Min_Price);
    const maxPrice = positiveNumber(record.Max_Price);
    const modalPrice = positiveNumber(record.Modal_Price);
    if (!state || !marketName || !commodity || !observedAt || minPrice === null || maxPrice === null || modalPrice === null) return [];
    const sourceKey = [state, district, marketName, commodity, variety ?? '', grade ?? '', observedAt.slice(0, 10)].join('|').toLowerCase();
    return [{ state, district, marketName, commodity, variety, grade, observedAt, minPrice, maxPrice, modalPrice, sourceKey }];
  });

  const uniqueNormalized = [...new Map(normalized.map((row) => [row.sourceKey, row])).values()];
  const marketKeys = [...new Map(uniqueNormalized.map((row) => [`${row.state}|${row.marketName}`, row])).values()];
  if (marketKeys.length) {
    const { error } = await supabaseAdmin.from('markets').upsert(
      marketKeys.map((row) => ({ name: row.state, market_name: row.marketName, address: `${row.district}, ${row.state}` })),
      { onConflict: 'name,market_name', ignoreDuplicates: false },
    );
    if (error) throw new Error(`Unable to cache mandi markets: ${error.message}`);
  }

  const { data: markets, error: marketError } = await supabaseAdmin
    .from('markets').select('id, name, market_name').eq('name', options.state);
  if (marketError) throw new Error(`Unable to read cached markets: ${marketError.message}`);
  const marketIds = new Map((markets ?? []).map((market) => [`${market.name}|${market.market_name}`.toLowerCase(), market.id]));

  const priceRows = uniqueNormalized.flatMap((row) => {
    const marketId = marketIds.get(`${row.state}|${row.marketName}`.toLowerCase());
    if (!marketId) return [];
    return [{
      market_id: marketId,
      commodity: row.commodity,
      variety: row.variety,
      grade: row.grade,
      min_price_per_kg: row.minPrice / 100,
      max_price_per_kg: row.maxPrice / 100,
      modal_price_per_kg: row.modalPrice / 100,
      unit: 'kg',
      observed_at: row.observedAt,
      source: MANDI_SOURCE,
      source_record_key: row.sourceKey,
      is_sample: false,
    }];
  });

  if (priceRows.length) {
    const { error } = await supabaseAdmin.from('market_prices').upsert(priceRows, { onConflict: 'source_record_key' });
    if (error) throw new Error(`Unable to cache mandi prices: ${error.message}`);
  }
  return { fetched: records.length, markets: marketKeys.length, prices: priceRows.length, dates };
}

export function marketSyncOptionsFromEnv(env: NodeJS.ProcessEnv = process.env): MarketSyncOptions | null {
  const apiKey = env.DATA_GOV_API_KEY;
  if (!apiKey) return null;
  const commodities = (env.MARKET_SYNC_COMMODITIES ?? 'Tomato,Onion').split(',').map(clean).filter(Boolean);
  return {
    apiKey,
    state: env.MARKET_SYNC_STATE ?? 'Maharashtra',
    commodities: commodities.length ? commodities : ['Tomato'],
    limit: Math.min(Math.max(Number(env.MARKET_SYNC_LIMIT ?? 500), 1), 5000),
  };
}
