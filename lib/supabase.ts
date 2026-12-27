import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// The publishable key is meant to be public. What each visitor may read or change is decided
// by the row level security rules in the database.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://fpmdscmhvgtjczpfnmuk.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_zUd7QOaVS-i3YK3byhgQgA_CKfd_KYB';

let client: SupabaseClient | undefined;
/** The browser's client, signed in as the current reader. */
export function supabase() {
  return (client ??= createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { flowType: 'implicit', detectSessionInUrl: true, persistSession: true } }));
}
