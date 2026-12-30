import dotenv from 'dotenv';
import { resolve } from 'node:path';
dotenv.config({ path: resolve(process.cwd(), 'agribridge/apps/api/.env') });
dotenv.config({ path: resolve(process.cwd(), '.env') });
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { createClient } from '@supabase/supabase-js';
import batchRoutes from './modules/batches/batches.routes';
import marketRoutes from './modules/market/market.routes';
import { marketSyncOptionsFromEnv, syncMandiPrices } from './modules/market/market-sync';
import shipmentRoutes from './modules/shipments/shipments.routes';
import telemetryRoutes from './modules/telemetry/telemetry.routes';
import profileRoutes from './modules/profiles/profiles.routes';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;
const publicAppUrl = process.env.PUBLIC_APP_URL;

if (!supabaseUrl || !supabaseServiceRoleKey) {
  throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required');
}

export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

if (!publicAppUrl) {
  throw new Error('PUBLIC_APP_URL is required');
}

const server = Fastify({ logger: true });

server.register(cors, { origin: publicAppUrl, credentials: true });
server.get('/health', async () => ({ status: 'ok' }));
server.register(batchRoutes, { supabaseAdmin });
server.register(marketRoutes, { supabaseAdmin });
server.register(shipmentRoutes, { supabaseAdmin });
server.register(telemetryRoutes, { supabaseAdmin });
server.register(profileRoutes, { supabaseAdmin });

async function start() {
  try {
    await server.listen({ port: 3000, host: '0.0.0.0' });
    const marketSyncOptions = marketSyncOptionsFromEnv();
    if (marketSyncOptions) {
      void syncMandiPrices(supabaseAdmin, marketSyncOptions)
        .then((result) => server.log.info({ result }, 'Initial mandi price sync completed'))
        .catch((error) => server.log.error(error, 'Initial mandi price sync failed'));
      setInterval(() => {
        void syncMandiPrices(supabaseAdmin, marketSyncOptions)
          .then((result) => server.log.info({ result }, 'Scheduled mandi price sync completed'))
          .catch((error) => server.log.error(error, 'Scheduled mandi price sync failed'));
      }, 24 * 60 * 60 * 1000).unref();
    } else {
      server.log.warn('DATA_GOV_API_KEY is not configured; live mandi sync is disabled');
    }
  } catch (error) {
    server.log.error(error);
    process.exit(1);
  }
}

void start();
