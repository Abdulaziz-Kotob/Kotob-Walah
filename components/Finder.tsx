'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import KW, { ar, level, STOCK, type Book, type Shop } from '@/lib/data';
import { useProfile } from '@/lib/reader';
import Bird from './Bird';
import Frame from './Frame';

type Search = { bookId: string; gov: number; q: string };

/** Trace a book to a bookshop. */
export default function Finder({ books, shops, bookId, gov: fromUrl, error }: { books: Book[]; shops: Shop[]; bookId: string; gov?: number; error: boolean }) {
  const profile = useProfile();
  const start = books.find((b) => b.id === bookId);
  const [book, setBook] = useState(bookId);
  const [picked, setPicked] = useState<number | undefined>(fromUrl);
  const [q, setQ] = useState('');
  const [query, setQuery] = useState(''); // the text last searched for
  const [run, setRun] = useState(0);
  const [failing, setFailing] = useState(error);
  const [shown, setShown] = useState<{ key: string; ok: boolean; s: Search } | null>(null);
  const gov = picked ?? (profile && bookId ? KW.governorates.indexOf(profile.gov) : -1);
  const key = [book, gov, query, run].join('|');

  useEffect(() => {
    const t = setTimeout(() => setShown({ key, ok: !failing && navigator.onLine, s: { bookId: book, gov, q: query } }), 850);
    return () => clearTimeout(t);
  }, [key, failing, book, gov, query]);

  const search = (text = q) => { setQuery(text.trim()); setRun((n) => n + 1); };

  return (
    <Frame section="shops" step={start && 'find'} bookId={start?.id}>
      {start && <Link className="back" href={`/book/${start.id}`}>→ رجوع إلى «{start.title}»</Link>}
      <div className="page-head"><div><h1>{start ? `تتبّع «${start.title}»` : 'ابحث عن مكتبة في الكويت'}</h1>
        <p className="lead">اختر الكتاب والمحافظة، ثم اضغط «ابحث». سنريك المكتبات التي تبيعه.</p></div></div>
      <form className="finder" role="search" noValidate onSubmit={(e) => { e.preventDefault(); search(); }}>
        <div className="finder-row">
          <div className="field" style={{ margin: 0 }}><label htmlFor="fb">الكتاب</label>
            <select className="input" id="fb" value={book} onChange={(e) => { setBook(e.target.value); search(); }}>
              <option value="">كل المكتبات (بلا كتاب محدد)</option>
              {books.map((x) => <option key={x.id} value={x.id}>{x.title}{x.author && ` — ${x.author}`}</option>)}
            </select></div>
          <div className="field" style={{ margin: 0 }}><label htmlFor="fq">اسم المكتبة أو المنطقة <span className="opt">(اختياري)</span></label><input className="input" id="fq" placeholder="مثلاً: السالمية" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <button className="btn btn-sun" type="submit" style={{ height: 46 }}>ابحث</button>
        </div>
        <fieldset className="field" style={{ margin: 0 }}><legend>المحافظة</legend><div className="chips">
          {['كل الكويت', ...KW.governorates].map((g, i) => (
            <label key={g} className="chip"><input type="radio" name="g" value={i - 1} checked={i - 1 === gov} onChange={() => { setPicked(i - 1); search(); }} /><span>{g}{profile?.gov === g && ' (منطقتك)'}</span></label>
          ))}
        </div></fieldset>
      </form>
      <div aria-live="polite">
        {shown?.key !== key ? <div className="loading"><Bird className="hop" style={{ width: 70, height: 46 }} /><div className="dots"><i /><i /><i /></div><span>نبحث في رفوف المكتبات…</span></div>
          : !shown.ok ? <div className="state error" style={{ marginTop: '1.4rem' }}><Bird /><h3>تعذّر الوصول إلى المكتبات</h3><p>يبدو أن الاتصال انقطع. تأكد من الإنترنت ثم حاول مجدداً؛ لن تفقد اختياراتك.</p><button type="button" className="btn btn-sun" onClick={() => { setFailing(false); search(); }}>حاول مجدداً</button></div>
          : <Results s={shown.s} shops={shops} b={books.find((b) => b.id === shown.s.bookId)} near={profile?.gov} widen={() => { if (gov >= 0) { setPicked(-1); search(); } else { setQ(''); search(''); } }} />}
      </div>
    </Frame>
  );
}

function Results({ s, shops, b, near, widen }: { s: Search; shops: Shop[]; b?: Book; near?: string; widen: () => void }) {
  const gov = KW.governorates[s.gov], place = gov ?? 'كل الكويت';
  const list = shops.filter((x) => (!gov || x.gov === gov) && (!s.q || `${x.name} ${x.area} ${x.gov}`.includes(s.q)))
    .map((shop) => ({ shop, k: b ? level(shop, b.id) : -1 }));
  if (b) list.sort((x, y) => y.k - x.k);
  const have = list.filter((x) => x.k > 0).length;

  if (!list.length || (b && !have)) return (
    <div className="state" style={{ marginTop: '1.4rem' }}><Bird />
      <h3>{!list.length ? `لا توجد مكتبة${s.q ? ' بهذا الاسم' : ''} في ${place} بعد` : `«${b!.title}» غير متوفر حالياً في ${place}`}</h3>
      <p>{gov ? 'جرّب البحث في كل الكويت؛ قد تجده في محافظة قريبة.' : 'جرّب كلمة أخرى، أو امسح خانة البحث.'}</p>
      <button type="button" className="btn btn-sun" onClick={widen}>{gov ? 'ابحث في كل الكويت' : 'امسح البحث'}</button></div>
  );
  return (
    <>
      <p className="summary">{b ? <>«<b>{b.title}</b>» متوفر في <b>{ar(have)}</b> من {ar(list.length)} مكتبات في {place}.</> : <>وجدنا <b>{ar(list.length)}</b> مكتبات في {place}. اختر كتاباً لترى أين يتوفر.</>}</p>
      <div className="results">
        {list.map(({ shop, k }) => (
          <article key={shop.id} className={'shop' + (shop.gov === near && k !== 0 ? ' near' : '')}>
            {shop.gov === near && <span className="near-tag">قريبة منك</span>}
            <h3>{shop.name}</h3><span className="where">{[shop.area, shop.gov, shop.hours].filter(Boolean).join('، ')}</span>
            {k >= 0 && <span className={`badge s${k}`}>{STOCK[k]}</span>}
          </article>
        ))}
      </div>
      {b && <div className="search-strip" style={{ marginTop: '1.6rem' }}><p><b>وجدت كتابك؟</b> بعد أن تقرأه، عُد واكتب رأيك؛ قرّاء آخرون يتبعون أثرك.</p><Link className="btn btn-ghost" href={`/book/${b.id}?write=1`}>اكتب مراجعتك</Link><Link className="btn btn-leaf" href="/shelf">اختر كتاباً آخر</Link></div>}
    </>
  );
}
