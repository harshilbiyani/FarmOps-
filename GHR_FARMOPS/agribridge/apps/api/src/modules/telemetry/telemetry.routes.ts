import type { SupabaseClient } from '@supabase/supabase-js';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { authenticate } from '../../auth';

const locationPingSchema = z.object({
  shipment_id: z.uuid(),
  vehicle_id: z.uuid(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  recorded_at: z.iso.datetime(),
  speed_kmh: z.number(),
});

type LocationPing = z.infer<typeof locationPingSchema>;

export type GeoPoint = {
  latitude: number;
  longitude: number;
  recorded_at: string;
};

export const MAX_SPEED_KMH = 120;
const EARTH_RADIUS_KM = 6371;

const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;

export function haversineDistanceKm(from: GeoPoint, to: GeoPoint): number {
  const dLat = toRadians(to.latitude - from.latitude);
  const dLon = toRadians(to.longitude - from.longitude);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) *
      Math.cos(toRadians(to.latitude)) *
      Math.sin(dLon / 2) ** 2;

  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

export function calculateSpeedKmh(from: GeoPoint, to: GeoPoint): number | null {
  const distanceKm = haversineDistanceKm(from, to);
  const elapsedMs = Date.parse(to.recorded_at) - Date.parse(from.recorded_at);

  if (elapsedMs <= 0) {
    return null;
  }

  return distanceKm / (elapsedMs / 3_600_000);
}

export function isSpeedValid(speedKmh: number | null): boolean {
  return speedKmh === null || speedKmh <= MAX_SPEED_KMH;
}

type TelemetryRoutesOptions = {
  supabaseAdmin: SupabaseClient;
};

type PrevLocation = GeoPoint;

const telemetryRoutes: FastifyPluginAsync<TelemetryRoutesOptions> = async (
  server,
  { supabaseAdmin },
) => {
  server.post<{ Body: unknown }>('/v1/telemetry/location', async (request, reply) => {
    const actor = await authenticate(request, reply, supabaseAdmin, ['transporter']);
    if (!actor) return;
    const parsed = locationPingSchema.safeParse(request.body);

    if (!parsed.success) {
      return reply.code(400).send({
        error: 'Invalid telemetry ping',
        issues: parsed.error.issues.map(({ path, message }) => ({ path, message })),
      });
    }

    const { shipment_id, vehicle_id, latitude, longitude, recorded_at } = parsed.data;

    try {
      const { data: vehicle, error: vehicleError } = await supabaseAdmin
        .from('vehicles')
        .select('id, transporter_id')
        .eq('id', vehicle_id)
        .eq('transporter_id', actor.id)
        .maybeSingle();
      if (vehicleError) return reply.code(500).send({ error: 'Unable to verify vehicle' });
      if (!vehicle) return reply.code(403).send({ error: 'Vehicle is not assigned to you' });

      const { data: shipment, error: shipmentError } = await supabaseAdmin
        .from('shipments')
        .select('id, status, vehicle_id')
        .eq('id', shipment_id)
        .maybeSingle();
      if (shipmentError) return reply.code(500).send({ error: 'Unable to verify shipment' });
      if (!shipment || shipment.vehicle_id !== vehicle_id || shipment.status !== 'in_transit') {
        return reply.code(409).send({ error: 'Location is only accepted for an assigned trip in transit' });
      }

      const { data: prev, error: prevError } = await supabaseAdmin
        .from('vehicle_locations')
        .select('latitude, longitude, recorded_at')
        .eq('vehicle_id', vehicle_id)
        .lt('recorded_at', recorded_at)
        .order('recorded_at', { ascending: false })
        .limit(1)
        .maybeSingle<PrevLocation>();

      if (prevError) {
        request.log.error({ shipment_id, vehicle_id }, 'Failed to fetch previous location');
        return reply.code(500).send({ error: 'Unable to process telemetry ping' });
      }

      const calculated_speed_kmh = prev
        ? calculateSpeedKmh(prev, { latitude, longitude, recorded_at })
        : null;
      const is_valid = isSpeedValid(calculated_speed_kmh);

      const { data: location, error: insertError } = await supabaseAdmin
        .from('vehicle_locations')
        .insert({
          shipment_id,
          vehicle_id,
          location: `POINT(${longitude} ${latitude})`,
          latitude,
          longitude,
          recorded_at,
          speed_kmh: parsed.data.speed_kmh,
          is_valid,
        })
        .select('id')
        .single<{ id: string }>();

      if (insertError || !location) {
        request.log.error({ shipment_id, vehicle_id }, 'Failed to insert vehicle location');
        return reply.code(500).send({ error: 'Unable to store telemetry ping' });
      }

      return reply.code(200).send({
        success: true,
        is_valid,
        location_id: location.id,
      });
    } catch (error) {
      request.log.error({ shipment_id, vehicle_id, error }, 'Telemetry ping processing failed');
      return reply.code(500).send({ error: 'Unable to process telemetry ping' });
    }
  });
};

export default telemetryRoutes;
