'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import KW, { countShops, level, STOCK, type Book, type Shop } from '@/lib/data';
import { useProfile } from '@/lib/reader';
import Bird from './Bird';
import Frame from './Frame';

type Search = { bookId: string; gov: number; q: string };

/** Trace a book to a bookshop. */
export default function Finder({ books, shops, bookId, gov: fromUrl, error }: { books: Book[]; shops: Shop[]; bookId: string; gov?: number; error: boolean }) {
  const profile = useProfile();
  const start = books.find((b) => b.id === bookId);
  const [book, setBook] = useState(bookId);
  const [gov, setGov] = useState(fromUrl ?? -1); // -1 = all of Kuwait
  const [open, setOpen] = useState<'gov' | 'name' | null>((fromUrl ?? -1) >= 0 ? 'gov' : null); // which of the two ways to search is unfolded
  const results = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState('');
  const [query, setQuery] = useState(''); // the text last searched for
  const [run, setRun] = useState(0);
  const [failing, setFailing] = useState(error);
  const [shown, setShown] = useState<{ key: string; ok: boolean; s: Search } | null>(null);
  const key = [book, gov, query, run].join('|');

  useEffect(() => {
    const t = setTimeout(() => setShown({ key, ok: !failing && navigator.onLine, s: { bookId: book, gov, q: query } }), 850);
    return () => clearTimeout(t);
  }, [key, failing, book, gov, query]);

  const listed = shops.some((s) => book ? level(s, book) : s.stock.length); // nothing to search in otherwise
  const read = shown?.ok ? books.find((b) => b.id === shown.s.bookId) : undefined; // the last thing on the page: come back and review it

  const again = () => setRun((n) => n + 1);
  /** One way to search at a time: by governorate, or by name. The bookshops are above the buttons, so go back up to them. */
  const search = (g: number, text: string) => {
    setGov(g); setQuery(text.trim()); if (!text) setQ(''); again();
    results.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const all = () => { setOpen(null); search(-1, ''); };
  const toggle = (k: 'gov' | 'name') => setOpen(open === k ? null : k);

  return (
    <Frame section="shops" step={start && 'find'} bookId={start?.id}>
      {start && <Link className="back" href={`/book/${start.id}`}>→ رجوع إلى «{start.title}»</Link>}
      <div className="page-head"><div><h1>{start ? `تتبّع «${start.title}»` : 'ابحث عن مكتبة في الكويت'}</h1>
        <p className="lead">{start ? 'المكتبات التي يتوفر فيها الكتاب. تحتها تستطيع البحث حسب عنوانك أو حسب اسم المكتبة.' : 'اختر كتاباً لترى أين يتوفر.'}</p></div></div>
      {!start && <div className="field"><label htmlFor="fb">الكتاب</label>
        <select className="input" id="fb" value={book} onChange={(e) => { setBook(e.target.value); again(); }}>
          <option value="">كل المكتبات (بلا كتاب محدد)</option>
          {books.map((x) => <option key={x.id} value={x.id}>{x.title}{x.author && ` — ${x.author}`}</option>)}
        </select></div>}
      <div className="found" ref={results} aria-live="polite">
        {shown?.key !== key ? <div className="loading"><Bird className="hop" style={{ width: 70, height: 46 }} /><div className="dots"><i /><i /><i /></div><span>نبحث في رفوف المكتبات…</span></div>
          : !shown.ok ? <div className="state error"><Bird /><h3>تعذّر الوصول إلى المكتبات</h3><p>يبدو أن الاتصال انقطع. تأكد من الإنترنت ثم حاول مجدداً؛ لن تفقد اختياراتك.</p><button type="button" className="btn btn-sun" onClick={() => { setFailing(false); again(); }}>حاول مجدداً</button></div>
          : <Results s={shown.s} shops={shops} b={books.find((b) => b.id === shown.s.bookId)} near={profile?.gov} all={all} />}
      </div>
      {listed && <div className="ways" role="search">
        <button type="button" className="btn btn-leaf" aria-expanded={open === 'gov'} aria-controls="by-gov" onClick={() => toggle('gov')}>ابحث حسب عنوانك <span aria-hidden="true">{open === 'gov' ? '▴' : '▾'}</span></button>
        <fieldset className="finder" id="by-gov" hidden={open !== 'gov'}><legend className="sr">المحافظة</legend><div className="chips">
          {KW.governorates.map((g, i) => (
            <label key={g} className="chip"><input type="radio" name="g" value={i} checked={i === gov} onChange={() => search(i, '')} /><span>{g}{profile?.gov === g && ' (منطقتك)'}</span></label>
          ))}
        </div></fieldset>
        <button type="button" className="btn btn-leaf" aria-expanded={open === 'name'} aria-controls="by-name" onClick={() => toggle('name')}>ابحث حسب اسم المكتبة أو المنطقة <span aria-hidden="true">{open === 'name' ? '▴' : '▾'}</span></button>
        <form className="finder by-name" id="by-name" hidden={open !== 'name'} noValidate onSubmit={(e) => { e.preventDefault(); search(-1, q); }}>
          <label className="sr" htmlFor="fq">اسم المكتبة أو المنطقة</label><input className="input" id="fq" placeholder="مثلاً: السالمية" value={q} onChange={(e) => setQ(e.target.value)} /><button className="btn btn-sun" type="submit">ابحث</button>
        </form>
      </div>}
      {read && listed && <div className="search-strip" style={{ marginTop: '1.6rem' }}><p><b>وجدت كتابك؟</b> بعد أن تقرأه، عُد واكتب رأيك؛ قرّاء آخرون يتبعون أثرك.</p><Link className="btn btn-ghost" href={`/book/${read.id}?write=1`}>اكتب مراجعتك</Link><Link className="btn btn-leaf" href="/shelf">اختر كتاباً آخر</Link></div>}
    </Frame>
  );
}

function Results({ s, shops, b, near, all }: { s: Search; shops: Shop[]; b?: Book; near?: string; all: () => void }) {
  const gov = KW.governorates[s.gov], place = gov ? `في ${gov}` : s.q ? `تطابق «${s.q}»` : 'في كل الكويت', narrowed = !!gov || !!s.q;
  // Only the bookshops the admin page lists for this book; without a book, those that have any of ours.
  const list = shops.map((shop) => ({ shop, k: b ? level(shop, b.id) : -1 }))
    .filter(({ shop: x, k }) => (b ? k > 0 : x.stock.length) && (!gov || x.gov === gov) && (!s.q || `${x.name} ${x.area} ${x.gov}`.includes(s.q)))
    .sort((x, y) => y.k - x.k);

  if (!list.length) return (
    <div className="state"><Bird />
      <h3>{b ? `«${b.title}» غير متوفر حالياً ${s.q ? `في مكتبة ${place}` : gov ? place : 'في المكتبات'}` : `لا توجد مكتبة ${place}`}</h3>
      <p>{gov ? 'قد تجده في محافظة قريبة.' : narrowed ? 'جرّب كلمة أخرى.' : 'عُد إلينا قريباً.'}</p>
      {narrowed && <button type="button" className="btn btn-sun" onClick={all}>اعرض كل المكتبات</button>}</div>
  );
  return (
    <>
      <p className="summary">{b ? <>«<b>{b.title}</b>» متوفر في <b>{countShops(list.length)}</b> {place}.</> : <>وجدنا <b>{countShops(list.length)}</b> {place}. اختر كتاباً لترى أين يتوفر.</>}{narrowed && <> <button type="button" className="text-btn" onClick={all}>اعرض كل المكتبات</button></>}</p>
      <div className="results">
        {list.map(({ shop, k }) => (
          <article key={shop.id} className={'shop' + (shop.gov === near ? ' near' : '')}>
            {shop.gov === near && <span className="near-tag">قريبة منك</span>}
            <h3>{shop.name}</h3><span className="where">{[shop.area, shop.gov, shop.hours].filter(Boolean).join('، ')}</span>
            {k >= 0 && <span className={`badge s${k}`}>{STOCK[k]}</span>}
          </article>
        ))}
      </div>
    </>
  );
}
