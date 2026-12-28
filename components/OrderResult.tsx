'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ar } from '@/lib/data';
import { goPay, money, paid, SHOP_TEST, type Status } from '@/lib/shop';
import Bird from './Bird';
import TestNote from './TestNote';

/** Where the reader lands after the payment page. */
export default function OrderResult({ id, number, total, status, titles }: { id: string; number: number; total: number; status: Status; titles: { id: string; title: string; qty: number }[] }) {
  const [busy, setBusy] = useState(false), [failed, setFailed] = useState(false);
  const done = status === 'paid' || status === 'sent';
  useEffect(() => { if (done) paid(id); }, [done, id]);
  async function retry() { setBusy(true); setFailed(false); if (!await goPay(id)) { setBusy(false); setFailed(true); } }
  const sums = <><p>رقم الطلب: <b>{ar(number)}</b><br />المبلغ: <b>{money(total)}</b></p><p>{titles.map((t) => <span key={t.id} className="line">{t.title}{t.qty > 1 && ` × ${ar(t.qty)}`}</span>)}</p></>;
  if (done) return <div className="form-card success checkout-done"><div className="tick" aria-hidden="true">✓</div><h1>{status === 'sent' ? 'طلبك في الطريق' : SHOP_TEST ? 'نجح الدفع التجريبي' : 'شكراً لك، وصل المبلغ'}</h1>{sums}<TestNote />{!SHOP_TEST && <p>{status === 'sent' ? 'أرسلنا كتبك إلى عنوانك.' : 'سنجهّز كتبك ونتصل بك للتوصيل. احتفظ برقم الطلب.'}</p>}<Link className="btn btn-sun" href="/shelf">عُد إلى رفّ الكتب</Link></div>;
  if (status === 'cancelled') return <div className="state checkout-done"><Bird /><h1>أُلغي هذا الطلب</h1><Link className="btn btn-sun" href="/shelf">عُد إلى رفّ الكتب</Link></div>;
  return (
    <div className="form-card success checkout-done"><Bird style={{ width: 84, height: 60, margin: '0 auto .6rem', display: 'block' }} /><h1>لم يكتمل الدفع</h1>{sums}
      <TestNote card />
      <p>طلبك محفوظ. إذا خُصم المبلغ من حسابك، فلا تدفع مرة أخرى: حدّث هذه الصفحة بعد دقيقة.</p>
      <div className="auth-msg" role="alert" hidden={!failed}>تعذّر فتح صفحة الدفع. حاول بعد قليل.</div>
      <div className="actions" style={{ justifyContent: 'center' }}><button type="button" className="btn btn-sun" disabled={busy} onClick={retry}>{busy ? 'لحظة…' : 'حاول الدفع مجدداً'}</button><Link className="btn btn-ghost" href="/basket">عُد إلى السلة</Link></div></div>
  );
}
