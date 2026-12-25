import { revalidateTag } from 'next/cache';
import { SUPABASE_KEY, SUPABASE_URL } from '@/lib/supabase';

/** Called by the admin page after a change, so readers see it at once. */
export async function POST(req: Request) {
  const authorization = req.headers.get('authorization');
  if (!authorization) return new Response(null, { status: 401 });
  // Row level security returns a row here only to an admin.
  const res = await fetch(`${SUPABASE_URL}/rest/v1/admins?select=user_id`, { headers: { apikey: SUPABASE_KEY, authorization }, cache: 'no-store' });
  if (!res.ok || !(await res.json()).length) return new Response(null, { status: 403 });
  revalidateTag('books', { expire: 0 });
  return new Response(null, { status: 204 });
}
