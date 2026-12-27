import { confirmPayment, SHOP_READY, SITE } from '@/lib/pay';

const UNSURE = `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>نتأكد من الدفع</title>
<body style="font-family:Tahoma,sans-serif;text-align:center;padding:20vh 1rem;line-height:1.9;background:#fbf8f1;color:#1f3330"><h1>لم نستطع التأكد من الدفع بعد</h1><p>لا تدفع مرة أخرى. انتظر لحظة ثم اضغط الزر.</p><p><a href="" style="background:#f2b40c;color:#3a2800;padding:.7rem 1.3rem;border-radius:12px;text-decoration:none">تأكد مجدداً</a></p></body></html>`;

/** MyFatoorah sends the reader back here, whether the payment worked or not. */
export async function GET(req: Request) {
  if (!SHOP_READY) return new Response(null, { status: 404 });
  try {
    const order = await confirmPayment(new URL(req.url).searchParams.get('paymentId'));
    return new Response(null, { status: 303, headers: { location: SITE + (order ? `/order/${order}` : '/basket') } });
  } catch (e) {
    console.error(e);
    return new Response(UNSURE, { status: 502, headers: { 'content-type': 'text/html; charset=utf-8' } }); // pressing the button asks again
  }
}
