'use client';
// The second step for admins: a code from an authenticator app on their phone. The database checks it too (is_admin).
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Bird from './Bird';

type Step = { at: 'wait' | 'open' | 'failed' | 'start' } | { at: 'code'; id: string } | { at: 'scan'; id: string; qr: string; secret: string };

export default function AdminLock({ children }: { children: React.ReactNode }) {
  const [step, setStep] = useState<Step>({ at: 'wait' });
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function look(): Promise<Step> {
    const mfa = supabase().auth.mfa;
    const level = await mfa.getAuthenticatorAssuranceLevel();
    if (level.data?.currentLevel === 'aal2') return { at: 'open' };
    const { data, error } = await mfa.listFactors();
    if (level.error || error) return { at: 'failed' };
    return data.totp[0] ? { at: 'code', id: data.totp[0].id } : { at: 'start' };
  }
  useEffect(() => { let live = true; look().catch((): Step => ({ at: 'failed' })).then((s) => { if (live) setStep(s); }); return () => { live = false; }; }, []);

  async function connect() {
    setBusy(true); setError('');
    const mfa = supabase().auth.mfa;
    // A try that was never finished is in the way of a new one.
    const { data: old } = await mfa.listFactors();
    for (const f of old?.all.filter((f) => f.status === 'unverified') ?? []) await mfa.unenroll({ factorId: f.id });
    const { data, error } = await mfa.enroll({ factorType: 'totp', friendlyName: 'admin', issuer: 'Kotob Walah' });
    if (error) setError('تعذّر الربط. تأكد من الإنترنت ثم حاول مجدداً.'); else setStep({ at: 'scan', id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
    setBusy(false);
  }
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !('id' in step)) return;
    const digits = code.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\D/g, '');
    if (digits.length !== 6) { setError('اكتب الأرقام الستة التي تظهر في التطبيق.'); return; }
    setBusy(true); setError('');
    const { error } = await supabase().auth.mfa.challengeAndVerify({ factorId: step.id, code: digits });
    if (error) { setError(error.status ? 'الرمز غير صحيح أو انتهى وقته. اكتب الرمز الجديد من التطبيق.' : 'تعذّر الاتصال. تأكد من الإنترنت ثم حاول مجدداً.'); setCode(''); } else setStep({ at: 'open' });
    setBusy(false);
  }

  if (step.at === 'open') return children;
  if (step.at === 'wait') return <div className="loading"><Bird className="hop" style={{ width: 70, height: 46 }} /><span>لحظة…</span></div>;
  if (step.at === 'failed') return <div className="state error"><Bird /><h3>تعذّر التأكد من حسابك</h3><p>تأكد من الإنترنت ثم حدّث الصفحة.</p></div>;
  const alert = <div className="auth-msg" role="alert" hidden={!error}>{error}</div>;
  if (step.at === 'start') return (
    <div className="auth"><div className="form-card"><h1>اربط هاتفك أولاً</h1>
      <p className="lead">لحماية بيانات القرّاء، يحتاج المدير إلى رمز من هاتفه مع كلمة السر. نزّل تطبيق Google Authenticator أو Microsoft Authenticator، ثم ابدأ.</p>
      {alert}<button type="button" className="btn btn-sun wide" disabled={busy} onClick={connect}>{busy ? 'لحظة…' : 'ابدأ الربط'}</button></div></div>
  );
  return (
    <div className="auth"><form className="form-card" noValidate onSubmit={send}>
      <h1>{step.at === 'scan' ? 'امسح الرمز بهاتفك' : 'رمز الدخول'}</h1>
      <p className="lead">{step.at === 'scan' ? 'افتح تطبيق المصادقة وامسح هذه الصورة، ثم اكتب الأرقام الستة التي تظهر فيه.' : 'افتح تطبيق المصادقة على هاتفك واكتب الأرقام الستة.'}</p>
      {step.at === 'scan' && <><img src={step.qr} alt="رمز الربط" width={200} height={200} style={{ display: 'block', margin: '0 auto 1rem', background: '#fff' }} />
        <p className="help" style={{ marginBottom: '1rem' }}>لا تستطيع المسح؟ اكتب هذا المفتاح في التطبيق: <bdi dir="ltr" style={{ overflowWrap: 'anywhere' }}>{step.secret}</bdi></p></>}
      {alert}
      <div className="field"><label htmlFor="otp">الرمز</label><input className="input" id="otp" dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={8} value={code} onChange={(e) => setCode(e.target.value)} /></div>
      <button className="btn btn-sun wide" type="submit" disabled={busy}>{busy ? 'لحظة…' : 'تأكيد'}</button>
    </form></div>
  );
}
