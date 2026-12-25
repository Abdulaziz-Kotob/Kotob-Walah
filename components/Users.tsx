'use client';
import { useCallback, useEffect, useState } from 'react';
import { ar } from '@/lib/data';
import { supabase } from '@/lib/supabase';
import Bird from './Bird';

type User = { id: string; email: string; created_at: string; confirmed: boolean; last_sign_in_at: string | null; admin: boolean };

const date = new Intl.DateTimeFormat('ar-KW-u-nu-arab', { dateStyle: 'medium', timeZone: 'Asia/Kuwait' });
const day = (s: string) => date.format(new Date(s));

/** Everyone with an account. The database gives this list only to admins. */
export default function Users() {
  const [users, setUsers] = useState<User[] | null>(null);
  const [total, setTotal] = useState(0);
  const [failed, setFailed] = useState(false);
  const [q, setQ] = useState('');

  const load = useCallback(async () => {
    const { data, error, count } = await supabase().rpc('list_users', {}, { count: 'exact' });
    setFailed(!!error); if (data) { setUsers(data); setTotal(count ?? data.length); }
  }, []);
  useEffect(() => { void load(); }, [load]);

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
          </li>
        ))}
      </ul>
    </>
  );
}
