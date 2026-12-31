'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { articleDay, countComments, type Article } from '@/lib/data';
import { dropCover, shrink, uploadCover } from '@/lib/covers';
import { dropPdf, uploadPdf } from '@/lib/pdfs';
import { supabase } from '@/lib/supabase';
import Bird from './Bird';
import PdfField, { type Pdf } from './PdfField';
import { toast } from './Toast';

type Row = Article & { comments: { id: string }[] };
type Draft = Pick<Article, 'title' | 'author' | 'body' | 'cover' | 'pdf'> & { id?: string };

/** Admin: books by others that the publisher has read, each with its cover and a comment. Readers can only comment. */
export default function Stories({ publish }: { publish: () => Promise<boolean> }) {
  const router = useRouter();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase().from('articles').select('*,comments:reviews(id)').eq('kind', 'story').order('created_at', { ascending: false }).order('id');
    setFailed(!!error); if (data) setRows(data);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const changed = async (text: string) => {
    const live = await publish();
    router.refresh(); await load();
    toast(live ? text : text + '. سيظهر للقرّاء خلال ساعة');
  };
  async function remove(s: Row) {
    const n = s.comments.length;
    if (!confirm(`حذف «${s.title}» نهائياً${n ? ` مع ${countComments(n)}` : ''}؟ لا يمكن التراجع.`)) return;
    setBusy(true);
    const { data, error } = await supabase().from('articles').delete().eq('id', s.id).select('id');
    if (error || !data.length) { toast('تعذّر الحذف'); await load(); } else { await dropCover(s.cover); await dropPdf('story', s.pdf); await changed('حُذفت القصة'); }
    setBusy(false);
  }

  if (editing) return <StoryForm start={editing} onClose={() => setEditing(null)} onSaved={async (t) => { await changed(t); setEditing(null); }} />;
  if (failed) return <div className="state error"><Bird /><h3>تعذّر تحميل القصص</h3><p>تأكد من الإنترنت ثم حاول مجدداً.</p><button type="button" className="btn btn-sun" onClick={load}>حاول مجدداً</button></div>;
  return (
    <>
      <div className="page-head"><div><h1>قصص قرأتها</h1><p className="lead">ارفع غلاف الكتاب واكتب تعليقك عنه. القرّاء يعلّقون فقط.</p></div>
        <button type="button" className="btn btn-sun" disabled={!rows} onClick={() => setEditing({ title: '', author: '', body: '', cover: null, pdf: null })}>+ أضف قصة</button></div>
      {!rows && <div className="loading"><div className="dots"><i /><i /><i /></div></div>}
      {rows?.length === 0 && <div className="state"><Bird /><h3>لا توجد قصص بعد</h3><p>أضف أول كتاب قرأته.</p></div>}
      <ol className="admin-list">
        {rows?.map((s) => (
          <li key={s.id}>
            {s.cover && <img src={s.cover} alt="" />}
            <div className="who"><h3>{s.title}</h3><span>{[s.author, articleDay(s), countComments(s.comments.length), s.pdf && 'ملف PDF'].filter(Boolean).join('، ')}</span></div>
            <div className="tools">
              <button type="button" disabled={busy} aria-label={`عدّل «${s.title}»`} onClick={() => setEditing({ id: s.id, title: s.title, author: s.author, body: s.body, cover: s.cover, pdf: s.pdf })}>تعديل</button>
              <button type="button" className="danger" disabled={busy} aria-label={`احذف «${s.title}»`} onClick={() => remove(s)}>حذف</button>
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}

function StoryForm({ start, onClose, onSaved }: { start: Draft; onClose: () => void; onSaved: (text: string) => Promise<void> }) {
  const [d, setD] = useState(start);
  const [pdf, setPdf] = useState<Pdf>({ file: null, url: start.pdf });
  const [file, setFile] = useState<{ blob: Blob; url: string } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);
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
    const row = { title: d.title.trim(), author: d.author.trim(), body: d.body.trim() };
    const missing = !file && !d.cover ? ['story-cover', 'ارفع صورة الغلاف.'] : row.title.length < 2 ? ['story-title', 'اكتب عنوان الكتاب.'] : row.body.length < 2 ? ['story-body', 'اكتب تعليقك عن الكتاب.'] : null;
    if (missing) { setError(missing[1]); form.current?.querySelector<HTMLElement>('#' + missing[0])?.focus(); return; }
    setBusy(true); setError('');
    let uploaded: string | null = null, uploadedPdf: string | null = null;
    try {
      if (file) uploaded = await uploadCover(file.blob);
      if (pdf.file) uploadedPdf = await uploadPdf('story', pdf.file);
      const cover = uploaded ?? d.cover, pdfUrl = uploadedPdf ?? pdf.url, db = supabase().from('articles');
      const { data, error } = await (d.id ? db.update({ ...row, cover, pdf: pdfUrl }).eq('id', d.id) : db.insert({ ...row, cover, pdf: pdfUrl, kind: 'story' })).select('id');
      if (error || !data.length) throw error ?? new Error('not saved');
      if (start.cover !== cover) await dropCover(start.cover);
      if (start.pdf !== pdfUrl) await dropPdf('story', start.pdf);
    } catch {
      await dropCover(uploaded); await dropPdf('story', uploadedPdf);
      setError('لم تُحفظ القصة. تأكد من الإنترنت ومن أنك ما زلت مسجّل الدخول، ثم حاول مجدداً.'); setBusy(false); return;
    }
    await onSaved(d.id ? 'حُفظ التعديل' : 'نُشرت القصة');
  }
  const same = !file && !pdf.file && pdf.url === start.pdf && d.title === start.title && d.author === start.author && d.body === start.body;
  const cover = file?.url ?? d.cover;

  return (
    <form className="form-card admin-form" ref={form} noValidate onSubmit={save}>
      <h1>{d.id ? `تعديل «${start.title}»` : 'قصة قرأتها'}</h1>
      <div className="cols">
        <div>
          <div className="two">
            <div className="field"><label htmlFor="story-title">عنوان الكتاب</label><input className="input" id="story-title" maxLength={200} value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} /></div>
            <div className="field"><label htmlFor="story-author">المؤلف <span className="opt">(اختياري)</span></label><input className="input" id="story-author" maxLength={200} value={d.author} onChange={(e) => setD({ ...d, author: e.target.value })} /></div>
          </div>
          <div className="field"><label htmlFor="story-body">تعليقك عن الكتاب</label><textarea className="input" id="story-body" rows={10} maxLength={20000} value={d.body} onChange={(e) => setD({ ...d, body: e.target.value })} /><p className="help">كل سطر جديد يظهر كفقرة.</p></div>
        </div>
        <div><div className="field"><label htmlFor="story-cover">صورة الغلاف</label>
          {cover && <img className="cover-now" src={cover} alt="الغلاف الحالي" />}
          <input id="story-cover" type="file" accept="image/*" onChange={(e) => pick(e.target.files?.[0])} /></div>
          <PdfField id="story-pdf" value={pdf} onChange={setPdf} help="يستطيع كل القرّاء فتحه. ارفع ملفاً لديك حق نشره. الحد الأعلى ٥٠ م.ب." /></div>
      </div>
      <div className="auth-msg" role="alert" hidden={!error}>{error}</div>
      <div className="form-actions"><button type="button" className="btn btn-ghost" disabled={busy} onClick={() => { if (same || confirm('تجاهل ما كتبته؟')) onClose(); }}>إلغاء</button><button className="btn btn-sun" type="submit" disabled={busy}>{busy ? 'جارٍ الحفظ…' : d.id ? 'احفظ' : 'انشر القصة'}</button></div>
    </form>
  );
}
