// Counts requests per visitor in the database, so the count holds on every server and survives restarts. Server only.
import { createHmac } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL } from './supabase';

/** Signed in as the server itself: it may do what no visitor may. */
export const serverDb = () => createClient(SUPABASE_URL, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });

/** One home or phone owns a whole block of IPv6 addresses (its first four groups), so the block counts as one visitor. */
export function sameVisitor(ip: string) {
  if (!ip.includes(':') || ip.includes('.')) return ip;
  const [start, end] = ip.toLowerCase().split('::'), a = start ? start.split(':') : [], b = end ? end.split(':') : [];
  const groups = end === undefined ? a : [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b];
  return groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '')).join(':');
}

/** The visitor's address, scrambled so it cannot be read back. Vercel writes this header itself; a visitor cannot choose it. */
export function visitor(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
  return createHmac('sha256', process.env.SUPABASE_SECRET_KEY!).update(sameVisitor(ip)).digest('base64url').slice(0, 22);
}

/** Counts this request, or answers false when there were already "most" in the last "seconds". Throws when it cannot count. */
export async function allow(bucket: string, most: number, seconds: number): Promise<boolean> {
  const { data, error } = await serverDb().rpc('use_once', { bucket, most, seconds }).abortSignal(AbortSignal.timeout(8000));
  if (error) throw new Error(`Could not count the request: ${error.message}`);
  return data === true;
}
