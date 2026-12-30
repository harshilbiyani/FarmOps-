import type { SupabaseClient } from '@supabase/supabase-js';
import type { FastifyReply, FastifyRequest } from 'fastify';

export const APP_ROLES = ['farmer', 'transporter', 'buyer', 'operator'] as const;
export type AppRole = (typeof APP_ROLES)[number];
export type Actor = { id: string; role: AppRole; fullName: string };

type Profile = { id: string; role: string; full_name: string };

export async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply,
  supabaseAdmin: SupabaseClient,
  allowedRoles?: readonly AppRole[],
): Promise<Actor | null> {
  const authorization = request.headers.authorization;
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];

  if (!token) {
    reply.code(401).send({ error: 'Authentication is required' });
    return null;
  }

  const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
  if (userError || !userData.user) {
    reply.code(401).send({ error: 'Invalid or expired session' });
    return null;
  }

  const { data: profile, error: profileError } = await supabaseAdmin
    .from('profiles')
    .select('id, role, full_name')
    .eq('id', userData.user.id)
    .maybeSingle<Profile>();

  if (profileError || !profile || !APP_ROLES.includes(profile.role as AppRole)) {
    reply.code(403).send({ error: 'A valid Agribridge role is required' });
    return null;
  }

  const actor: Actor = {
    id: profile.id,
    role: profile.role as AppRole,
    fullName: profile.full_name,
  };

  if (allowedRoles && !allowedRoles.includes(actor.role)) {
    reply.code(403).send({ error: 'Your role cannot perform this action' });
    return null;
  }

  return actor;
}
