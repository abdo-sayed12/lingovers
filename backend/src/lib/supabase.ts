import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL || '';
const anonKey = process.env.SUPABASE_ANON_KEY || '';
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

export const supabaseAuth: SupabaseClient | null =
  url && anonKey
    ? createClient(url, anonKey, { auth: { autoRefreshToken: false, persistSession: false } })
    : null;

export const adminSupabase: SupabaseClient | null =
  url && serviceRoleKey
    ? createClient(url, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } })
    : null;

export const hasSupabase = Boolean(supabaseAuth);
export const hasSupabaseAdmin = Boolean(adminSupabase);

export async function verifySupabaseToken(token: string) {
  if (!supabaseAuth || !token) return null;
  const { data, error } = await supabaseAuth.auth.getUser(token);
  if (error || !data.user) return null;
  return data.user;
}
