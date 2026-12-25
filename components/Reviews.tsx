'use client';
import { useEffect, useRef, useState } from 'react';
import KW, { ar } from '@/lib/data';
import { addReview, saveProfile, useProfile, useReviews, type Profile } from '@/lib/reader';
import Bird from './Bird';
import { toast } from './Toast';

/** Scroll to the form and put the cursor in it. */
export function focusForm() {
  const box = document.getElementById('write'); if (!box) return;
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  setTimeout(() => box.querySelector<HTMLElement>('textarea, input')?.focus({ preventScroll: true }), 400);
}

function Stars({ n }: { n: number }) {
  return <span className="stars-static" aria-label={`${ar(n)} من ٥`}>{[1, 2, 3, 4, 5].map((i) => i <= n ? '★' : <span key={i} className="off">★</span>)}</span>;
}

export function ReviewList({ id, empty }: { id: string; empty: string }) {
  const list = useReviews(id);
  return (
    <div className="reviews" id="reviews">
      {!list.length && <div className="state"><Bird /><h3>لا توجد مراجعات بعد</h3><p>{empty}</p><button type="button" className="btn btn-sun" onClick={focusForm}>اكتب أول مراجعة</button></div>}
      {list.map((x, i) => (
        <article key={list.length - i} className={'review' + (x.mine ? ' mine' : '')}>
          <header><span className="who">{x.name || 'قارئ'}{x.mine && ' (أنت)'}</span>{!!x.stars && <Stars n={x.stars} />}</header>
          <p>{x.text}</p><span className="meta">{x.meta}</span>
        </article>
      ))}
    </div>
  );
}

function Chips({ name, list, value, onPick }: { name: string; list: string[]; value: string; onPick: (v: string) => void }) {
  return <div className="chips">{list.map((x) => <label key={x} className="chip"><input type="radio" name={name} value={x} checked={x === value} onChange={() => onPick(x)} /><span>{x}</span></label>)}</div>;
}

const NOBODY: Profile = { gender: '', age: '', nat: '', gov: '', area: '' };
const NEEDED = ['gender', 'age', 'nat', 'gov'] as const;

/** The review / comment form: two short steps. */
export function ReviewForm({ id, stars: withStars, title, onDone, thanks }: {
  id: string; stars?: boolean; title: string; onDone?: () => void; thanks: (p: Profile) => { text: string; cta: React.ReactNode };
}) {
  const saved = useProfile();
  const box = useRef<HTMLDivElement>(null), done = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [stars, setStars] = useState(0), [hover, setHover] = useState(0);
  const [text, setText] = useState(''), [name, setName] = useState('');
  const [draft, setDraft] = useState<Profile | null>(null); // set while the reader edits their details
  const [bad, setBad] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const who = draft ?? saved ?? NOBODY, editing = !!draft || !saved;
  const cls = (k: string) => 'field' + (bad.includes(k) ? ' invalid' : '');
  const ok = (k: string) => setBad((b) => b.filter((x) => x !== k));
  const set = (k: keyof Profile, v: string) => { setDraft({ ...who, [k]: v }); ok(k); };

  useEffect(() => { if (bad.length) box.current?.querySelector('.invalid')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, [bad.length]);
  useEffect(() => { if (step === 3) done.current?.focus(); }, [step]);

  function next(e: React.FormEvent) {
    e.preventDefault();
    const b = [withStars && !stars && 'stars', text.trim().length < 10 && 'text'].filter(Boolean) as string[];
    setBad(b); if (!b.length) setStep(2);
  }
  function send(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const b = NEEDED.filter((k) => !who[k]);
    setBad(b); if (b.length) return;
    const me = { ...who, area: who.area.trim() };
    setBusy(true);
    setTimeout(() => {
      saveProfile(me);
      addReview(id, { mine: true, name: name.trim() || `قارئ${me.gender === 'أنثى' ? 'ة' : ''} من ${me.gov}`, stars, text: text.trim(), meta: [me.gender, me.age, me.gov].join(' · ') + ' · الآن' });
      setDraft(null); setStep(3); onDone?.();
      toast(withStars ? 'نُشرت مراجعتك' : 'نُشر تعليقك');
    }, 700);
  }

  if (step === 3) {
    const t = thanks(who);
    return <div id="write"><div className="form-card success" tabIndex={-1} ref={done}><div className="tick" aria-hidden="true">✓</div><h2>شكراً لك!</h2><p>{t.text}</p><div className="actions" style={{ justifyContent: 'center' }}>{t.cta}</div></div></div>;
  }
  if (step === 1) return (
    <div id="write" ref={box}><form className="form-card" noValidate onSubmit={next}>
      <h2>{title}</h2>
      <div className="steps" aria-hidden="true"><span className="on" /><span /></div><p className="step-label">الخطوة ١ من ٢: رأيك</p>
      {withStars && (
        <fieldset className={cls('stars')}><legend>تقييمك</legend>
          <div className="stars" role="radiogroup" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((i) => [
              <input key={i} type="radio" name="stars" id={`st${i}`} value={i} checked={stars === i} onChange={() => { setStars(i); ok('stars'); }} />,
              <label key={`l${i}`} htmlFor={`st${i}`} title={`${ar(i)} من ٥`} className={i <= (hover || stars) ? 'lit' : ''} onMouseEnter={() => setHover(i)}>★</label>,
            ])}
          </div><div className="err">اختر عدد النجوم.</div>
        </fieldset>
      )}
      <div className={cls('text')}>
        <label htmlFor="txt">{withStars ? 'ماذا تقول عن الكتاب؟' : 'تعليقك'} <span className="count">{ar(text.length)} / ٦٠٠</span></label>
        <textarea className="input" id="txt" maxLength={600} placeholder="اكتب بحرية، جملة واحدة تكفي…" value={text} onChange={(e) => { setText(e.target.value); ok('text'); }} />
        <div className="err">اكتب ١٠ أحرف على الأقل.</div>
      </div>
      <div className="field"><label htmlFor="nm">اسمك أو لقبك <span className="opt">(اختياري)</span></label><input className="input" id="nm" value={name} onChange={(e) => setName(e.target.value)} placeholder="مثلاً: قارئة من حولي" autoComplete="nickname" /></div>
      <div className="form-actions"><span /><button className="btn btn-sun" type="submit">التالي: عرّفنا بك ←</button></div>
    </form></div>
  );
  return (
    <div id="write" ref={box}><form className="form-card" noValidate onSubmit={send}>
      <h2>عرّفنا بك</h2>
      <div className="steps" aria-hidden="true"><span className="on" /><span className="on" /></div><p className="step-label">الخطوة ٢ من ٢: معلومات قصيرة عنك</p>
      {!editing
        ? <div className="profile-sum"><span>{[who.gender, who.age, who.nat, who.gov + (who.area && '، ' + who.area)].join(' · ')}</span><button type="button" className="btn btn-ghost" style={{ padding: '.35rem .8rem' }} onClick={() => setDraft(who)}>تعديل</button></div>
        : <>
          <fieldset className={cls('gender')}><legend>الجنس</legend><Chips name="gender" list={['ذكر', 'أنثى']} value={who.gender} onPick={(v) => set('gender', v)} /><div className="err">اختر إجابة.</div></fieldset>
          <fieldset className={cls('age')}><legend>العمر</legend><Chips name="age" list={KW.ages} value={who.age} onPick={(v) => set('age', v)} /><div className="err">اختر فئتك العمرية.</div></fieldset>
          <div className={cls('nat')}><label htmlFor="nat">الجنسية</label>
            <select className="input" id="nat" value={who.nat} onChange={(e) => set('nat', e.target.value)}><option value="">اختر الجنسية</option>{KW.nationalities.map((n) => <option key={n}>{n}</option>)}</select>
            <div className="err">اختر جنسيتك.</div></div>
          <fieldset className={cls('gov')}><legend>مكان السكن (المحافظة)</legend><Chips name="gov" list={KW.governorates} value={who.gov} onPick={(v) => set('gov', v)} /><div className="err">اختر محافظتك؛ سنستخدمها لنقترح أقرب مكتبة.</div></fieldset>
          <div className="field"><label htmlFor="area">المنطقة <span className="opt">(اختياري)</span></label><input className="input" id="area" value={who.area} onChange={(e) => set('area', e.target.value)} placeholder="مثلاً: السالمية" /></div>
        </>}
      <p className="privacy">نسألك هذا لنعرف قرّاءنا ونقترح عليك أقرب مكتبة. لا نطلب اسمك الحقيقي ولا بريدك، ولا حاجة إلى حساب.</p>
      <div className="form-actions"><button type="button" className="btn btn-ghost" onClick={() => setStep(1)}>→ السابق</button>
        <button className="btn btn-sun" type="submit" disabled={busy}>{busy ? 'جارٍ النشر…' : withStars ? 'انشر مراجعتي' : 'انشر تعليقي'}</button></div>
    </form></div>
  );
}
