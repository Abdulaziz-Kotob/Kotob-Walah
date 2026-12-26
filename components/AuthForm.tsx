'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Frame from './Frame';
import { supabase } from '@/lib/supabase';
import { useAuth } from './Auth';
import { toast } from './Toast';

type Mode = 'login' | 'signup' | 'forgot' | 'reset';
const MIN = 8;
const TEXT: Record<Mode, { title: string; lead: string; pass?: string; button: string; busy: string }> = {
  login: { title: 'تسجيل الدخول', lead: 'أهلاً بعودتك. ادخل لتتبعني إلى رفّ الكتب.', pass: 'كلمة السر', button: 'ادخل', busy: 'جارٍ الدخول…' },
  signup: { title: 'إنشاء حساب', lead: 'يكفي بريدك وكلمة سر.', pass: 'كلمة السر', button: 'أنشئ الحساب', busy: 'جارٍ الإنشاء…' },
  forgot: { title: 'نسيت كلمة السر؟', lead: 'اكتب بريدك لنرسل إليك رابطاً تختار به كلمة سر جديدة.', button: 'أرسل الرابط', busy: 'جارٍ الإرسال…' },
  reset: { title: 'كلمة سر جديدة', lead: 'اختر كلمة سر جديدة لحسابك.', pass: 'كلمة السر الجديدة', button: 'احفظ كلمة السر', busy: 'جارٍ الحفظ…' },
};
const HAVE_ACCOUNT = 'لديك حساب بهذا البريد. سجّل الدخول، أو اختر «نسيت كلمة السر؟».';
const ERRORS: Record<string, string> = {
  invalid_credentials: 'البريد الإلكتروني أو كلمة السر غير صحيحة.',
  email_not_confirmed: 'لم تؤكّد بريدك بعد. افتح رسالة التأكيد التي أرسلناها إليك.',
  user_already_exists: HAVE_ACCOUNT,
  email_exists: HAVE_ACCOUNT,
  weak_password: 'كلمة السر ضعيفة. اختر كلمة أطول أو أصعب تخميناً.',
  same_password: 'اختر كلمة سر مختلفة عن السابقة.',
  email_address_invalid: 'هذا البريد غير مقبول. تأكد من كتابته.',
  email_address_not_authorized: 'لا نستطيع إرسال البريد إلى هذا العنوان حالياً. حاول لاحقاً.',
  over_email_send_rate_limit: 'أُرسلت رسائل كثيرة. انتظر قليلاً ثم حاول مجدداً.',
  over_request_rate_limit: 'محاولات كثيرة. انتظر قليلاً ثم حاول مجدداً.',
  session_not_found: 'انتهت صلاحية الجلسة. اطلب رابطاً جديداً.',
};
// A status means the server answered, so the reader's own connection is fine.
// Supabase drops the code on a 500 but keeps the text: "Error sending confirmation email".
const message = (e: { code?: string; status?: number; message?: string }) => ERRORS[e.code ?? '']
  ?? (!e.status ? 'تعذّر الاتصال. تأكد من الإنترنت ثم حاول مجدداً.'
    : /sending .*mail/i.test(e.message ?? '') ? 'تعذّر إرسال رسالة البريد بسبب عطل مؤقت من جهتنا. حاول مجدداً لاحقاً.'
    : 'حدث عطل مؤقت من جهتنا. حاول مجدداً لاحقاً.');

// Pages that need an account send people here with ?next=/book/b1. Only our own pages count.
const next = () => { const n = new URLSearchParams(location.search).get('next') ?? ''; return /^\/(admin|book\/\w+|article\/\w+)$/.test(n) ? n : null; };
const after = () => next() ?? '/shelf';
/** Moves between the forms without losing where the reader was going. */
function Swap({ to, children }: { to: string; children: string }) {
  const router = useRouter();
  return <Link href={to} onClick={(e) => { const n = next(); if (n) { e.preventDefault(); router.push(`${to}?next=${encodeURIComponent(n)}`); } }}>{children}</Link>;
}

let typed = ''; // carry the email from one form to the next

export default function AuthForm({ mode: page }: { mode: Mode }) {
  const router = useRouter();
  const { user, ready, recovering, linkExpired, setRecovering } = useAuth();
  // Without a session there is no password to change: offer a new link instead.
  const mode: Mode = page === 'reset' && ready && !user ? 'forgot' : page;
  const t = TEXT[mode];
  const fresh = mode === 'signup' || mode === 'reset';
  const notice = page === 'reset' && mode === 'forgot' ? 'افتح رابط الاستعادة من بريدك أولاً، أو اطلب رابطاً جديداً.'
    : page === 'forgot' && linkExpired ? 'انتهت صلاحية الرابط أو استُخدم من قبل. اطلب رابطاً جديداً.' : '';

  const [error, setError] = useState<string | null>(null);
  const [bad, setBad] = useState({ email: false, pass: false });
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [sentTo, setSentTo] = useState('');
  const emailRef = useRef<HTMLInputElement>(null), passRef = useRef<HTMLInputElement>(null), doneRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => { if (user && !recovering && !busy && (page === 'login' || page === 'signup')) router.replace(after()); }, [user, recovering, busy, page, router]);
  useEffect(() => { if (sentTo) doneRef.current?.focus(); }, [sentTo]);
  useEffect(() => { if (emailRef.current && !emailRef.current.value) emailRef.current.value = typed; }, [mode]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    const email = emailRef.current?.value.trim() ?? '', pass = passRef.current?.value ?? '';
    if (emailRef.current) typed = email;
    const wrong = { email: mode !== 'reset' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), pass: !!t.pass && (fresh ? pass.length < MIN : !pass) };
    setBad(wrong); setError('');
    if (wrong.email || wrong.pass) { (wrong.email ? emailRef : passRef).current?.focus(); return; }
    setBusy(true);
    const auth = supabase().auth, home = location.origin + '/';
    const enter = (text: string) => { router.push(after()); toast(text); };
    try {
      if (mode === 'login') {
        const { error } = await auth.signInWithPassword({ email, password: pass }); if (error) throw error;
        enter('أهلاً بك');
      } else if (mode === 'signup') {
        const { data, error } = await auth.signUp({ email, password: pass, options: { emailRedirectTo: home } }); if (error) throw error;
        if (data.session) enter('أُنشئ حسابك'); else {
          // the confirmation link opens a new tab; Auth.tsx picks this up there
          try { localStorage.setItem('kw.next', after()); } catch { /* storage blocked */ }
          setSentTo(email);
        }
      } else if (mode === 'forgot') {
        const { error } = await auth.resetPasswordForEmail(email, { redirectTo: home }); if (error) throw error;
        setSentTo(email);
      } else {
        const { error } = await auth.updateUser({ password: pass }); if (error) throw error;
        setRecovering(false); enter('حُفظت كلمة السر الجديدة');
      }
    } catch (err) { setError(message(err as { code?: string; status?: number; message?: string })); setBusy(false); }
  }

  if (sentTo) return (
    <Frame><div className="auth"><div className="form-card success">
      <div className="tick" aria-hidden="true">✓</div>
      <h1 tabIndex={-1} ref={doneRef}>تفقّد بريدك</h1>
      {mode === 'signup'
        ? <p>أرسلنا رابط التأكيد إلى <bdi>{sentTo}</bdi>. افتحه لتفعيل حسابك. إن كان لديك حساب من قبل فلن تصلك رسالة؛ سجّل الدخول مباشرة.</p>
        : <p>إن كان لدينا حساب بالبريد <bdi>{sentTo}</bdi> فستصلك رسالة فيها رابط لاختيار كلمة سر جديدة.</p>}
      <p className="help">لم تصلك؟ ابحث في مجلد الرسائل غير المرغوبة.</p>
      <Link className="btn btn-ghost" href="/login">عُد إلى تسجيل الدخول</Link>
    </div></div></Frame>
  );

  const alert = error ?? notice;
  return (
    <Frame><div className="auth"><form className="form-card" noValidate onSubmit={submit}>
      <h1>{t.title}</h1><p className="lead">{t.lead}</p>
      <div className="auth-msg" role="alert" hidden={!alert}>{alert}</div>
      {mode !== 'reset' && (
        <div className={'field' + (bad.email ? ' invalid' : '')}>
          <label htmlFor="email">البريد الإلكتروني</label>
          <input className="input" id="email" name="email" type="email" dir="ltr" autoComplete="email" inputMode="email" ref={emailRef}
            aria-invalid={bad.email} aria-describedby="e-email" onChange={() => setBad((b) => ({ ...b, email: false }))} />
          <div className="err" id="e-email">اكتب بريداً إلكترونياً صحيحاً.</div>
        </div>
      )}
      {t.pass && (
        <div className={'field' + (bad.pass ? ' invalid' : '')}>
          <label htmlFor="pass">{t.pass}</label>
          <div className="pass">
            <input className="input" id="pass" name="password" type={show ? 'text' : 'password'} dir="ltr" autoComplete={fresh ? 'new-password' : 'current-password'} ref={passRef}
              aria-invalid={bad.pass} aria-describedby="e-pass" onChange={() => setBad((b) => ({ ...b, pass: false }))} />
            <button type="button" className="show" aria-pressed={show} aria-controls="pass" onClick={() => setShow(!show)}>{show ? 'إخفاء' : 'إظهار'}</button>
          </div>
          {fresh && <p className="help">٨ أحرف على الأقل.</p>}
          <div className="err" id="e-pass">{fresh ? 'اكتب ٨ أحرف على الأقل.' : 'اكتب كلمة السر.'}</div>
        </div>
      )}
      {mode === 'login' && <p className="forgot"><Link href="/forgot">نسيت كلمة السر؟</Link></p>}
      <button className="btn btn-sun wide" type="submit" disabled={busy}>{busy ? t.busy : t.button}</button>
      {mode === 'login' && <p className="alt">ليس لديك حساب؟ <Swap to="/signup">أنشئ حساباً</Swap></p>}
      {mode === 'signup' && <p className="alt">لديك حساب؟ <Swap to="/login">سجّل الدخول</Swap></p>}
      {mode === 'forgot' && <p className="alt"><Link href="/login">عُد إلى تسجيل الدخول</Link></p>}
      {(mode === 'login' || mode === 'signup') && <p className="skip-auth"><Link href="/shelf">تابع من دون حساب ←</Link></p>}
    </form></div></Frame>
  );
}
