import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { authenticate } from '../../auth';
import { syncMandiPrices, marketSyncOptionsFromEnv } from './market-sync';
import { calculateNetRealization } from './destination.service';

const calculationSchema = z.object({
  crop: z.string().trim().min(1),
  quantity_kg: z.number().positive(),
  distance_km: z.number().nonnegative(),
  market_price_per_kg: z.number().nonnegative(),
  eta_hours: z.number().nonnegative(),
  spoilage_rate_per_hour: z.number().nonnegative(),
});

type CalculationInput = z.infer<typeof calculationSchema>;
type Options = { supabaseAdmin: import('@supabase/supabase-js').SupabaseClient };

const pricesQuerySchema = z.object({
  commodity: z.string().trim().min(1).max(80).default('Tomato'),
  state: z.string().trim().min(1).max(80).default('Maharashtra'),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

const marketRoutes: FastifyPluginAsync<Options> = async (server, { supabaseAdmin }) => {
  server.get<{ Querystring: Record<string, unknown> }>('/v1/market/prices', async (request, reply) => {
    const parsed = pricesQuerySchema.safeParse(request.query);
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid market price query' });
    const actor = await authenticate(request, reply, supabaseAdmin);
    if (!actor) return;
    const { commodity, state, limit } = parsed.data;
    const { data, error } = await supabaseAdmin
      .from('market_prices')
      .select('id, commodity, variety, grade, min_price_per_kg, max_price_per_kg, modal_price_per_kg, unit, observed_at, source, markets!inner(name, market_name, address)')
      .eq('commodity', commodity)
      .eq('markets.name', state)
      .eq('is_sample', false)
      .order('observed_at', { ascending: false })
      .limit(limit);
    if (error) return reply.code(500).send({ error: 'Unable to load live market prices' });
    return reply.send({ prices: data ?? [], source: 'data.gov.in', state, commodity });
  });

  server.post('/v1/market/sync', async (request, reply) => {
    const actor = await authenticate(request, reply, supabaseAdmin, ['operator']);
    if (!actor) return;
    const options = marketSyncOptionsFromEnv();
    if (!options) return reply.code(503).send({ error: 'DATA_GOV_API_KEY is not configured' });
    try {
      return reply.send(await syncMandiPrices(supabaseAdmin, options));
    } catch (error) {
      request.log.error(error, 'Mandi price sync failed');
      return reply.code(502).send({ error: 'Government market feed is unavailable' });
    }
  });

  server.post<{ Body: unknown }>('/v1/market/calculate-net', async (request, reply) => {
    const parsed = calculationSchema.safeParse(request.body);

    if (!parsed.success) {
      return reply.code(400).send({
        error: 'Invalid calculation request',
        issues: parsed.error.issues.map(({ path, message }) => ({ path, message })),
      });
    }

    const body: CalculationInput = parsed.data;
    return reply.code(200).send(calculateNetRealization(body));
  });
};

export default marketRoutes;
