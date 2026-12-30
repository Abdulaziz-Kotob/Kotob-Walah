'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import KW, { ar, level, STOCK, type Book, type Shop } from '@/lib/data';
import { supabase } from '@/lib/supabase';
import Bird from './Bird';
import { toast } from './Toast';

const EMPTY = { name: '', area: '', gov: '', hours: '' };

/** Admin: which bookshops have this book, and adding a bookshop that is not listed yet. */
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
    if (error || !data.length) toast('لم يُحفظ التغيير. حدّث الصفحة ثم حاول مجدداً'); else await onSaved(`${s.name}: ${STOCK[k]}`);
    setBusy(false);
  }
  async function remove(s: Shop) {
    if (!confirm(`حذف «${s.name}» من الموقع نهائياً، مع كل الكتب المسجّلة فيها؟ إن كان هذا الكتاب وحده غير متوفر فيها، فاختر «${STOCK[0]}» بدلاً من الحذف.`)) return;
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
    if (error) { setError(error.code === '23505' ? 'هذه المكتبة موجودة في القائمة.' : 'لم تُحفظ المكتبة. تأكد من الإنترنت ومن أنك ما زلت مسجّل الدخول، ثم حاول مجدداً.'); setBusy(false); return; }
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
  const have = shops?.filter((s) => level(s, book.id)).length ?? 0;

  return (
    <>
      <button type="button" className="back text-btn" onClick={onClose}>→ رجوع إلى الكتب</button>
      <div className="page-head"><div><h1>مكتبات «{book.title}»</h1><p className="lead">اختر توفّر الكتاب في كل مكتبة. يُحفظ اختيارك مباشرة ويظهر للقرّاء.</p></div>
        {!adding && <button type="button" className="btn btn-sun" disabled={!shops} onClick={() => setAdding(true)}>+ أضف مكتبة جديدة</button>}</div>
      {adding && (
        <form className="form-card admin-form add-shop" ref={form} noValidate onSubmit={add}>
          <h2>مكتبة جديدة</h2>
          <div className="two">{field('name', 'اسم المكتبة', 100, 'مثلاً: مكتبة الورّاق')}{field('area', 'المنطقة', 60, 'مثلاً: السالمية')}</div>
          <fieldset className="field"><legend>المحافظة</legend><div className="chips">{KW.governorates.map((g) => <label key={g} className="chip"><input type="radio" name="shop-gov" checked={d.gov === g} onChange={() => setD({ ...d, gov: g })} /><span>{g}</span></label>)}</div></fieldset>
          {field('hours', 'أوقات العمل', 60, 'مثلاً: ٩ ص – ١٠ م', true)}
          <div className="auth-msg" role="alert" hidden={!error}>{error}</div>
          <div className="form-actions"><button type="button" className="btn btn-ghost" disabled={busy} onClick={() => { setAdding(false); setError(''); }}>إلغاء</button><button className="btn btn-sun" type="submit" disabled={busy}>{busy ? 'جارٍ الحفظ…' : 'أضف المكتبة'}</button></div>
        </form>
      )}
      {failed ? <div className="state error"><Bird /><h3>تعذّر تحميل المكتبات</h3><p>تأكد من الإنترنت ثم حاول مجدداً.</p><button type="button" className="btn btn-sun" onClick={load}>حاول مجدداً</button></div>
        : !shops ? <div className="loading"><div className="dots"><i /><i /><i /></div></div>
        : !shops.length ? <div className="state"><Bird /><h3>لا توجد مكتبات بعد</h3><p>أضف أول مكتبة.</p></div>
        : <p className="summary">الكتاب متوفر في <b>{ar(have)}</b> من {ar(shops.length)} مكتبة.</p>}
      <ul className="admin-list">
        {shops?.map((s) => (
          <li key={s.id}>
            <div className="who"><h2>{s.name}</h2><span>{[s.area, s.gov, s.hours].filter(Boolean).join('، ')}</span></div>
            <fieldset className="stock" disabled={busy}><legend className="sr">توفّر الكتاب في {s.name}</legend><div className="chips">
              {STOCK.map((label, k) => <label key={k} className="chip"><input type="radio" name={`stock-${s.id}`} checked={level(s, book.id) === k} onChange={() => change(s, k)} /><span>{label}</span></label>)}
            </div></fieldset>
            <div className="tools"><button type="button" className="danger" disabled={busy} aria-label={`احذف ${s.name}`} onClick={() => remove(s)}>حذف</button></div>
          </li>
        ))}
      </ul>
    </>
  );
}
