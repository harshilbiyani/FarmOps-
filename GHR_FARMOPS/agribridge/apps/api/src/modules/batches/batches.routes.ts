import { randomUUID } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { authenticate } from '../../auth';

const createBatchSchema = z.object({
  crop: z.string().trim().min(1),
  variety: z.string().optional(),
  quantity_kg: z.number().positive(),
  grade: z.string().trim().min(1),
  harvested_at: z.iso.datetime({ offset: true }),
});

type BatchInput = z.infer<typeof createBatchSchema>;
type Batch = BatchInput & { id: string };
type Passport = {
  batch_id: string;
  public_token: string;
  qr_payload: string;
};
type BatchRoutesOptions = {
  supabaseAdmin: SupabaseClient;
};

const batchRoutes: FastifyPluginAsync<BatchRoutesOptions> = async (
  server,
  { supabaseAdmin },
) => {
  server.post<{ Body: unknown }>('/v1/batches', async (request, reply) => {
    const actor = await authenticate(request, reply, supabaseAdmin, ['farmer']);
    if (!actor) return;
    const parsed = createBatchSchema.safeParse(request.body);

    if (!parsed.success) {
      return reply.code(400).send({
        error: 'Invalid batch request',
        issues: parsed.error.issues.map(({ path, message }) => ({ path, message })),
      });
    }

    let batchId: string | undefined;

    try {
      const { data: batch, error: batchError } = await supabaseAdmin
        .from('produce_batches')
        .insert({ ...parsed.data, farmer_id: actor.id })
        .select('*')
        .single<Batch>();

      if (batchError || !batch) {
        throw new Error('Batch insertion failed');
      }

      batchId = batch.id;
      const token = `PASSPORT-${randomUUID()}`;
      const publicAppUrl = process.env.PUBLIC_APP_URL ?? 'https://agribridge.in';
      const { data: passport, error: passportError } = await supabaseAdmin
        .from('produce_passports')
        .insert({
          batch_id: batch.id,
          public_token: token,
          qr_payload: `${publicAppUrl}/public/passports/${token}`,
        })
        .select('*')
        .single<Passport>();

      if (passportError || !passport) {
        throw new Error('Passport insertion failed');
      }

      return reply.code(201).send({ batch, passport });
    } catch {
      request.log.error({ batchId }, 'Failed to create batch and passport');

      if (batchId) {
        try {
          const { error } = await supabaseAdmin
            .from('produce_batches')
            .delete()
            .eq('id', batchId);

          if (error) {
            request.log.error({ batchId }, 'Failed to clean up batch');
          }
        } catch {
          request.log.error({ batchId }, 'Failed to clean up batch');
        }
      }

      return reply.code(500).send({ error: 'Unable to create batch and passport' });
    }
  });

  server.get<{ Params: { id: string } }>('/v1/batches/:id', async (request, reply) => {
    const actor = await authenticate(request, reply, supabaseAdmin);
    if (!actor) return;

    let query = supabaseAdmin
      .from('produce_batches')
      .select('*, produce_passports(*)')
      .eq('id', request.params.id);
    if (actor.role !== 'operator') query = query.eq('farmer_id', actor.id);
    const { data: batch, error } = await query.maybeSingle();

    if (error) return reply.code(500).send({ error: 'Unable to load batch' });
    if (!batch) return reply.code(404).send({ error: 'Batch not found' });
    return reply.send({ batch });
  });

  server.get<{ Params: { token: string } }>('/public/passports/:token', async (request, reply) => {
    const { data: passport, error } = await supabaseAdmin
      .from('produce_passports')
      .select('public_token, qr_payload, created_at, produce_batches(crop, variety, grade, quantity_kg, harvested_at, status)')
      .eq('public_token', request.params.token)
      .maybeSingle();
    if (error) return reply.code(500).send({ error: 'Unable to load produce passport' });
    if (!passport) return reply.code(404).send({ error: 'Produce passport not found' });
    return reply.send({ passport });
  });
};

export default batchRoutes;
