'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import KW, { ar } from '@/lib/data';
import { loadReviews, saveProfile, useProfile, useReviews, type Item, type Profile, type Review } from '@/lib/reader';
import { supabase } from '@/lib/supabase';
import { useAuth } from './Auth';
import Bird from './Bird';
import { toast } from './Toast';

/** Scroll to the form and put the cursor in it. */
export function focusForm() {
  const box = document.getElementById('write'); if (!box) return;
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  setTimeout(() => box.querySelector<HTMLElement>('textarea, input, a')?.focus({ preventScroll: true }), 400);
}

function Stars({ n }: { n: number }) {
  return <span className="stars-static" aria-label={`${ar(n)} من ٥`}>{[1, 2, 3, 4, 5].map((i) => i <= n ? '★' : <span key={i} className="off">★</span>)}</span>;
}

const date = new Intl.DateTimeFormat('ar-KW-u-nu-arab', { dateStyle: 'medium', timeZone: 'Asia/Kuwait' });
const word = (item: Item) => 'book_id' in item ? 'مراجعة' : 'تعليق';

/** Asks on the page itself: a phone can hide or cancel the browser's own pop-up without a word. */
function Remove({ item, r, mine }: { item: Item; r: Review; mine: boolean }) {
  const [at, setAt] = useState<'idle' | 'sure' | 'busy'>('idle');
  async function remove() {
    setAt('busy');
    const { data, error } = await supabase().from('reviews').delete().eq('id', r.id).select('id');
    toast(!error && data.length ? 'حُذف' : 'تعذّر الحذف. تأكد من الإنترنت ومن أنك ما زلت مسجّل الدخول');
    setAt('idle');
    await loadReviews(item);
  }
  if (at === 'idle') return <button type="button" className="review-del" aria-label={`احذف ما كتبه ${r.name}`} onClick={() => setAt('sure')}>حذف</button>;
  return (
    <div className="review-sure" role="group" aria-label="تأكيد الحذف">
      <p>{mine ? 'حذف ما كتبته؟' : `حذف ما كتبه «${r.name}»؟`} لا يمكن التراجع.</p>
      <button type="button" className="btn btn-del" disabled={at === 'busy'} onClick={remove}>{at === 'busy' ? 'جارٍ الحذف…' : 'نعم، احذف'}</button>
      <button type="button" className="btn btn-ghost" autoFocus disabled={at === 'busy'} onClick={() => setAt('idle')}>لا</button>
    </div>
  );
}

export function ReviewList({ item, empty }: { item: Item; empty: string }) {
  const { list, failed } = useReviews(item), { user, admin } = useAuth();
  if (!list) return failed
    ? <div className="state error"><Bird /><h3>تعذّر تحميل ما كتبه القرّاء</h3><button type="button" className="btn btn-sun" onClick={() => loadReviews(item)}>حاول مجدداً</button></div>
    : <div className="loading"><div className="dots"><i /><i /><i /></div></div>;
  return (
    <div className="reviews" id="reviews">
      {!list.length && <div className="state"><Bird /><h3>{'book_id' in item ? 'لا توجد مراجعات بعد' : 'لا توجد تعليقات بعد'}</h3><p>{empty}</p><button type="button" className="btn btn-sun" onClick={focusForm}>اكتب أول {word(item)}</button></div>}
      {list.map((x) => {
        const mine = !!user && x.mine;
        return (
          <article key={x.id} className={'review' + (mine ? ' mine' : '')}>
            <header><span className="who">{x.name}{mine && ' (أنت)'}</span>{!!x.stars && <Stars n={x.stars} />}</header>
            <p>{x.body}</p>
            <div className="review-foot"><span className="meta">{[x.gender, x.age, x.gov, date.format(new Date(x.created_at))].join('، ')}</span>
              {(mine || admin) && <Remove item={item} r={x} mine={mine} />}</div>
          </article>
        );
      })}
    </div>
  );
}

function Chips({ name, list, value, onPick }: { name: string; list: string[]; value: string; onPick: (v: string) => void }) {
  return <div className="chips">{list.map((x) => <label key={x} className="chip"><input type="radio" name={name} value={x} checked={x === value} onChange={() => onPick(x)} /><span>{x}</span></label>)}</div>;
}

const NOBODY: Profile = { gender: '', age: '', nat: '', gov: '', area: '' };
const NEEDED = ['gender', 'age', 'nat', 'gov'] as const;
const MISSING: Record<string, string> = { stars: 'عدد النجوم', text: '١٠ أحرف على الأقل في رأيك', gender: 'الجنس', age: 'العمر', nat: 'الجنسية', gov: 'المحافظة' };

type FormProps = { item: Item; title: string; onDone?: () => void; thanks: (p: Profile) => { text: string; cta: React.ReactNode } };

/** Only signed-in users may write, and each may review a book once. */
export function ReviewForm(props: FormProps) {
  const { user, ready } = useAuth();
  const { item } = props, withStars = 'book_id' in item;
  if (!ready) return <div id="write" />;
  if (user) return <Writer key={user.id} {...props} />;
  const next = '?next=' + encodeURIComponent('book_id' in item ? `/book/${item.book_id}` : `/article/${item.article_id}`);
  return (
    <div id="write"><div className="form-card sign-in-first"><h2>{props.title}</h2>
      <p>{withStars ? 'سجّل الدخول لتقيّم الكتاب وتكتب رأيك فيه.' : 'سجّل الدخول لتكتب تعليقك.'} القراءة متاحة للجميع من دون حساب.</p>
      <div className="actions"><Link className="btn btn-sun" href={'/login' + next}>سجّل الدخول</Link><Link className="btn btn-ghost" href={'/signup' + next}>أنشئ حساباً</Link></div>
    </div></div>
  );
}

/** Two short steps: the opinion, then who the reader is. */
function Writer({ item, title, onDone, thanks }: FormProps) {
  const withStars = 'book_id' in item;
  const mine = useReviews(item).list?.find((r) => r.mine);
  const [error, setError] = useState('');
  const saved = useProfile();
  const box = useRef<HTMLDivElement>(null), done = useRef<HTMLDivElement>(null);
  const [at, setStep] = useState<1 | 2 | 3>(1);
  const step = at === 3 && withStars && !mine ? 1 : at; // back to the form if they delete their review
  const [stars, setStars] = useState(0), [hover, setHover] = useState(0);
  const [text, setText] = useState(''), [name, setName] = useState('');
  const [draft, setDraft] = useState<Profile | null>(null); // set while the reader edits their details
  const [bad, setBad] = useState<string[]>([]);
  const [refused, setRefused] = useState(0); // counts presses that could not go on, so every one of them gets an answer
  const [busy, setBusy] = useState(false);
  const who = draft ?? saved ?? NOBODY, editing = !!draft || !saved;
  const cls = (k: string) => 'field' + (bad.includes(k) ? ' invalid' : '');
  const ok = (k: string) => setBad((b) => b.filter((x) => x !== k));
  const set = (k: keyof Profile, v: string) => { setDraft({ ...who, [k]: v }); ok(k); };

  useEffect(() => {
    const field = refused ? box.current?.querySelector('.invalid') : null;
    field?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    field?.querySelector<HTMLElement>('input, textarea, select')?.focus({ preventScroll: true });
  }, [refused]);
  useEffect(() => { if (step === 3) done.current?.focus(); }, [step]);

  function next(e: React.FormEvent) {
    e.preventDefault();
    const b = [withStars && !stars && 'stars', text.trim().length < 10 && 'text'].filter(Boolean) as string[];
    setBad(b); if (b.length) setRefused((n) => n + 1); else setStep(2);
  }
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const b = NEEDED.filter((k) => !who[k]);
    setBad(b); if (b.length) { setRefused((n) => n + 1); return; }
    const me = { ...who, area: who.area.trim() };
    setBusy(true); setError('');
    saveProfile(me);
    const { error } = await supabase().from('reviews').insert({
      ...item, stars: withStars ? stars : null, body: text.trim(), name: name.trim() || `قارئ${me.gender === 'أنثى' ? 'ة' : ''} من ${me.gov}`,
      gender: me.gender, age: me.age, gov: me.gov,
    });
    if (error) {
      setError(error.code === 'P0429' ? 'كتبت كثيراً خلال وقت قصير. حاول بعد ساعة.' : error.code === '23505' ? 'لديك مراجعة لهذا الكتاب. احذفها أولاً لتكتب غيرها.' : 'لم يُنشر ما كتبته. تأكد من الإنترنت ومن أنك ما زلت مسجّل الدخول، ثم حاول مجدداً.');
      setBusy(false); return;
    }
    await loadReviews(item);
    setDraft(null); setBusy(false); setStep(3); onDone?.();
    toast(withStars ? 'نُشرت مراجعتك' : 'نُشر تعليقك');
  }

  const left = <div className="auth-msg" role="alert" hidden={!bad.length}>بقي: {bad.map((k) => MISSING[k]).join('، ')}.</div>;

  if (step === 3) {
    const t = thanks(who);
    return <div id="write"><div className="form-card success" tabIndex={-1} ref={done}><div className="tick" aria-hidden="true">✓</div><h2>شكراً لك!</h2><p>{t.text}</p><div className="actions" style={{ justifyContent: 'center' }}>{t.cta}</div></div></div>;
  }
  if (withStars && mine && !busy) return (
    <div id="write"><div className="form-card sign-in-first"><h2>شكراً على مراجعتك</h2><p>لكل قارئ مراجعة واحدة لكل كتاب. لتغييرها، احذفها من القائمة ثم اكتب غيرها.</p></div></div>
  );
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
        <label htmlFor="txt">{withStars ? 'ماذا تقول عن الكتاب؟' : 'تعليقك'} <span className="opt">(١٠ أحرف على الأقل)</span> <span className="count">{ar(text.length)} / ٦٠٠</span></label>
        <textarea className="input" id="txt" maxLength={600} placeholder="اكتب بحرية، جملة واحدة تكفي…" value={text} onChange={(e) => { setText(e.target.value); ok('text'); }} />
        <div className="err">اكتب ١٠ أحرف على الأقل.</div>
      </div>
      <div className="field"><label htmlFor="nm">اسمك أو لقبك <span className="opt">(اختياري)</span></label><input className="input" id="nm" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder="مثلاً: قارئة من حولي" autoComplete="nickname" /></div>
      {left}
      <div className="form-actions"><span /><button className="btn btn-sun" type="submit">التالي: عرّفنا بك ←</button></div>
    </form></div>
  );
  return (
    <div id="write" ref={box}><form className="form-card" noValidate onSubmit={send}>
      <h2>عرّفنا بك</h2>
      <div className="steps" aria-hidden="true"><span className="on" /><span className="on" /></div><p className="step-label">الخطوة ٢ من ٢: معلومات قصيرة عنك</p>
      {!editing
        ? <div className="profile-sum"><span>{[who.gender, who.age, who.nat, who.gov + (who.area && '، ' + who.area)].join('، ')}</span><button type="button" className="btn btn-ghost" style={{ padding: '.35rem .8rem' }} onClick={() => setDraft(who)}>تعديل</button></div>
        : <>
          <fieldset className={cls('gender')}><legend>الجنس</legend><Chips name="gender" list={['ذكر', 'أنثى']} value={who.gender} onPick={(v) => set('gender', v)} /><div className="err">اختر إجابة.</div></fieldset>
          <fieldset className={cls('age')}><legend>العمر</legend><Chips name="age" list={KW.ages} value={who.age} onPick={(v) => set('age', v)} /><div className="err">اختر فئتك العمرية.</div></fieldset>
          <div className={cls('nat')}><label htmlFor="nat">الجنسية</label>
            <select className="input" id="nat" value={who.nat} onChange={(e) => set('nat', e.target.value)}><option value="">اختر الجنسية</option>{KW.nationalities.map((n) => <option key={n}>{n}</option>)}</select>
            <div className="err">اختر جنسيتك.</div></div>
          <fieldset className={cls('gov')}><legend>مكان السكن (المحافظة)</legend><Chips name="gov" list={KW.governorates} value={who.gov} onPick={(v) => set('gov', v)} /><div className="err">اختر محافظتك؛ سنستخدمها لنقترح أقرب مكتبة.</div></fieldset>
          <div className="field"><label htmlFor="area">المنطقة <span className="opt">(اختياري)</span></label><input className="input" id="area" value={who.area} onChange={(e) => set('area', e.target.value)} placeholder="مثلاً: السالمية" /></div>
        </>}
      <p className="privacy">يظهر للجميع مع ما كتبته: الاسم الذي اخترته، والجنس، والفئة العمرية، والمحافظة، والتاريخ. بريدك لا يظهر للقرّاء، وتراه إدارة الموقع فقط. الجنسية والمنطقة تبقيان على جهازك.</p>
      {left}
      <div className="auth-msg" role="alert" hidden={!error}>{error}</div>
      <div className="form-actions"><button type="button" className="btn btn-ghost" onClick={() => { setBad([]); setStep(1); }}>→ السابق</button>
        <button className="btn btn-sun" type="submit" disabled={busy}>{busy ? 'جارٍ النشر…' : withStars ? 'انشر مراجعتي' : 'انشر تعليقي'}</button></div>
    </form></div>
  );
}
