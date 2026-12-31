'use client';
// Managing the books. Hiding this page is only a courtesy: the database refuses changes from anyone who is not an admin.
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { Book } from '@/lib/data';
import { SHOP_OPEN } from '@/lib/shop';
import { supabase, SUPABASE_URL } from '@/lib/supabase';
import { useAuth } from './Auth';
import Articles from './Articles';
import Bird from './Bird';
import BookShops from './BookShops';
import Frame from './Frame';
import Orders from './Orders';
import { toast } from './Toast';
import Readers from './Readers';
import Users from './Users';

type Draft = Omit<Book, 'id' | 'h' | 'w' | 'mark'> & { id?: string };
const COVERS = `${SUPABASE_URL}/storage/v1/object/public/covers/`;
const STYLES: [Book['style'], string][] = [['plain', 'لون واحد'], ['stripes', 'تدرّج أصفر وأحمر'], ['blue', 'تدرّج أزرق'], ['lines', 'أبيض بخطوط'], ['taped', 'بيج بورقة ملصقة']];

/** Dark or light letters, whichever reads better on this spine. */
function darkText(style: Book['style'], color: string) {
  if (style !== 'plain') return style !== 'blue';
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  return r * .299 + g * .587 + b * .114 > 150;
}

/** Phone photos are huge: shrink to a size that suits the site. */
async function shrink(file: File): Promise<Blob> {
  const img = await createImageBitmap(file), k = Math.min(1, 1200 / Math.max(img.width, img.height));
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); img.close();
  return new Promise((ok, no) => c.toBlob((b) => b ? ok(b) : no(new Error('image')), 'image/jpeg', .86));
}
async function dropCover(url: string | null) {
  if (url?.startsWith(COVERS)) await supabase().storage.from('covers').remove([url.slice(COVERS.length)]);
}
/** Ask the site to show the change now rather than within the hour. */
async function publish() {
  const { data } = await supabase().auth.getSession();
  const res = await fetch('/api/refresh', { method: 'POST', headers: { authorization: `Bearer ${data.session?.access_token}` } }).catch(() => null);
  return !!res?.ok;
}

export default function Admin() {
  const { user, ready, admin } = useAuth();
  const [tab, setTab] = useState<'books' | 'articles' | 'orders' | 'users' | 'readers'>('books');
  if (!ready || (user && admin === null)) return <Frame><div className="loading"><Bird className="hop" style={{ width: 70, height: 46 }} /><span>لحظة…</span></div></Frame>;
  if (!admin) return (
    <Frame><div className="state" style={{ margin: '2rem auto', maxWidth: 520 }}><Bird /><h1 style={{ fontSize: '1.6rem' }}>هذه الصفحة للإدارة</h1>
      {user ? <><p>حسابك لا يملك صلاحية تعديل الكتب.</p><Link className="btn btn-sun" href="/shelf">عُد إلى رفّ الكتب</Link></>
        : <><p>سجّل الدخول بحساب الإدارة.</p><Link className="btn btn-sun" href="/login?next=/admin">سجّل الدخول</Link></>}
    </div></Frame>
  );
  return (
    <Frame>
      <nav className="admin-tabs" aria-label="أقسام الإدارة">
        {([['books', 'الكتب'], ['articles', 'المقالات'], ...(SHOP_OPEN ? [['orders', 'الطلبات']] as const : []), ['users', 'المستخدمون'], ['readers', 'ملخص القرّاء']] as const).map(([k, label]) => <button key={k} type="button" aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}>{label}</button>)}
      </nav>
      {/* kept in place so a half-written book or article survives a look at the users */}
      <div hidden={tab !== 'books'}><Books /></div>
      <div hidden={tab !== 'articles'}><Articles publish={publish} /></div>
      {tab === 'orders' && <Orders />}
      {tab === 'users' && <Users />}
      {tab === 'readers' && <Readers />}
    </Frame>
  );
}

function Books() {
  const router = useRouter();
  const [books, setBooks] = useState<Book[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState<Draft | null>(null);
  const [stocking, setStocking] = useState<Book | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase().from('books').select('*').order('position').order('id');
    setFailed(!!error); if (data) setBooks(data);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const changed = async (text: string) => {
    const live = await publish();
    router.refresh(); await load();
    toast(live ? text : text + '. سيظهر للقرّاء خلال ساعة');
  };
  async function move(i: number, by: number) {
    const next = [...books!]; [next[i], next[i + by]] = [next[i + by], next[i]];
    setBusy(true); setBooks(next);
    const saved = await Promise.all(next.map((b, n) => b.position === n + 1 ? null : supabase().from('books').update({ position: n + 1 }).eq('id', b.id).select('id')));
    if (saved.some((r) => r && (r.error || !r.data?.length))) { toast('تعذّر تغيير الترتيب'); await load(); } else await changed('تغيّر الترتيب');
    setBusy(false);
  }
  async function remove(b: Book) {
    if (!confirm(`حذف «${b.title}» مع كل مراجعاته نهائياً؟ لا يمكن التراجع. لإخفائه مؤقتاً، افتح «تعديل» وألغِ «ظاهر للقرّاء».`)) return;
    setBusy(true);
    const { data, error } = await supabase().from('books').delete().eq('id', b.id).select('id');
    if (error || !data.length) toast('تعذّر الحذف'); else { await dropCover(b.cover); await changed('حُذف الكتاب'); }
    setBusy(false);
  }

  if (editing) return <BookForm start={editing} onClose={() => setEditing(null)} onSaved={async (t) => { await changed(t); setEditing(null); }} />;
  if (stocking) return <BookShops book={stocking} onClose={() => setStocking(null)} onSaved={changed} />;
  if (failed) return <div className="state error"><Bird /><h3>تعذّر تحميل الكتب</h3><p>تأكد من الإنترنت ثم حاول مجدداً.</p><button type="button" className="btn btn-sun" onClick={load}>حاول مجدداً</button></div>;
  return (
    <>
      <div className="page-head"><div><h1>إدارة الكتب</h1><p className="lead">ما تحفظه هنا يظهر في الموقع مباشرة.</p></div>
        <button type="button" className="btn btn-sun" disabled={!books} onClick={() => setEditing({ title: '', author: '', genre: '', tagline: '', pages: null, year: null, deposit_no: '', isbn: '', review: '', cover: null, color: '#4f7a70', style: 'plain', dark: false, position: Math.max(0, ...books!.map((b) => b.position)) + 1, published: true })}>+ أضف كتاباً</button></div>
      {!books && <div className="loading"><div className="dots"><i /><i /><i /></div></div>}
      {books?.length === 0 && <div className="state"><Bird /><h3>الرف فارغ</h3><p>أضف أول كتاب.</p></div>}
      <ol className="admin-list">
        {books?.map((b, i) => (
          <li key={b.id}>
            {b.cover ? <img src={b.cover} alt="" /> : <span className="no-cover" style={{ background: b.color }} />}
            <div className="who"><h2>{b.title}</h2><span>{b.author || 'بلا مؤلف'}{!b.published && <span className="badge s0">مخفي</span>}{SHOP_OPEN && b.sold_out && <span className="badge s1">نفدت الكمية</span>}</span></div>
            <div className="tools">
              <button type="button" aria-label={`قدّم «${b.title}»`} disabled={busy || !i} onClick={() => move(i, -1)}>↑</button>
              <button type="button" aria-label={`أخّر «${b.title}»`} disabled={busy || i === books.length - 1} onClick={() => move(i, 1)}>↓</button>
              <button type="button" disabled={busy} onClick={() => setEditing(b)}>تعديل</button>
              <button type="button" disabled={busy} aria-label={`المكتبات التي يتوفر فيها «${b.title}»`} onClick={() => setStocking(b)}>المكتبات</button>
              <button type="button" className="danger" disabled={busy} onClick={() => remove(b)}>حذف</button>
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}

function BookForm({ start, onClose, onSaved }: { start: Draft; onClose: () => void; onSaved: (text: string) => Promise<void> }) {
  const [d, setD] = useState(start);
  const [file, setFile] = useState<{ blob: Blob; url: string } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const title = useRef<HTMLInputElement>(null);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const text = (k: 'title' | 'author' | 'genre' | 'tagline' | 'deposit_no' | 'isbn', label: string, max: number, opt = true, dir?: 'ltr') => (
    <div className="field"><label htmlFor={k}>{label} {opt && <span className="opt">(اختياري)</span>}</label>
      <input className="input" id={k} ref={k === 'title' ? title : undefined} maxLength={max} dir={dir} value={d[k]} onChange={(e) => set(k, e.target.value)} /></div>
  );
  const number = (k: 'pages' | 'year', label: string, min: number, max: number) => (
    <div className="field"><label htmlFor={k}>{label} <span className="opt">(اختياري)</span></label>
      <input className="input" id={k} type="number" min={min} max={max} dir="ltr" value={d[k] ?? ''} onChange={(e) => set(k, e.target.value ? Math.trunc(+e.target.value) : null)} /></div>
  );
  useEffect(() => () => { if (file) URL.revokeObjectURL(file.url); }, [file]);

  async function pick(f?: File) {
    if (!f) return;
    setError('');
    try { const blob = await shrink(f); setFile({ blob, url: URL.createObjectURL(blob) }); }
    catch { setError('لم نستطع قراءة هذه الصورة. جرّب صورة JPG أو PNG.'); }
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!d.title.trim()) { setError('اكتب عنوان الكتاب.'); title.current?.focus(); return; }
    if (!(e.currentTarget as HTMLFormElement).checkValidity()) { setError(`تأكد من عدد الصفحات وسنة النشر${SHOP_OPEN ? ' والسعر' : ''}.`); return; }
    setBusy(true); setError('');
    const db = supabase();
    let uploaded: string | null = null;
    try {
      if (file) {
        const name = `${crypto.randomUUID()}.jpg`;
        const up = await db.storage.from('covers').upload(name, file.blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
        if (up.error) throw up.error;
        uploaded = COVERS + name;
      }
      const row = {
        title: d.title.trim(), author: d.author.trim(), genre: d.genre.trim(), tagline: d.tagline.trim(), pages: d.pages, year: d.year, deposit_no: d.deposit_no.trim(), isbn: d.isbn.trim(), review: d.review.trim(),
        cover: uploaded ?? d.cover, color: d.color, style: d.style, dark: darkText(d.style, d.color), position: d.position, published: d.published,
        ...(SHOP_OPEN && { price: d.price ?? null, sold_out: !!d.sold_out }),
      };
      const { data, error } = await (d.id ? db.from('books').update(row).eq('id', d.id) : db.from('books').insert(row)).select('id');
      if (error || !data.length) throw error ?? new Error('not saved');
      if (start.cover !== row.cover) await dropCover(start.cover);
    } catch {
      await dropCover(uploaded);
      setError('لم يُحفظ الكتاب. تأكد من الإنترنت ومن أنك ما زلت مسجّل الدخول، ثم حاول مجدداً.'); setBusy(false); return;
    }
    await onSaved(d.id ? 'حُفظ التعديل' : 'أُضيف الكتاب');
  }

  const cover = file?.url ?? d.cover;
  return (
    <form className="form-card admin-form" noValidate onSubmit={save}>
      <h1>{d.id ? `تعديل «${start.title}»` : 'كتاب جديد'}</h1>
      <div className="cols">
        <div>
          {text('title', 'العنوان', 200, false)}
          <div className="two">{text('author', 'المؤلف', 200)}{text('genre', 'النوع', 100)}</div>
          <div className="two">{number('pages', 'عدد الصفحات', 1, 10000)}{number('year', 'سنة النشر', 1900, 2100)}</div>
          <div className="two">{text('deposit_no', 'رقم الإيداع', 60, true, 'ltr')}{text('isbn', 'ردمك', 60, true, 'ltr')}</div>
          {SHOP_OPEN && <div className="field"><label htmlFor="price">السعر بالدينار <span className="opt">(اختياري)</span></label>
            <input className="input" id="price" type="number" min={0} max={1000} step={0.001} dir="ltr" value={d.price == null ? '' : d.price / 1000} onChange={(e) => set('price', e.target.value ? Math.round(+e.target.value * 1000) : null)} /><p className="help">اكتب 0 إذا كان مجانياً. اتركه فارغاً إذا لم يكن للبيع. التوصيل يُضاف عند الدفع.</p>
            <label className="check"><input type="checkbox" checked={!!d.sold_out} onChange={(e) => set('sold_out', e.target.checked)} /> نفدت الكمية (يتوقف الطلب، ويظهر ذلك على زر الشراء)</label></div>}
          {text('tagline', 'جملة تعريفية', 300)}
          <div className="field"><label htmlFor="review">رأي الناشر</label>
            <textarea className="input" id="review" rows={7} maxLength={10000} value={d.review} onChange={(e) => set('review', e.target.value)} /><p className="help">كل سطر جديد يظهر كفقرة.</p></div>
        </div>
        <div>
          <div className="field"><label htmlFor="cover">صورة الغلاف</label>
            {cover && <img className="cover-now" src={cover} alt="الغلاف الحالي" />}
            <input id="cover" type="file" accept="image/*" onChange={(e) => pick(e.target.files?.[0])} /></div>
          <fieldset className="field"><legend>شكل الكتاب على الرف</legend><div className="chips">
            {STYLES.map(([k, label]) => <label key={k} className="chip"><input type="radio" name="style" checked={d.style === k} onChange={() => set('style', k)} /><span>{label}</span></label>)}
          </div></fieldset>
          {d.style === 'plain' && <div className="field"><label htmlFor="color">اللون</label><input id="color" type="color" value={d.color} onChange={(e) => set('color', e.target.value)} /></div>}
          <div className="spine-now" aria-hidden="true"><span className={`book ${d.style}${darkText(d.style, d.color) ? ' dark' : ''}`} style={{ '--c': d.color, '--h': '200px', '--w': '64px' } as React.CSSProperties}><span className="t">{d.title || 'العنوان'}</span></span></div>
          <label className="check"><input type="checkbox" checked={d.published} onChange={(e) => set('published', e.target.checked)} /> ظاهر للقرّاء</label>
        </div>
      </div>
      <div className="auth-msg" role="alert" hidden={!error}>{error}</div>
      <div className="form-actions"><button type="button" className="btn btn-ghost" disabled={busy} onClick={onClose}>إلغاء</button><button className="btn btn-sun" type="submit" disabled={busy}>{busy ? 'جارٍ الحفظ…' : 'احفظ'}</button></div>
    </form>
  );
}
