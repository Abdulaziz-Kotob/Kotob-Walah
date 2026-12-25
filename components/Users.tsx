'use client';
import { useCallback, useEffect, useState } from 'react';
import { ar } from '@/lib/data';
import { supabase } from '@/lib/supabase';
import { useAuth } from './Auth';
import Bird from './Bird';
import { toast } from './Toast';
import UserDetails from './UserDetails';

type User = { id: string; email: string; created_at: string; confirmed: boolean; last_sign_in_at: string | null; admin: boolean };

const date = new Intl.DateTimeFormat('ar-KW-u-nu-arab', { dateStyle: 'medium', timeZone: 'Asia/Kuwait' });
const day = (s: string) => date.format(new Date(s));

/** Everyone with an account. The database gives this list only to admins. */
export default function Users() {
  const { user: me } = useAuth();
  const [busy, setBusy] = useState(false);
  const [users, setUsers] = useState<User[] | null>(null);
  const [total, setTotal] = useState(0);
  const [failed, setFailed] = useState(false);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState('');

  const load = useCallback(async () => {
    const { data, error, count } = await supabase().rpc('list_users', {}, { count: 'exact' });
    setFailed(!!error); if (data) { setUsers(data); setTotal(count ?? data.length); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  // The database checks these rules again: admins only, never yourself, and never an admin's account.
  async function act(question: string, call: () => PromiseLike<{ error: unknown }>, done: string) {
    if (!confirm(question)) return;
    setBusy(true);
    const { error } = await call();
    if (!error) await load();
    toast(error ? 'لم يتم التغيير. حدّث الصفحة ثم حاول مجدداً' : done);
    setBusy(false);
  }
  const promote = (u: User) => act(`جعل ${u.email} مديراً؟ سيستطيع تعديل الكتب وحذفها، ورؤية بريد كل المستخدمين، وحذف حساباتهم، وإزالة إدارتك.`,
    () => supabase().rpc('set_admin', { target: u.id, make_admin: true }), 'أصبح مديراً');
  const demote = (u: User) => act(`إزالة صلاحية الإدارة من ${u.email}؟ سيبقى حسابه كقارئ.`,
    () => supabase().rpc('set_admin', { target: u.id, make_admin: false }), 'لم يعد مديراً');
  const remove = (u: User) => act(`حذف حساب ${u.email} وكل ما كتبه نهائياً؟ لا يمكن التراجع، لكنه يستطيع إنشاء حساب جديد.`,
    () => supabase().rpc('remove_user', { target: u.id }), 'حُذف الحساب');

  if (failed) return <div className="state error"><Bird /><h3>تعذّر تحميل المستخدمين</h3><p>تأكد من الإنترنت ثم حاول مجدداً.</p><button type="button" className="btn btn-sun" onClick={load}>حاول مجدداً</button></div>;
  if (!users) return <div className="loading"><div className="dots"><i /><i /><i /></div></div>;
  const find = q.trim().toLowerCase(), list = users.filter((u) => u.email?.toLowerCase().includes(find));
  return (
    <>
      <div className="page-head"><div><h1>المستخدمون</h1><p className="lead">كل من أنشأ حساباً في الموقع، الأحدث أولاً. العدد: {ar(total)}</p></div></div>
      <div className="field"><label htmlFor="uq">ابحث بالبريد</label><input className="input" id="uq" type="search" dir="ltr" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {total > users.length && <p className="summary">تظهر هنا أحدث {ar(users.length)} حساب فقط.</p>}
      {!list.length && <div className="state"><Bird /><h3>لا يوجد حساب بهذا البريد</h3></div>}
      <ul className="admin-list">
        {list.map((u) => (
          <li key={u.id}>
            <div className="who"><h2><bdi>{u.email}</bdi></h2><span>انضم في {day(u.created_at)} · {u.last_sign_in_at ? `آخر دخول ${day(u.last_sign_in_at)}` : 'لم يدخل بعد'}</span></div>
            {u.admin && <span className="badge s2">مدير</span>}
            {!u.confirmed && <span className="badge s1">لم يؤكد بريده</span>}
            <button type="button" className="text-btn" aria-expanded={open === u.id} aria-label={`تفاصيل ${u.email}`} onClick={() => setOpen(open === u.id ? '' : u.id)}>التفاصيل {open === u.id ? '▴' : '▾'}</button>
            {u.id === me?.id ? <span className="opt">هذا حسابك</span> : (
              <div className="tools">
                {u.admin ? <button type="button" disabled={busy} aria-label={`أزل إدارة ${u.email}`} onClick={() => demote(u)}>أزل الإدارة</button>
                  : <>
                    {u.confirmed && <button type="button" disabled={busy} aria-label={`اجعل ${u.email} مديراً`} onClick={() => promote(u)}>اجعله مديراً</button>}
                    <button type="button" className="danger" disabled={busy} aria-label={`احذف ${u.email}`} onClick={() => remove(u)}>حذف</button>
                  </>}
              </div>
            )}
            {open === u.id && <div className="user-details"><UserDetails id={u.id} day={day} /></div>}
          </li>
        ))}
      </ul>
    </>
  );
}
