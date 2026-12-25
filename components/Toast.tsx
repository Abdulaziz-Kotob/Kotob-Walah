'use client';
import { useEffect, useState } from 'react';

export function toast(text: string) { dispatchEvent(new CustomEvent('kw-toast', { detail: text })); }

export default function Toaster() {
  const [text, setText] = useState('');
  const [on, setOn] = useState(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const show = (e: Event) => { setText((e as CustomEvent<string>).detail); setOn(true); clearTimeout(timer); timer = setTimeout(() => setOn(false), 2600); };
    addEventListener('kw-toast', show);
    return () => { removeEventListener('kw-toast', show); clearTimeout(timer); };
  }, []);
  return <div className={'toast' + (on ? ' on' : '')} role="status">{text}</div>;
}
