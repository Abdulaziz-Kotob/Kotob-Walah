import { allow, serverDb, visitor } from '@/lib/limit';
import { SHOP_READY } from '@/lib/pay';

const HOUR = 3600, no = (status: number) => new Response(null, { status });
const text = (v: unknown) => (typeof v === 'string' ? v : '');

/** With Cloudflare Turnstile switched on (both keys set), a script cannot order without passing its check. */
async function human(token: string) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: new URLSearchParams({ secret, response: token }), cache: 'no-store', signal: AbortSignal.timeout(10_000) });
  return (await res.json()).success === true;
}

/** The only way to order. The database still works out the price itself. */
export async function POST(req: Request) {
  if (!SHOP_READY) return no(404);
  const body = await req.json().catch(() => null), b = body?.buyer;
  if (!b || typeof body.basket !== 'object' || !Number.isSafeInteger(body.expected)) return no(400);
  try {
    // Many phones can share one address, so this leaves room for several real buyers.
    if (!await allow(`order:${visitor(req)}`, 20, HOUR)) return no(429);
    if (!await human(text(body.token))) return no(403);
    const { data, error } = await serverDb().rpc('place_order', {
      basket: body.basket, expected: body.expected, name: text(b.name), phone: text(b.phone), gov: text(b.gov), area: text(b.area), address: text(b.address), notes: text(b.notes),
    }).single();
    if (!error) return Response.json(data);
    if (error.code === 'P0409') return no(409);
    if (error.code === 'P0429') return no(429);
    if (/^2[23]/.test(error.code)) return no(400); // refused by the database's own checks
    throw new Error(`Could not place the order: ${error.message}`);
  } catch (e) { console.error(e); return no(502); }
}
