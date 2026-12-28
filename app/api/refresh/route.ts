import { revalidateTag } from 'next/cache';
import { SUPABASE_KEY, SUPABASE_URL } from '@/lib/supabase';

/** Called by the admin page after a change, so readers see it at once. */
export async function POST(req: Request) {
  const authorization = req.headers.get('authorization');
  if (!authorization) return new Response(null, { status: 401 });
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/is_admin`, { method: 'POST', headers: { apikey: SUPABASE_KEY, authorization }, cache: 'no-store' });
  if (!res.ok || (await res.json()) !== true) return new Response(null, { status: 403 });
  revalidateTag('books', { expire: 0 });
  return new Response(null, { status: 204 });
}
