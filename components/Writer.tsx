'use client';
import { useEffect, useRef, useState } from 'react';
import { ar } from '@/lib/data';
import type { Kind, Suggestion } from '@/lib/writer';
import Bird from './Bird';
import { toast } from './Toast';

const KEY = 'kw.story', MAX = 20000;
const HELP: Record<Kind, { button: string; title: string; busy: string }> = {
  ideas: { button: 'ماذا يحدث بعد ذلك؟', title: 'أفكار لك', busy: 'المساعد يفكر في أفكار…' },
  fix: { button: 'صحّح الأخطاء', title: 'تصحيحات مقترحة', busy: 'المساعد يقرأ قصتك كلمة كلمة. قد يأخذ هذا دقيقة…' },
  better: { button: 'صيغة أجمل لجملة', title: 'صيغ أخرى لجملتك', busy: 'المساعد يجرّب صيغاً أخرى…' },
  story: { button: 'اكتب القصة كاملة من فكرتي', title: '', busy: 'المساعد يكتب القصة كاملة. قد يأخذ هذا دقيقة…' },
};
type Draft = { title: string; story: string; before: Draft | null };
type Answer = { kind: Kind; list: Suggestion[]; sentence: string };

/** The reader writes and the helper suggests, or writes a whole story from one idea. Nothing changes unless the reader presses. */
export default function Writer() {
  const [title, setTitle] = useState(''), [story, setStory] = useState('');
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState<Kind | null>(null);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [error, setError] = useState('');
  const [before, setBefore] = useState<Draft | null>(null); // what was in the box before each whole story, so nothing is lost
  const box = useRef<HTMLTextAreaElement>(null);

  // The story is kept in this browser only.
  useEffect(() => {
    try { const s = JSON.parse(localStorage.getItem(KEY) ?? '{}'); setTitle(String(s.title ?? '')); setStory(String(s.story ?? '')); setBefore(s.before ?? null); } catch { /* nothing saved */ }
    setReady(true);
  }, []);
  useEffect(() => { if (ready) try { localStorage.setItem(KEY, JSON.stringify({ title, story, before })); } catch { /* storage blocked */ } }, [ready, title, story, before]);

  /** What the reader marked, or else the last sentence written. */
  function pickSentence() {
    const el = box.current!, marked = story.slice(el.selectionStart, el.selectionEnd).trim();
    return marked || (story.trim().match(/[^.!?؟\n]+[.!?؟]*\s*$/)?.[0].trim() ?? '');
  }
  async function help(kind: Kind, idea = '') {
    if (busy) return;
    const sentence = kind === 'better' ? pickSentence() : idea;
    setBusy(kind); setError(''); setAnswer(null);
    const res = await fetch('/api/write', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind, story, sentence }) }).catch(() => null);
    const reply = await res?.json().catch(() => null);
    if (res?.ok && reply && kind === 'story') {
      setBefore({ title, story, before }); setTitle(reply.title); setStory(reply.story);
      toast('قصتك جاهزة'); box.current?.scrollIntoView({ block: 'center' });
    } else if (res?.ok && reply) setAnswer({ kind, list: reply.suggestions, sentence });
    else setError(reply?.error ?? 'تأكد من الإنترنت ثم حاول مجدداً.');
    setBusy(null);
  }
  /** An idea goes on a new line at the end, for the writer to change or carry on from. */
  function addIdea(s: Suggestion) {
    const next = story.trim() ? `${story.trimEnd()}\n${s.to}` : s.to;
    if (next.length > MAX) { toast('قصتك طويلة ولا تتسع للمزيد'); return; }
    setStory(next);
    setAnswer({ ...answer!, list: answer!.list.filter((x) => x !== s) });
    toast('أُضيفت الفكرة إلى آخر قصتك');
  }
  function use(s: Suggestion) {
    if (answer!.kind === 'ideas') { addIdea(s); return; }
    const from = answer!.kind === 'fix' ? s.from! : answer!.sentence;
    if (!story.includes(from)) { toast('تغيّرت هذه الجملة في قصتك'); return; }
    setStory(story.replace(from, () => s.to));
    setAnswer(answer!.kind === 'fix' ? { ...answer!, list: answer!.list.filter((x) => x !== s) } : null);
    toast('تغيّرت في قصتك');
  }
  function goBack() { setTitle(before!.title); setStory(before!.story); setBefore(before!.before); toast('عاد نصك السابق'); }
  async function copy() {
    try { await navigator.clipboard.writeText([title, story].filter(Boolean).join('\n\n')); toast('نُسخت قصتك'); } catch { toast('تعذّر النسخ. حدّد النص وانسخه'); }
  }
  function clear() { if (confirm('مسح القصة من هذا الجهاز؟ لا يمكن التراجع.')) { setTitle(''); setStory(''); setBefore(null); setAnswer(null); setError(''); } }

  const words = story.trim() ? story.trim().split(/\s+/).length : 0;
  return (
    <div className="writer">
      <div className="form-card">
        <div className="field"><label htmlFor="w-title">عنوان القصة <span className="opt">(اختياري)</span></label><input className="input" id="w-title" maxLength={120} readOnly={busy === 'story'} value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        <div className="field"><label htmlFor="w-story">قصتك <span className="count">{ar(words)} كلمة</span></label>
          <textarea className="input story-text" id="w-story" ref={box} maxLength={MAX} readOnly={busy === 'story'} value={story} onChange={(e) => setStory(e.target.value)} placeholder="كان يا ما كان… أو اكتب فكرة واحدة ليكتب المساعد القصة منها" /></div>
        {before && <div className="wrote"><span>كتب المساعد هذه القصة. غيّر فيها ما تشاء.</span><button type="button" className="btn btn-ghost" disabled={!!busy} onClick={goBack}>أرجع نصي السابق</button></div>}
        <div className="form-actions"><span className="opt">تُحفظ على هذا الجهاز فقط.</span><span className="writer-tools"><button type="button" className="btn btn-ghost" disabled={!story} onClick={copy}>انسخ القصة</button><button type="button" className="btn btn-ghost" disabled={!story && !title} onClick={clear}>امسح</button></span></div>
      </div>
      <aside className="form-card helper" aria-label="مساعد الكتابة">
        <h2>مساعد الكتابة</h2><p>اكتب فكرة واحدة ليكتب المساعد القصة كاملة، أو اكتبها بنفسك وهو يقترح عليك.</p>
        <div className="helper-asks">
          {(['story', 'ideas', 'fix', 'better'] as Kind[]).map((k) => <button key={k} type="button" className={`btn ${k === (story.trim() ? 'story' : 'ideas') ? 'btn-sun' : 'btn-ghost'}`} disabled={!!busy || (k !== 'ideas' && !story.trim())} onClick={() => help(k)}>{k === 'ideas' && !story.trim() ? 'أعطني فكرة للبداية' : HELP[k].button}</button>)}
        </div>
        <p className="opt">لصيغة أجمل: حدّد جملة من قصتك أولاً، وإلا فسيأخذ المساعد آخر جملة.</p>
        <div aria-live="polite">
          {busy && <div className="loading"><Bird className="hop" style={{ width: 70, height: 46 }} /><span>{HELP[busy].busy}</span></div>}
          {error && <div className="auth-msg">{error}</div>}
          {answer && (answer.kind === 'fix' || answer.list.length > 0) && <>
            <h3>{HELP[answer.kind].title}</h3>
            {answer.kind === 'better' && <p className="opt">جملتك: {answer.sentence}</p>}
            {!answer.list.length && <p>لم يجد المساعد أخطاء أخرى. أحسنت!</p>}
            <ul className="suggestions">{answer.list.map((s, i) => (
              <li key={i}>{s.from && <><del>{s.from}</del> ← </>}<ins>{s.to}</ins>{s.why && <span className="opt">{s.why}</span>}
                <span className="use-btns">{answer.kind === 'ideas' && <button type="button" className="btn btn-sun" onClick={() => help('story', s.to)}>اكتب القصة كاملة</button>}
                <button type="button" className="btn btn-ghost" onClick={() => use(s)}>{answer.kind === 'ideas' ? 'أضفها إلى قصتي' : 'استخدمها'}</button></span></li>
            ))}</ul>
          </>}
        </div>
        <p className="privacy">عندما تسأل المساعد، تُرسل قصتك إلى خدمة ذكاء اصطناعي خارج الموقع. لا تكتب فيها اسمك الكامل أو عنوانك أو رقم هاتفك. وقد يخطئ المساعد أحياناً.</p>
      </aside>
    </div>
  );
}
