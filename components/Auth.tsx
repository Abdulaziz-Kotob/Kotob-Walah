'use client';
// Reader accounts: email + password through Supabase Auth.
import { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { toast } from './Toast';

/** admin is null until we know. */
type Auth = { user: User | null; admin: boolean | null; ready: boolean; recovering: boolean; linkExpired: boolean; setRecovering: (v: boolean) => void };
const Context = createContext<Auth>({ user: null, admin: null, ready: false, recovering: false, linkExpired: false, setRecovering: () => {} });
export const useAuth = () => useContext(Context);

// An email link comes back as #access_token=…&type=recovery, or #error_code=otp_expired.
// Read once, before Supabase tidies the address bar.
let started: Promise<{ user: User | null; type: string | null; expired: boolean }> | undefined;
function start() {
  return (started ??= (async () => {
    const back = new URLSearchParams(location.hash.slice(1));
    const fromEmail = back.has('access_token');
    const { data } = await supabase().auth.getSession().catch(() => ({ data: { session: null } }));
    return { user: data.session?.user ?? null, type: fromEmail ? back.get('type') ?? 'signup' : null, expired: back.has('error_code') };
  })());
}

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState({ user: null as User | null, ready: false, linkExpired: false });
  const [recovering, setRecovering] = useState(false);
  const [adminCheck, setAdminCheck] = useState<{ id: string; yes: boolean } | null>(null);
  const userId = state.user?.id;
  const admin = !userId ? (state.ready ? false : null) : adminCheck?.id === userId ? adminCheck.yes : null;

  // This only decides what to show; the database itself refuses changes from anyone else.
  useEffect(() => {
    if (!userId) return;
    let live = true;
    supabase().from('admins').select('user_id').then(({ data }) => { if (live) setAdminCheck({ id: userId, yes: !!data?.length }); });
    return () => { live = false; };
  }, [userId]);

  useEffect(() => {
    // Links from the first version of the site looked like /#/book/b1
    // A second slash would lead to another website, so only our own pages count.
    // An old sign-in address remembered by a phone stays on the front page (see StartAtFront).
    if (/^#\/(?!login\/?$)[^/\\]/.test(location.hash)) router.replace(location.hash.slice(1));
    let live = true, off = () => {};
    start().then((s) => {
      if (!live) return;
      setState({ user: s.user, ready: true, linkExpired: s.expired });
      if (s.expired) router.replace('/forgot');
      else if (s.type === 'recovery' && s.user) { setRecovering(true); router.replace('/reset'); }
      else if (s.type && s.user) {
        let next: string | null = null;
        try { next = localStorage.getItem('kw.next'); localStorage.removeItem('kw.next'); } catch { /* storage blocked */ }
        router.replace(next && /^\/(?![/\\])/.test(next) ? next : '/shelf'); toast('تأكد بريدك. أهلاً بك'); }
      const { data } = supabase().auth.onAuthStateChange((_e, session) => setState((x) => ({ ...x, user: session?.user ?? null })));
      off = () => data.subscription.unsubscribe();
    });
    return () => { live = false; off(); };
  }, [router]);

  return <Context.Provider value={{ ...state, admin, recovering, setRecovering }}>{children}</Context.Provider>;
}
