'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import KW, { countShops, level, STOCK, type Book, type Shop } from '@/lib/data';
import { supabase } from '@/lib/supabase';
import Bird from './Bird';
import { toast } from './Toast';

const EMPTY = { name: '', area: '', gov: '', hours: '' };

/** Admin: the bookshops that have this book, and nothing else. Others are added from the ones known already, or as new ones. */
export default function BookShops({ book, onClose, onSaved }: { book: Book; onClose: () => void; onSaved: (text: string) => Promise<void> }) {
  const [shops, setShops] = useState<Shop[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [d, setD] = useState(EMPTY);
  const [error, setError] = useState('');
  const form = useRef<HTMLFormElement>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase().from('shops').select('id,name,area,gov,hours,stock:shop_books(book_id,level)').order('name');
    setFailed(!!error); if (data) setShops(data);
  }, []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { if (adding) form.current?.querySelector('input')?.focus(); }, [adding]);

  // 0 = not there, which is simply no row.
  const put = (shop: string, k: number) => k
    ? supabase().from('shop_books').upsert({ shop_id: shop, book_id: book.id, level: k }).select('shop_id')
    : supabase().from('shop_books').delete().eq('shop_id', shop).eq('book_id', book.id).select('shop_id');

  async function change(s: Shop, k: number) {
    setBusy(true);
    const { data, error } = await put(s.id, k);
    await load();
    if (error || !data.length) toast('لم يُحفظ التغيير. حدّث الصفحة ثم حاول مجدداً'); else await onSaved(k ? `${s.name}: ${STOCK[k]}` : `أُزيلت ${s.name} من هذا الكتاب`);
    setBusy(false);
  }
  // Offered only for a bookshop that no book uses any more, so a book never loses one by accident.
  async function remove(s: Shop) {
    if (!confirm(`حذف «${s.name}» وبياناتها نهائياً؟ لا يوجد أي كتاب مسجّل فيها.`)) return;
    setBusy(true);
    const { data, error } = await supabase().from('shops').delete().eq('id', s.id).select('id');
    await load();
    if (error || !data.length) toast('تعذّر حذف المكتبة'); else await onSaved('حُذفت المكتبة');
    setBusy(false);
  }
  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const row = { name: d.name.trim(), area: d.area.trim(), gov: d.gov, hours: d.hours.trim() };
    if (row.name.length < 2 || row.area.length < 2 || !row.gov) { setError('اكتب اسم المكتبة ومنطقتها، واختر المحافظة.'); return; }
    setBusy(true); setError('');
    const { data, error } = await supabase().from('shops').insert(row).select('id').single();
    if (error) { setError(error.code === '23505' ? 'هذه المكتبة مسجّلة من قبل. اخترها من «مكتبات أضفتها من قبل».' : 'لم تُحفظ المكتبة. تأكد من الإنترنت ومن أنك ما زلت مسجّل الدخول، ثم حاول مجدداً.'); setBusy(false); return; }
    const linked = await put(data.id, 2);
    await load();
    setD(EMPTY); setAdding(false);
    await onSaved(linked.error ? 'أُضيفت المكتبة. اختر الآن توفّر الكتاب فيها' : 'أُضيفت المكتبة، والكتاب متوفر فيها');
    setBusy(false);
  }

  const field = (k: 'name' | 'area' | 'hours', label: string, max: number, placeholder: string, opt = false) => (
    <div className="field"><label htmlFor={`shop-${k}`}>{label} {opt && <span className="opt">(اختياري)</span>}</label>
      <input className="input" id={`shop-${k}`} maxLength={max} placeholder={placeholder} value={d[k]} onChange={(e) => setD({ ...d, [k]: e.target.value })} /></div>
  );
  const mine = shops?.filter((s) => level(s, book.id)) ?? [], others = shops?.filter((s) => !level(s, book.id)) ?? [];
  const where = (s: Shop) => [s.area, s.gov, s.hours].filter(Boolean).join('، ');

  return (
    <>
      <button type="button" className="back text-btn" onClick={onClose}>→ رجوع إلى الكتب</button>
      <div className="page-head"><div><h1>مكتبات «{book.title}»</h1><p className="lead">لا يرى القرّاء في صفحة هذا الكتاب إلا المكتبات التي هنا. يُحفظ كل تغيير مباشرة.</p></div>
        {!adding && <button type="button" className="btn btn-sun" disabled={!shops} onClick={() => setAdding(true)}>+ أضف مكتبة</button>}</div>
      {adding && !!others.length && (
        <section className="known-shops" aria-labelledby="known"><h2 id="known">مكتبات أضفتها من قبل</h2>
          <ul className="admin-list">{others.map((s) => (
            <li key={s.id}><div className="who"><h3>{s.name}</h3><span>{where(s)}</span></div>
              <div className="tools"><button type="button" disabled={busy} aria-label={`أضف ${s.name} لهذا الكتاب`} onClick={() => change(s, 2)}>+ أضفها لهذا الكتاب</button>
                {!s.stock.length && <button type="button" className="danger" disabled={busy} aria-label={`احذف ${s.name} نهائياً`} onClick={() => remove(s)}>حذف نهائي</button>}</div></li>
          ))}</ul></section>
      )}
      {adding && (
        <form className="form-card admin-form add-shop" ref={form} noValidate onSubmit={add}>
          <h2>مكتبة جديدة</h2>
          <div className="two">{field('name', 'اسم المكتبة', 100, 'مثلاً: مكتبة الورّاق')}{field('area', 'المنطقة', 60, 'مثلاً: السالمية')}</div>
          <fieldset className="field"><legend>المحافظة</legend><div className="chips">{KW.governorates.map((g) => <label key={g} className="chip"><input type="radio" name="shop-gov" checked={d.gov === g} onChange={() => setD({ ...d, gov: g })} /><span>{g}</span></label>)}</div></fieldset>
          {field('hours', 'أوقات العمل', 60, 'مثلاً: ٩ ص – ١٠ م', true)}
          <div className="auth-msg" role="alert" hidden={!error}>{error}</div>
          <div className="form-actions"><button type="button" className="btn btn-ghost" disabled={busy} onClick={() => { setAdding(false); setError(''); }}>إغلاق</button><button className="btn btn-sun" type="submit" disabled={busy}>{busy ? 'جارٍ الحفظ…' : 'أضف المكتبة'}</button></div>
        </form>
      )}
      {failed ? <div className="state error"><Bird /><h3>تعذّر تحميل المكتبات</h3><p>تأكد من الإنترنت ثم حاول مجدداً.</p><button type="button" className="btn btn-sun" onClick={load}>حاول مجدداً</button></div>
        : !shops ? <div className="loading"><div className="dots"><i /><i /><i /></div></div>
        : !mine.length ? <div className="state"><Bird /><h3>لا توجد مكتبات لهذا الكتاب بعد</h3><p>اضغط «أضف مكتبة» لتحدد أين يتوفر.</p></div>
        : <p className="summary">الكتاب متوفر في <b>{countShops(mine.length)}</b>.</p>}
      <ul className="admin-list">
        {mine.map((s) => (
          <li key={s.id}>
            <div className="who"><h2>{s.name}</h2><span>{where(s)}</span></div>
            <fieldset className="stock" disabled={busy}><legend className="sr">توفّر الكتاب في {s.name}</legend><div className="chips">
              {[2, 1].map((k) => <label key={k} className="chip"><input type="radio" name={`stock-${s.id}`} checked={level(s, book.id) === k} onChange={() => change(s, k)} /><span>{STOCK[k]}</span></label>)}
            </div></fieldset>
            <div className="tools"><button type="button" className="danger" disabled={busy} aria-label={`أزل ${s.name} من هذا الكتاب`} onClick={() => change(s, 0)}>أزلها من هذا الكتاب</button></div>
          </li>
        ))}
      </ul>
    </>
  );
}
