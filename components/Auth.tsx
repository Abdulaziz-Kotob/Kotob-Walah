'use client';
// Reader accounts: email + password through Supabase Auth.
import { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { toast } from './Toast';

// The publishable key is meant to be public in the browser.
const SUPABASE_URL = 'https://fpmdscmhvgtjczpfnmuk.supabase.co';
const SUPABASE_KEY = 'sb_publishable_zUd7QOaVS-i3YK3byhgQgA_CKfd_KYB';

let client: SupabaseClient | undefined;
export function supabase() {
  return (client ??= createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { flowType: 'implicit', detectSessionInUrl: true, persistSession: true } }));
}

type Auth = { user: User | null; ready: boolean; recovering: boolean; linkExpired: boolean; setRecovering: (v: boolean) => void };
const Context = createContext<Auth>({ user: null, ready: false, recovering: false, linkExpired: false, setRecovering: () => {} });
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

  useEffect(() => {
    // Links from the first version of the site looked like /#/book/b1
    if (location.hash.startsWith('#/') && location.hash.length > 2) router.replace(location.hash.slice(1));
    let live = true, off = () => {};
    start().then((s) => {
      if (!live) return;
      setState({ user: s.user, ready: true, linkExpired: s.expired });
      if (s.expired) router.replace('/forgot');
      else if (s.type === 'recovery' && s.user) { setRecovering(true); router.replace('/reset'); }
      else if (s.type && s.user) { router.replace('/shelf'); toast('تأكد بريدك. أهلاً بك'); }
      const { data } = supabase().auth.onAuthStateChange((_e, session) => setState((x) => ({ ...x, user: session?.user ?? null })));
      off = () => data.subscription.unsubscribe();
    });
    return () => { live = false; off(); };
  }, [router]);

  return <Context.Provider value={{ ...state, recovering, setRecovering }}>{children}</Context.Provider>;
}
