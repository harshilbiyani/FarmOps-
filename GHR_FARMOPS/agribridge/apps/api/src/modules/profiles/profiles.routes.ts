import type { SupabaseClient } from '@supabase/supabase-js';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';
import { authenticate, type AppRole } from '../../auth';

const requestedRoleSchema = z.object({
  requested_role: z.enum(['transporter', 'buyer']),
  details: z.object({
    organisation_name: z.string().trim().min(2).max(160),
    phone: z.string().trim().min(7).max(30).optional(),
  }),
});

const decisionSchema = z.object({ decision: z.enum(['approve', 'reject']) });
type Options = { supabaseAdmin: SupabaseClient };

const profileRoutes: FastifyPluginAsync<Options> = async (server, { supabaseAdmin }) => {
  server.get('/v1/profile', async (request, reply) => {
    const actor = await authenticate(request, reply, supabaseAdmin);
    if (!actor) return;
    return reply.send({ profile: actor });
  });

  server.post<{ Body: unknown }>('/v1/profile/role-requests', async (request, reply) => {
    const actor = await authenticate(request, reply, supabaseAdmin);
    if (!actor) return;
    const parsed = requestedRoleSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid role request', issues: parsed.error.issues });
    if (actor.role !== 'farmer') return reply.code(409).send({ error: 'Only a standard account can request a business role' });

    const { data: existing } = await supabaseAdmin.from('role_requests')
      .select('id').eq('profile_id', actor.id).eq('requested_role', parsed.data.requested_role).eq('status', 'pending').maybeSingle();
    if (existing) return reply.code(409).send({ error: 'A request for this role is already pending' });
    const { data, error } = await supabaseAdmin.from('role_requests')
      .insert({ profile_id: actor.id, ...parsed.data }).select('*').single();
    if (error) return reply.code(500).send({ error: 'Unable to submit role request' });
    return reply.code(201).send({ role_request: data });
  });

  server.get('/v1/operator/role-requests', async (request, reply) => {
    const actor = await authenticate(request, reply, supabaseAdmin, ['operator']);
    if (!actor) return;
    const { data, error } = await supabaseAdmin.from('role_requests').select('*, profiles!role_requests_profile_id_fkey(full_name, phone)')
      .eq('status', 'pending').order('created_at');
    if (error) return reply.code(500).send({ error: 'Unable to load role requests' });
    return reply.send({ role_requests: data ?? [] });
  });

  server.post<{ Params: { id: string }; Body: unknown }>('/v1/operator/role-requests/:id/decision', async (request, reply) => {
    const actor = await authenticate(request, reply, supabaseAdmin, ['operator']);
    if (!actor) return;
    const parsed = decisionSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ error: 'Invalid decision' });
    const { data: roleRequest } = await supabaseAdmin.from('role_requests').select('*').eq('id', request.params.id).eq('status', 'pending').maybeSingle();
    if (!roleRequest) return reply.code(404).send({ error: 'Pending role request not found' });

    if (parsed.data.decision === 'approve') {
      const { error } = await supabaseAdmin.from('profiles').update({ role: roleRequest.requested_role as AppRole }).eq('id', roleRequest.profile_id);
      if (error) return reply.code(500).send({ error: 'Unable to update account role' });
    }
    const { data, error } = await supabaseAdmin.from('role_requests').update({
      status: parsed.data.decision === 'approve' ? 'approved' : 'rejected', reviewed_by: actor.id, reviewed_at: new Date().toISOString(),
    }).eq('id', roleRequest.id).select('*').single();
    if (error) return reply.code(500).send({ error: 'Unable to record decision' });
    return reply.send({ role_request: data });
  });
};

export default profileRoutes;
