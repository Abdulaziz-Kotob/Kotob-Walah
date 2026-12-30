'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import KW, { ar, type Book } from '@/lib/data';
import { DELIVERY, goPay, kuwaitPhone, MAX_COPIES, money, placeOrder, priceLabel, setCopies, useBasket, type Buyer } from '@/lib/shop';
import Bird from './Bird';
import HumanCheck, { HUMAN_CHECK } from './HumanCheck';
import TestNote from './TestNote';

/** The way to buy, on each book's page. */
export function BuyButton({ book }: { book: Book }) {
  const router = useRouter(), basket = useBasket();
  if (book.price == null) return null;
  if (book.sold_out) return <button type="button" className="btn buy sold-out" disabled><span>نفدت الكمية</span> <b>غير متوفر حالياً</b></button>;
  const buy = () => { if (!basket[book.id]) setCopies(book.id, 1); router.push('/basket'); };
  return <button type="button" className="btn btn-sun buy" onClick={buy}>{basket[book.id] ? 'في سلتك: أكمل الدفع ←' : <><span>{book.price ? 'اشتر الكتاب' : 'اطلب نسختك'}</span> <b>{priceLabel(book.price)}</b></>}</button>;
}

const NOBODY: Buyer = { name: '', phone: '', gov: '', area: '', address: '', notes: '' };
const MISSING = { name: 'الاسم', phone: 'رقم الهاتف', gov: 'المحافظة', area: 'المنطقة', address: 'العنوان' };
type Needed = keyof typeof MISSING;

export default function Checkout({ books }: { books: Book[] }) {
  const router = useRouter(), basket = useBasket();
  const gone = books.filter((b) => b.price != null && b.sold_out && basket[b.id]);
  const lines = books.flatMap((b) => b.price != null && !b.sold_out && basket[b.id] ? [{ ...b, price: b.price, copies: b.price ? basket[b.id] : 1 }] : []);
  const sum = lines.reduce((n, l) => n + l.price * l.copies, 0), total = sum + DELIVERY;
  const [who, setWho] = useState(NOBODY);
  const [bad, setBad] = useState<Needed[]>([]);
  const [refused, setRefused] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [token, setToken] = useState(''), [round, setRound] = useState(0); // the "are you human" answer works once
  const form = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const field = refused ? form.current?.querySelector('.invalid') : null;
    field?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    field?.querySelector<HTMLElement>('input, textarea')?.focus({ preventScroll: true });
  }, [refused]);

  const set = (k: keyof Buyer, v: string) => { setWho((w) => ({ ...w, [k]: v })); setBad((b) => b.filter((x) => x !== k)); };
  const field = (k: Exclude<Needed, 'gov'>, label: string, max: number, err: string, more: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className={'field' + (bad.includes(k) ? ' invalid' : '')}><label htmlFor={`b-${k}`}>{label}</label>
      <input className="input" id={`b-${k}`} maxLength={max} value={who[k]} onChange={(e) => set(k, e.target.value)} {...more} /><div className="err">{err}</div></div>
  );

  async function pay(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const phone = kuwaitPhone(who.phone);
    const b = (Object.keys(MISSING) as Needed[]).filter((k) => k === 'phone' ? !phone : who[k].trim().length < (k === 'address' ? 3 : 2));
    setBad(b); setError('');
    if (b.length || !phone) { setRefused((n) => n + 1); return; }
    if (HUMAN_CHECK && !token) { setError('انتظر حتى يكتمل التحقق فوق الزر، ثم اضغط مجدداً.'); return; }
    setBusy(true);
    const { order, status } = await placeOrder(Object.fromEntries(lines.map((l) => [l.id, l.copies])), total, { ...who, phone }, token);
    if (!order) {
      setBusy(false); setToken(''); setRound((n) => n + 1);
      if (status === 409) router.refresh();
      setError(status === 409 ? 'تغيّر سعر كتاب أو لم يعد متوفراً. حدّث الصفحة وراجع سلتك.' : status === 429 ? 'وصلتنا طلبات كثيرة منك. حاول بعد ساعة.' : status === 403 ? 'لم يكتمل التحقق. حاول مجدداً.' : 'لم يصل طلبك. تأكد من الإنترنت ثم حاول مجدداً.');
      return;
    }
    // Stays busy while the payment page opens. If it does not, the order's own page offers another try.
    if (!await goPay(order.id)) router.push(`/order/${order.id}`);
  }

  const soldOut = !!gone.length && <p className="auth-msg" role="status">نفدت كمية {gone.map((b) => `«${b.title}»`).join(' و')}، فلن يدخل في طلبك.</p>;
  if (!lines.length) return <div className="state"><Bird /><h1 style={{ fontSize: '1.6rem' }}>سلتك فارغة</h1>{soldOut}<p>اختر كتاباً من الرف، ثم اضغط زر الشراء في صفحته.</p><Link className="btn btn-sun" href="/shelf">إلى رفّ الكتب</Link></div>;
  return (
    <>
      <Link className="back" href="/shelf">→ أضف كتاباً آخر</Link>
      <h1>سلتك</h1>
      <TestNote card />
      {soldOut}
      <div className="split checkout">
        <section aria-label="الكتب والمبلغ">
          <ul className="admin-list">
            {lines.map((l) => (
              <li key={l.id}>
                {l.cover ? <img src={l.cover} alt="" /> : <span className="no-cover" style={{ background: l.color }} />}
                <div className="who"><h2><Link href={`/book/${l.id}`}>{l.title}</Link></h2><span>{priceLabel(l.price)}</span></div>
                <div className="tools">
                  {l.price > 0 && <><button type="button" aria-label={`نسخة أقل من «${l.title}»`} disabled={l.copies < 2} onClick={() => setCopies(l.id, l.copies - 1)}>−</button>
                    <output aria-label={`عدد نسخ «${l.title}»`}>{ar(l.copies)}</output>
                    <button type="button" aria-label={`نسخة أخرى من «${l.title}»`} disabled={l.copies >= MAX_COPIES} onClick={() => setCopies(l.id, l.copies + 1)}>+</button></>}
                  <button type="button" className="danger" aria-label={`أزل «${l.title}» من السلة`} onClick={() => setCopies(l.id, 0)}>إزالة</button>
                </div>
              </li>
            ))}
          </ul>
          <dl className="sums"><div><dt>الكتب</dt><dd>{priceLabel(sum)}</dd></div><div><dt>التوصيل</dt><dd>{money(DELIVERY)}</dd></div><div className="total"><dt>المجموع</dt><dd>{money(total)}</dd></div></dl>
        </section>
        <form className="form-card" ref={form} noValidate onSubmit={pay}>
          <h2>أين نوصل طلبك؟</h2>
          {field('name', 'الاسم', 100, 'اكتب اسمك.', { autoComplete: 'name' })}
          {field('phone', 'رقم الهاتف', 20, 'اكتب رقماً كويتياً من ٨ أرقام.', { type: 'tel', dir: 'ltr', autoComplete: 'tel' })}
          <fieldset className={'field' + (bad.includes('gov') ? ' invalid' : '')}><legend>المحافظة</legend>
            <div className="chips">{KW.governorates.map((g) => <label key={g} className="chip"><input type="radio" name="b-gov" checked={who.gov === g} onChange={() => set('gov', g)} /><span>{g}</span></label>)}</div><div className="err">اختر محافظتك.</div></fieldset>
          {field('area', 'المنطقة', 60, 'اكتب المنطقة.', { placeholder: 'مثلاً: السالمية' })}
          {field('address', 'العنوان', 300, 'اكتب العنوان.', { placeholder: 'القطعة، الشارع، المنزل أو الشقة', autoComplete: 'street-address' })}
          <div className="field"><label htmlFor="b-notes">ملاحظات <span className="opt">(اختياري)</span></label><input className="input" id="b-notes" maxLength={300} value={who.notes} onChange={(e) => set('notes', e.target.value)} /></div>
          <p className="privacy">نستخدم اسمك وهاتفك وعنوانك لتوصيل الطلب فقط، ولا تراها إلا إدارة الموقع.</p>
          <HumanCheck key={round} onToken={setToken} />
          <div className="auth-msg" role="alert" hidden={!bad.length && !error}>{bad.length ? `بقي: ${bad.map((k) => MISSING[k]).join('، ')}.` : error}</div>
          <button className="btn btn-sun pay" type="submit" disabled={busy}>{busy ? 'لحظة…' : `ادفع ${money(total)}`}</button>
        </form>
      </div>
    </>
  );
}
