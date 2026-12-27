import { paymentUrl, SHOP_READY } from '@/lib/pay';

/** The reader pressed "pay": answers with the address of MyFatoorah's payment page. */
export async function POST(req: Request) {
  if (!SHOP_READY) return new Response(null, { status: 404 });
  const body = await req.json().catch(() => null);
  try {
    const url = await paymentUrl(String(body?.order ?? ''));
    return url ? Response.json({ url }) : new Response(null, { status: 404 });
  } catch (e) { console.error(e); return new Response(null, { status: 502 }); }
}
