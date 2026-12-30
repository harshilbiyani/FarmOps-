import type { SupabaseClient } from '@supabase/supabase-js';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { authenticate, type Actor } from '../../auth';

const createShipmentSchema = z.object({
  batch_id: z.uuid(),
  destination_label: z.string().trim().min(1),
  origin_label: z.string().trim().min(1),
  buyer_id: z.uuid().optional(),
  buyer_demand_id: z.uuid().optional(),
  market_id: z.uuid().optional(),
  estimated_freight: z.number().nonnegative().optional(),
  plan: z.object({
    price_per_kg: z.number().nonnegative(),
    estimated_freight: z.number().nonnegative(),
    market_fees: z.number().nonnegative(),
    eta_minutes: z.number().int().nonnegative(),
    estimated_spoilage_cost: z.number().nonnegative(),
    net_realization: z.number(),
  }).optional(),
});

const offerSchema = z.object({
  vehicle_id: z.uuid(),
  offered_freight: z.number().nonnegative(),
  pickup_eta_minutes: z.number().int().nonnegative(),
  expires_at: z.iso.datetime().optional(),
});

const shipmentEventSchema = z.object({
  action: z.enum(['pickup', 'arrive', 'report_delay']),
  message: z.string().trim().min(1).max(500).optional(),
  payload: z.record(z.string(), z.unknown()).optional(),
});

const deliverySchema = z.object({
  received_quantity_kg: z.number().positive(),
  proof_path: z.string().trim().min(1).optional(),
  notes: z.string().trim().max(1000).optional(),
});

const recoverySchema = z.object({
  decision: z.string().trim().min(1).max(200),
  rationale: z.string().trim().max(1000).optional(),
  route_payload: z.record(z.string(), z.unknown()).optional(),
});

type ShipmentRoutesOptions = { supabaseAdmin: SupabaseClient };
type ShipmentRow = {
  id: string;
  farmer_id: string;
  buyer_id: string | null;
  vehicle_id: string | null;
  status: string;
  batch_id: string;
  delay_reported: boolean;
};

async function loadAuthorizedShipment(
  supabaseAdmin: SupabaseClient,
  shipmentId: string,
  actor: Actor,
): Promise<ShipmentRow | null> {
  const { data: shipment } = await supabaseAdmin
    .from('shipments')
    .select('id, farmer_id, buyer_id, vehicle_id, status, batch_id, delay_reported')
    .eq('id', shipmentId)
    .maybeSingle<ShipmentRow>();
  if (!shipment) return null;
  if (actor.role === 'operator' || shipment.farmer_id === actor.id || shipment.buyer_id === actor.id) return shipment;
  if (!shipment.vehicle_id || actor.role !== 'transporter') return null;
  const { data: vehicle } = await supabaseAdmin
    .from('vehicles')
    .select('id')
    .eq('id', shipment.vehicle_id)
    .eq('transporter_id', actor.id)
    .maybeSingle();
  return vehicle ? shipment : null;
}

async function recordEvent(
  supabaseAdmin: SupabaseClient,
  shipmentId: string,
  actorId: string,
  eventType: string,
  message: string,
  payload: Record<string, unknown> = {},
) {
  return supabaseAdmin.from('shipment_events').insert({
    shipment_id: shipmentId,
    actor_id: actorId,
    event_type: eventType,
    message,
    payload,
  });
}

const shipmentRoutes: FastifyPluginAsync<ShipmentRoutesOptions> = async (server, { supabaseAdmin }) => {
  server.post<{ Body: unknown }>('/v1/shipments', async (request, reply) => {
    const actor = await authenticate(request, reply, supabaseAdmin, ['farmer']);
    if (!actor) return;
    const parsed = createShipmentSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid shipment request', issues: parsed.error.issues });

    const input = parsed.data;
    if (input.plan && !input.market_id && !input.buyer_demand_id) {
      return reply.code(400).send({ error: 'A market or buyer demand is required for a shipment plan' });
    }
    const { data: batch, error: batchError } = await supabaseAdmin
      .from('produce_batches')
      .select('id, farmer_id, status')
      .eq('id', input.batch_id)
      .eq('farmer_id', actor.id)
      .maybeSingle();
    if (batchError) return reply.code(500).send({ error: 'Unable to verify batch' });
    if (!batch) return reply.code(404).send({ error: 'Batch not found' });
    if (!['HARVESTED', 'READY_TO_PLAN', 'ready_to_plan'].includes(batch.status ?? '')) {
      return reply.code(409).send({ error: 'This batch already has a shipment workflow' });
    }

    const { data: shipment, error: shipmentError } = await supabaseAdmin
      .from('shipments')
      .insert({
        batch_id: input.batch_id, farmer_id: actor.id, buyer_id: input.buyer_id ?? null,
        origin_label: input.origin_label, destination_label: input.destination_label,
        estimated_freight: input.estimated_freight ?? input.plan?.estimated_freight ?? null,
      })
      .select('*')
      .single<ShipmentRow>();
    if (shipmentError || !shipment) return reply.code(500).send({ error: 'Unable to create shipment' });

    if (input.plan) {
      const { error } = await supabaseAdmin.from('shipment_plans').insert({
        shipment_id: shipment.id, market_id: input.market_id ?? null, buyer_demand_id: input.buyer_demand_id ?? null,
        ...input.plan, is_recommended: true,
      });
      if (error) return reply.code(500).send({ error: 'Shipment was created but the selected plan could not be saved' });
    }
    await supabaseAdmin.from('produce_batches').update({ status: 'REQUESTED' }).eq('id', batch.id);
    await recordEvent(supabaseAdmin, shipment.id, actor.id, 'transport_requested', 'Transport requested for the selected destination');
    return reply.code(201).send({ shipment });
  });

  server.get<{ Params: { id: string } }>('/v1/shipments/:id', async (request, reply) => {
    const actor = await authenticate(request, reply, supabaseAdmin);
    if (!actor) return;
    const shipment = await loadAuthorizedShipment(supabaseAdmin, request.params.id, actor);
    if (!shipment) return reply.code(404).send({ error: 'Shipment not found' });
    const [{ data: plans }, { data: events }, { data: locations }, { data: confirmation }] = await Promise.all([
      supabaseAdmin.from('shipment_plans').select('*').eq('shipment_id', shipment.id).order('is_recommended', { ascending: false }),
      supabaseAdmin.from('shipment_events').select('*').eq('shipment_id', shipment.id).order('created_at'),
      supabaseAdmin.from('vehicle_locations').select('*').eq('shipment_id', shipment.id).order('recorded_at', { ascending: false }).limit(1),
      supabaseAdmin.from('delivery_confirmations').select('*').eq('shipment_id', shipment.id).maybeSingle(),
    ]);
    return reply.send({ shipment, plans: plans ?? [], events: events ?? [], latest_location: locations?.[0] ?? null, delivery_confirmation: confirmation ?? null });
  });

  server.post<{ Params: { id: string }; Body: unknown }>('/v1/shipments/:id/vehicle-offers', async (request, reply) => {
    const actor = await authenticate(request, reply, supabaseAdmin, ['operator']);
    if (!actor) return;
    const parsed = offerSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid vehicle offer', issues: parsed.error.issues });
    const shipment = await loadAuthorizedShipment(supabaseAdmin, request.params.id, actor);
    if (!shipment || shipment.status !== 'awaiting_driver') return reply.code(409).send({ error: 'Shipment cannot receive offers now' });
    const { data: vehicle } = await supabaseAdmin.from('vehicles').select('id, availability').eq('id', parsed.data.vehicle_id).maybeSingle();
    if (!vehicle || vehicle.availability !== 'available') return reply.code(409).send({ error: 'Vehicle is unavailable' });
    const { data: offer, error } = await supabaseAdmin.from('vehicle_offers').upsert({ shipment_id: shipment.id, ...parsed.data }, { onConflict: 'shipment_id,vehicle_id' }).select('*').single();
    if (error) return reply.code(500).send({ error: 'Unable to create vehicle offer' });
    await recordEvent(supabaseAdmin, shipment.id, actor.id, 'vehicle_offered', 'Operator offered the shipment to a compatible vehicle', { vehicle_id: parsed.data.vehicle_id });
    return reply.code(201).send({ offer });
  });

  server.post<{ Params: { id: string } }>('/v1/vehicle-offers/:id/accept', async (request, reply) => {
    const actor = await authenticate(request, reply, supabaseAdmin, ['transporter']);
    if (!actor) return;
    const { data: offer, error: offerError } = await supabaseAdmin.from('vehicle_offers').select('id, shipment_id, vehicle_id, status').eq('id', request.params.id).maybeSingle();
    if (offerError || !offer) return reply.code(404).send({ error: 'Offer not found' });
    const { data: vehicle } = await supabaseAdmin.from('vehicles').select('id').eq('id', offer.vehicle_id).eq('transporter_id', actor.id).maybeSingle();
    if (!vehicle || offer.status !== 'open') return reply.code(409).send({ error: 'Offer cannot be accepted' });
    const { data: shipment, error } = await supabaseAdmin.from('shipments').update({ vehicle_id: offer.vehicle_id, status: 'pickup_scheduled' }).eq('id', offer.shipment_id).eq('status', 'awaiting_driver').is('vehicle_id', null).select('*').maybeSingle<ShipmentRow>();
    if (error || !shipment) return reply.code(409).send({ error: 'Shipment was already assigned' });
    await supabaseAdmin.from('vehicle_offers').update({ status: 'accepted' }).eq('id', offer.id);
    await supabaseAdmin.from('vehicle_offers').update({ status: 'cancelled' }).eq('shipment_id', shipment.id).neq('id', offer.id).eq('status', 'open');
    await supabaseAdmin.from('vehicles').update({ availability: 'assigned' }).eq('id', offer.vehicle_id);
    await recordEvent(supabaseAdmin, shipment.id, actor.id, 'offer_accepted', 'Transporter accepted the job offer');
    return reply.send({ shipment });
  });

  server.post<{ Params: { id: string }; Body: unknown }>('/v1/shipments/:id/events', async (request, reply) => {
    const actor = await authenticate(request, reply, supabaseAdmin);
    if (!actor) return;
    const parsed = shipmentEventSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid shipment event', issues: parsed.error.issues });
    const shipment = await loadAuthorizedShipment(supabaseAdmin, request.params.id, actor);
    if (!shipment) return reply.code(404).send({ error: 'Shipment not found' });
    const action = parsed.data.action;
    const rules = {
      pickup: { role: 'transporter', from: 'pickup_scheduled', to: 'in_transit', message: 'Pickup checked and journey started' },
      arrive: { role: 'transporter', from: 'in_transit', to: 'arrived', message: 'Vehicle arrived at the destination' },
      report_delay: { role: 'operator', from: 'in_transit', to: 'in_transit', message: 'Operator flagged a route delay for review' },
    } as const;
    const rule = rules[action];
    if (actor.role !== rule.role || shipment.status !== rule.from) return reply.code(409).send({ error: 'This shipment action is unavailable' });
    const update: Record<string, unknown> = action === 'pickup' ? { status: rule.to, picked_up_at: new Date().toISOString() } : action === 'arrive' ? { status: rule.to, arrived_at: new Date().toISOString() } : { delay_reported: true };
    const { data: updated, error } = await supabaseAdmin.from('shipments').update(update).eq('id', shipment.id).select('*').single();
    if (error) return reply.code(500).send({ error: 'Unable to update shipment' });
    await recordEvent(supabaseAdmin, shipment.id, actor.id, action, parsed.data.message ?? rule.message, parsed.data.payload ?? {});
    return reply.send({ shipment: updated });
  });

  server.post<{ Params: { id: string }; Body: unknown }>('/v1/shipments/:id/delivery-confirmations', async (request, reply) => {
    const actor = await authenticate(request, reply, supabaseAdmin, ['buyer']);
    if (!actor) return;
    const parsed = deliverySchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid delivery confirmation', issues: parsed.error.issues });
    const shipment = await loadAuthorizedShipment(supabaseAdmin, request.params.id, actor);
    if (!shipment || shipment.buyer_id !== actor.id || shipment.status !== 'arrived') return reply.code(409).send({ error: 'This delivery cannot be received now' });
    const { data: confirmation, error } = await supabaseAdmin.from('delivery_confirmations').insert({ shipment_id: shipment.id, buyer_id: actor.id, ...parsed.data }).select('*').single();
    if (error) return reply.code(500).send({ error: 'Unable to record delivery confirmation' });
    await supabaseAdmin.from('shipments').update({ status: 'delivered', delivered_at: new Date().toISOString() }).eq('id', shipment.id);
    await supabaseAdmin.from('produce_batches').update({ status: 'DELIVERED' }).eq('id', shipment.batch_id);
    await recordEvent(supabaseAdmin, shipment.id, actor.id, 'delivery_confirmed', 'Buyer confirmed receipt', { received_quantity_kg: parsed.data.received_quantity_kg });
    return reply.code(201).send({ confirmation });
  });

  server.post<{ Params: { id: string }; Body: unknown }>('/v1/shipments/:id/recovery-decisions', async (request, reply) => {
    const actor = await authenticate(request, reply, supabaseAdmin, ['operator']);
    if (!actor) return;
    const parsed = recoverySchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid recovery decision', issues: parsed.error.issues });
    const shipment = await loadAuthorizedShipment(supabaseAdmin, request.params.id, actor);
    if (!shipment || shipment.status !== 'in_transit' || !shipment.delay_reported) return reply.code(409).send({ error: 'There is no active recovery decision for this shipment' });
    const { data: decision, error } = await supabaseAdmin.from('recovery_decisions').insert({ shipment_id: shipment.id, operator_id: actor.id, ...parsed.data }).select('*').single();
    if (error) return reply.code(500).send({ error: 'Unable to save recovery decision' });
    await supabaseAdmin.from('shipments').update({ delay_reported: false }).eq('id', shipment.id);
    await recordEvent(supabaseAdmin, shipment.id, actor.id, 'recovery_approved', 'Operator approved a shipment recovery action', parsed.data.route_payload ?? {});
    return reply.code(201).send({ decision });
  });
};

export default shipmentRoutes;
