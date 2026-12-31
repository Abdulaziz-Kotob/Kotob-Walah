'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ar, articleDay, countComments, type Article } from '@/lib/data';
import { dropPdf, uploadPdf } from '@/lib/pdfs';
import { supabase } from '@/lib/supabase';
import Bird from './Bird';
import PdfField, { type Pdf } from './PdfField';
import { toast } from './Toast';

type Row = Article & { comments: { id: string }[] };
type Draft = { id?: string; title: string; body: string; pdf: string | null };

/** Admin: write articles, and move the older ones, comments and all, to "previous articles". Readers can only comment. */
export default function Articles({ publish }: { publish: () => Promise<boolean> }) {
  const router = useRouter();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase().from('articles').select('*,comments:reviews(id)').eq('kind', 'article').order('created_at', { ascending: false }).order('id');
    setFailed(!!error); if (data) setRows(data);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const changed = async (text: string) => {
    const live = await publish();
    router.refresh(); await load();
    toast(live ? text : text + '. سيظهر للقرّاء خلال ساعة');
  };
  async function act(call: () => PromiseLike<{ data: unknown[] | null; error: unknown }>, done: string, after?: () => Promise<void>) {
    setBusy(true);
    const { data, error } = await call();
    if (error || !data?.length) { toast('لم يتم التغيير. حدّث الصفحة ثم حاول مجدداً'); await load(); } else { await after?.(); await changed(done); }
    setBusy(false);
  }
  // The comments belong to the article itself, so they move with it.
  const move = (ids: string[], archived: boolean, done: string) => act(() => supabase().from('articles').update({ archived }).in('id', ids).select('id'), done);
  const remove = (a: Row) => {
    const n = a.comments.length;
    if (confirm(`حذف «${a.title}» نهائياً${n ? ` مع ${countComments(n)}` : ''}؟ لا يمكن التراجع. لإبقائها مع تعليقاتها، انقلها إلى المقالات السابقة بدلاً من الحذف.`)) void act(() => supabase().from('articles').delete().eq('id', a.id).select('id'), 'حُذفت المقالة', () => dropPdf('article', a.pdf));
  };

  if (editing) return <ArticleForm start={editing} onClose={() => setEditing(null)} onSaved={async (t) => { await changed(t); setEditing(null); }} />;
  if (failed) return <div className="state error"><Bird /><h3>تعذّر تحميل المقالات</h3><p>تأكد من الإنترنت ثم حاول مجدداً.</p><button type="button" className="btn btn-sun" onClick={load}>حاول مجدداً</button></div>;
  const current = rows?.filter((a) => !a.archived) ?? [], old = rows?.filter((a) => a.archived) ?? [], older = current.slice(1);
  const list = (items: Row[]) => (
    <ol className="admin-list">
      {items.map((a) => (
        <li key={a.id}>
          <div className="who"><h3>{a.title}</h3><span>{articleDay(a)}، {countComments(a.comments.length)}{a.pdf && '، ملف PDF'}</span></div>
          <div className="tools">
            <button type="button" disabled={busy} aria-label={`عدّل «${a.title}»`} onClick={() => setEditing({ id: a.id, title: a.title, body: a.body, pdf: a.pdf })}>تعديل</button>
            {a.archived ? <button type="button" disabled={busy} aria-label={`أعد «${a.title}» إلى المقالات الحالية`} onClick={() => move([a.id], false, 'عادت المقالة مع تعليقاتها')}>أعدها إلى الحالية</button>
              : <button type="button" disabled={busy} aria-label={`انقل «${a.title}» إلى المقالات السابقة`} onClick={() => move([a.id], true, 'انتقلت المقالة مع تعليقاتها')}>انقلها إلى السابقة</button>}
            <button type="button" className="danger" disabled={busy} aria-label={`احذف «${a.title}»`} onClick={() => remove(a)}>حذف</button>
          </div>
        </li>
      ))}
    </ol>
  );
  return (
    <>
      <div className="page-head"><div><h1>إدارة المقالات</h1><p className="lead">الإدارة وحدها تكتب المقالات، والقرّاء يعلّقون عليها.</p></div>
        <button type="button" className="btn btn-sun" disabled={!rows} onClick={() => setEditing({ title: '', body: '', pdf: null })}>+ اكتب مقالة جديدة</button></div>
      {!rows && <div className="loading"><div className="dots"><i /><i /><i /></div></div>}
      {rows && <section aria-labelledby="now">
        <div className="section-title" style={{ marginTop: 0 }}><h2 id="now">المقالات الحالية</h2>
          {!!older.length && <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => move(older.map((a) => a.id), true, 'انتقلت المقالات القديمة مع تعليقاتها')}>انقل المقالات القديمة مع تعليقاتها ({ar(older.length)})</button>}</div>
        {!!older.length && <p className="summary" style={{ marginTop: 0 }}>الزر ينقل كل المقالات ما عدا الأحدث: «{current[0].title}».</p>}
        {current.length ? list(current) : <div className="state"><Bird /><h3>لا توجد مقالات حالية</h3><p>اكتب مقالة جديدة، أو أعد واحدة من السابقة.</p></div>}
      </section>}
      {!!old.length && <section aria-labelledby="before"><div className="section-title"><h2 id="before">المقالات السابقة</h2></div>{list(old)}</section>}
    </>
  );
}

function ArticleForm({ start, onClose, onSaved }: { start: Draft; onClose: () => void; onSaved: (text: string) => Promise<void> }) {
  const [d, setD] = useState(start);
  const [pdf, setPdf] = useState<Pdf>({ file: null, url: start.pdf });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const row = { title: d.title.trim(), body: d.body.trim() };
    if (row.title.length < 2 || row.body.length < 20) {
      setError(row.title.length < 2 ? 'اكتب عنوان المقالة.' : 'اكتب نص المقالة.');
      form.current?.querySelector<HTMLElement>(row.title.length < 2 ? 'input' : 'textarea')?.focus(); return;
    }
    setBusy(true); setError('');
    let uploaded: string | null = null;
    try {
      if (pdf.file) uploaded = await uploadPdf('article', pdf.file);
      const db = supabase().from('articles'), full = { ...row, pdf: uploaded ?? pdf.url };
      const { data, error } = await (d.id ? db.update(full).eq('id', d.id) : db.insert(full)).select('id');
      if (error || !data.length) throw error ?? new Error('not saved');
      if (start.pdf !== full.pdf) await dropPdf('article', start.pdf);
    } catch {
      await dropPdf('article', uploaded);
      setError('لم تُحفظ المقالة. تأكد من الإنترنت ومن أنك ما زلت مسجّل الدخول، ثم حاول مجدداً.'); setBusy(false); return;
    }
    await onSaved(d.id ? 'حُفظ التعديل' : 'نُشرت المقالة');
  }
  const leave = () => { if ((d.title === start.title && d.body === start.body && !pdf.file && pdf.url === start.pdf) || confirm('تجاهل ما كتبته؟')) onClose(); };

  return (
    <form className="form-card admin-form" ref={form} noValidate onSubmit={save}>
      <h1>{d.id ? 'تعديل المقالة' : 'مقالة جديدة'}</h1>
      <div className="field"><label htmlFor="article-title">العنوان</label><input className="input" id="article-title" maxLength={200} value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} /></div>
      <div className="field"><label htmlFor="article-body">نص المقالة</label><textarea className="input" id="article-body" rows={14} maxLength={20000} value={d.body} onChange={(e) => setD({ ...d, body: e.target.value })} /><p className="help">كل سطر جديد يظهر كفقرة. تاريخ النشر يُضاف تلقائياً.</p></div>
      <PdfField id="article-pdf" value={pdf} onChange={setPdf} help="يستطيع كل القرّاء فتحه من صفحة المقالة. الحد الأعلى ٥٠ م.ب." />
      <div className="auth-msg" role="alert" hidden={!error}>{error}</div>
      <div className="form-actions"><button type="button" className="btn btn-ghost" disabled={busy} onClick={leave}>إلغاء</button><button className="btn btn-sun" type="submit" disabled={busy}>{busy ? 'جارٍ الحفظ…' : d.id ? 'احفظ' : 'انشر المقالة'}</button></div>
    </form>
  );
}
