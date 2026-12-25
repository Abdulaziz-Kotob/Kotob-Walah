'use client';
import { useCallback, useEffect, useState } from 'react';
import KW, { ar } from '@/lib/data';
import { supabase } from '@/lib/supabase';
import Bird from './Bird';

type Row = { kind: 'gender' | 'age' | 'gov' | 'all'; value: string; readers: number };
const CHARTS: { kind: Row['kind']; title: string; values: string[] }[] = [
  { kind: 'gender', title: 'الجنس', values: ['أنثى', 'ذكر'] },
  { kind: 'age', title: 'العمر', values: KW.ages },
  { kind: 'gov', title: 'المحافظة', values: KW.governorates },
];

/** Who the readers are, counting each one once. */
export default function Readers() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [accounts, setAccounts] = useState(0);
  const [failed, setFailed] = useState(false);
  const load = useCallback(async () => {
    const [sum, all] = await Promise.all([supabase().rpc('readers_summary'), supabase().rpc('list_users', {}, { count: 'exact' }).limit(1)]);
    setFailed(!!(sum.error || all.error));
    if (sum.data && !all.error) { setRows(sum.data); setAccounts(all.count ?? 0); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  if (failed) return <div className="state error"><Bird /><h3>تعذّر تحميل الملخص</h3><p>تأكد من الإنترنت ثم حاول مجدداً.</p><button type="button" className="btn btn-sun" onClick={load}>حاول مجدداً</button></div>;
  if (!rows) return <div className="loading"><div className="dots"><i /><i /><i /></div></div>;
  const count = (kind: Row['kind'], value = '') => rows.find((r) => r.kind === kind && r.value === value)?.readers ?? 0;
  const total = count('all');
  return (
    <>
      <div className="page-head"><div><h1>ملخص القرّاء</h1><p className="lead">من هم الذين كتبوا مراجعة أو تعليقاً. كل قارئ محسوب مرة واحدة، حسب آخر ما كتبه.</p></div></div>
      <dl className="tiles"><div><dt>كل الحسابات</dt><dd>{ar(accounts)}</dd></div><div><dt>كتبوا مراجعة أو تعليقاً</dt><dd>{ar(total)}</dd></div></dl>
      {!total ? <div className="state"><Bird /><h3>لا توجد أرقام بعد</h3><p>ستظهر هنا عندما يكتب القرّاء أول مراجعاتهم.</p></div> : (
        <div className="charts">
          {CHARTS.map((c) => {
            const most = Math.max(1, ...c.values.map((v) => count(c.kind, v)));
            return (
              <table key={c.kind} className="bars">
                <caption>{c.title}</caption>
                <thead className="sr"><tr><th scope="col">{c.title}</th><th scope="col">القرّاء</th></tr></thead>
                <tbody>
                  {c.values.map((v) => {
                    const n = count(c.kind, v);
                    return <tr key={v}><th scope="row">{v}</th><td><span className="track" aria-hidden="true"><i style={{ width: `${(n / most) * 100}%` }} /></span><span className="num">{ar(n)} <small>({ar(Math.round((n / total) * 100))}٪)</small></span></td></tr>;
                  })}
                </tbody>
              </table>
            );
          })}
        </div>
      )}
    </>
  );
}
