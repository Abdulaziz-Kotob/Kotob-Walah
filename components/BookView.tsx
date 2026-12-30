'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import KW, { ar, type Book } from '@/lib/data';
import { useReviews } from '@/lib/reader';
import { SHOP_OPEN } from '@/lib/shop';
import { READABLE_BOOK } from '@/lib/story';
import { BuyButton } from './Checkout';
import Frame from './Frame';
import { focusForm, ReviewForm, ReviewList } from './Reviews';

/** /book/b1?write=1 goes straight to the form. */
function OpenForm() {
  const write = useSearchParams().has('write');
  useEffect(() => { if (!write) return; const t = setTimeout(focusForm, 50); return () => clearTimeout(t); }, [write]);
  return null;
}

export default function BookView({ book: b }: { book: Book }) {
  const [reviewed, setReviewed] = useState(false);
  const { list = [] } = useReviews({ book_id: b.id });
  const average = list.length ? list.reduce((n, r) => n + (r.stars ?? 0), 0) / list.length : 0;
  const facts = [b.author, b.genre, b.pages && `${ar(b.pages)} صفحة`, b.year && ar(b.year)].filter(Boolean);
  const ids = [['رقم الإيداع', b.deposit_no], ['ردمك', b.isbn]].filter(([, n]) => n);
  const readable = b.id === READABLE_BOOK, sold = SHOP_OPEN && b.price != null;
  const gone = sold && !!b.sold_out; // no copies left: nothing on this page sends the reader looking for one
  return (
    <Frame section="shelf" step={reviewed && !gone ? 'find' : 'book'} bookId={b.id} noFind={gone}>
      <Suspense><OpenForm /></Suspense>
      <Link className="back" href="/shelf">→ رجوع إلى الرف</Link>
      <section className="book-hero">
        {b.cover ? <img className="cover-img" src={b.cover} alt={`غلاف ${b.title}`} />
          : <div className={'cover' + (b.dark ? ' dark' : '')} style={{ '--c': b.color } as React.CSSProperties} aria-hidden="true"><span className="ct">{b.title}</span><span className="ca">{b.author}</span><img className="cl" src="/assets/logo.png" alt="" /></div>}
        <div>
          <h1>{b.title}</h1>
          {b.tagline && <p className="lead">{b.tagline}</p>}
          {!!facts.length && <ul className="facts">{facts.map((f) => <li key={f}>{f}</li>)}</ul>}
          <div className="note"><h2>رأي الناشر</h2>{b.review.split('\n').filter((p) => p.trim()).map((p, i) => <p key={i}>{p}</p>)}</div>
          {!!ids.length && <dl className="book-ids">{ids.map(([label, n]) => <div key={label}><dt>{label}</dt><dd><bdi dir="ltr">{n}</bdi></dd></div>)}</dl>}
          <div className="actions">{sold && <BuyButton book={b} />}{readable && <Link className={`btn ${sold ? 'btn-leaf' : 'btn-sun'}`} href="/read">📖 اقرأ القصة كاملة ←</Link>}{!gone && <Link className={`btn ${readable || sold ? 'btn-ghost' : 'btn-sun'}`} href={`/find/${b.id}`}>تتبّع الكتاب في مكتبات الكويت ←</Link>}<button type="button" className="btn btn-ghost" onClick={focusForm}>اكتب مراجعتك</button></div>
        </div>
      </section>
      <section className="split">
        <div>
          <div className="section-title" style={{ marginTop: 0 }}><h2>مراجعات القرّاء</h2><span className="meta">{!!average && <><b className="average">★ {ar(average.toFixed(1)).replace('.', '٫')}</b> من ٥ </>}({ar(list.length)} مراجعة)</span></div>
          <ReviewList item={{ book_id: b.id }} empty={`كن أول من يكتب رأيه في «${b.title}». يستغرق ذلك أقل من دقيقة.`} />
        </div>
        <ReviewForm item={{ book_id: b.id }} title="اكتب مراجعتك" onDone={() => setReviewed(true)} thanks={(p) => gone ? {
          text: 'نُشرت مراجعتك على صفحة الكتاب.',
          cta: <Link className="btn btn-sun" href="/shelf">إلى رفّ الكتب ←</Link>,
        } : ({
          text: `نُشرت مراجعتك على صفحة الكتاب. الخطوة الأخيرة: ابحث عن «${b.title}» في مكتبة قريبة منك.`,
          cta: <Link className="btn btn-sun" href={`/find/${b.id}?gov=${KW.governorates.indexOf(p.gov)}`}>تتبّع الكتاب في {p.gov} ←</Link>,
        })} />
      </section>
    </Frame>
  );
}
