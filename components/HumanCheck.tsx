'use client';
import { useEffect, useRef } from 'react';

const KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
export const HUMAN_CHECK = !!KEY;

type Turnstile = { render: (box: HTMLElement, o: Record<string, unknown>) => string; remove: (id: string) => void };
const api = () => (window as unknown as { turnstile?: Turnstile }).turnstile;
let loading: Promise<void> | undefined;
const load = () => (loading ??= new Promise((ok, no) => {
  const s = document.createElement('script');
  s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.onload = () => ok(); s.onerror = () => { loading = undefined; no(); };
  document.head.append(s);
}));

/** Cloudflare's "are you human" box. Usually it needs no press at all. Each answer works once: change the key to ask again. */
export default function HumanCheck({ onToken }: { onToken: (token: string) => void }) {
  const box = useRef<HTMLDivElement>(null), tell = useRef(onToken);
  useEffect(() => { tell.current = onToken; });
  useEffect(() => {
    if (!KEY) return;
    let id: string | undefined, live = true;
    load().then(() => { if (live && box.current) id = api()?.render(box.current, { sitekey: KEY, language: 'ar', size: 'flexible', callback: (t: string) => tell.current(t), 'expired-callback': () => tell.current('') }); }).catch(() => {});
    return () => { live = false; if (id) api()?.remove(id); };
  }, []);
  return KEY ? <div className="field" ref={box} /> : null;
}
