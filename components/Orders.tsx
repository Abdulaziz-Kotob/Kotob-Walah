'use client';
import { useCallback, useEffect, useState } from 'react';
import { ar } from '@/lib/data';
import { isTest, money, priceLabel, type Order, type Status } from '@/lib/shop';
import { supabase } from '@/lib/supabase';
import Bird from './Bird';
import { toast } from './Toast';

const STATUS: Record<Status, [string, string]> = { unpaid: ['لم يُدفع', 's1'], paid: ['مدفوع: جهّزه', 's2'], sent: ['أُرسل', 's0'], cancelled: ['ملغى', 's0'] };
const date = new Intl.DateTimeFormat('ar-KW-u-nu-arab', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kuwait' });
const SHOWN = 200;

/** What readers ordered. The database gives this list only to admins. */
export default function Orders() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const { data, error } = await supabase().from('orders').select('*').order('number', { ascending: false }).limit(SHOWN);
    setFailed(!!error); if (data) setOrders(data);
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function mark(o: Order, status: Status) {
    setBusy(true);
    const { data, error } = await supabase().from('orders').update({ status }).eq('id', o.id).select('id');
    await load();
    toast(error || !data.length ? 'تعذّر تغيير حالة الطلب' : 'تغيّرت حالة الطلب');
    setBusy(false);
  }

  if (failed) return <div className="state error"><Bird /><h3>تعذّر تحميل الطلبات</h3><p>تأكد من الإنترنت ثم حاول مجدداً.</p><button type="button" className="btn btn-sun" onClick={load}>حاول مجدداً</button></div>;
  if (!orders) return <div className="loading"><div className="dots"><i /><i /><i /></div></div>;
  return (
    <>
      <div className="page-head"><div><h1>الطلبات</h1><p className="lead">الأحدث أولاً. لا ترسل طلباً قبل أن يُدفع.</p></div></div>
      {!orders.length && <div className="state"><Bird /><h3>لا توجد طلبات بعد</h3></div>}
      {orders.length === SHOWN && <p className="summary">تظهر هنا أحدث {ar(SHOWN)} طلب فقط.</p>}
      <ul className="admin-list">
        {orders.map((o) => (
          <li key={o.id}>
            <div className="who"><h2>{o.name} (طلب {ar(o.number)})</h2><span>{date.format(new Date(o.created_at))}</span></div>
            <span className={`badge ${STATUS[o.status][1]}`}>{STATUS[o.status][0]}</span>
            {isTest(o) && <span className="badge s1">تجريبي: لا ترسله</span>}
            <b>{money(o.total)}</b>
            <select className="input order-status" aria-label={`حالة الطلب ${ar(o.number)}`} disabled={busy} value={o.status} onChange={(e) => mark(o, e.target.value as Status)}>
              {(Object.keys(STATUS) as Status[]).map((s) => <option key={s} value={s}>{STATUS[s][0]}</option>)}
            </select>
            <div className="user-details"><dl>
              <div><dt>الكتب</dt><dd>{o.items.map((i) => <div key={i.id}>{i.title} × {ar(i.qty)} = {priceLabel(i.price * i.qty)}</div>)}</dd></div>
              <div><dt>الهاتف</dt><dd><a href={`tel:+965${o.phone}`}><bdi dir="ltr">{o.phone}</bdi></a></dd></div>
              <div><dt>العنوان</dt><dd>{o.gov}، {o.area}، {o.address}</dd></div>
              {o.notes && <div><dt>ملاحظات</dt><dd>{o.notes}</dd></div>}
            </dl></div>
          </li>
        ))}
      </ul>
    </>
  );
}
