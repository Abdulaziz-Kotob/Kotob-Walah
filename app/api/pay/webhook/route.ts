import { confirmPayment, SHOP_READY } from '@/lib/pay';

/** MyFatoorah also calls this directly, for readers who close the page after paying. The message is only a hint: confirmPayment asks MyFatoorah itself. */
export async function POST(req: Request) {
  if (!SHOP_READY) return new Response(null, { status: 404 });
  const body = await req.json().catch(() => null);
  try { await confirmPayment(String(body?.Data?.Transaction?.PaymentId ?? '')); }
  catch (e) { console.error(e); return new Response(null, { status: 500 }); } // they try again later
  return new Response(null, { status: 200 });
}
