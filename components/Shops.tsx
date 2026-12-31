'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { ar, countShops, level, STOCK, type Book, type Shop } from '@/lib/data';
import Bird from './Bird';

const firstLetter = (name: string) => name.trim().charAt(0).replace(/[أإآ]/, 'ا');

/** Bookshops in Kuwait, A to Z. */
export default function Shops({ books, shops }: { books: Book[]; shops: Shop[] }) {
  const [text, setText] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const q = text.trim();
  // A bookshop with none of our books has nothing to show the reader.
  const list = shops.filter((s) => books.some((b) => level(s, b.id))).sort((a, b) => a.name.localeCompare(b.name, 'ar')).filter((s) => !q || `${s.name} ${s.area} ${s.gov}`.includes(q));
  const groups: { l: string; items: Shop[] }[] = [];
  for (const s of list) {
    const l = firstLetter(s.name);
    if (groups.at(-1)?.l !== l) groups.push({ l, items: [] });
    groups.at(-1)!.items.push(s);
  }
  return (
    <>
      <div className="finder" style={{ marginBottom: '1.2rem' }}>
        <div className="field" style={{ margin: 0 }}><label htmlFor="sq">ابحث باسم المكتبة أو المنطقة</label><input className="input" id="sq" ref={input} value={text} onChange={(e) => setText(e.target.value)} placeholder="مثلاً: الورّاق أو السالمية" autoComplete="off" /></div>
        <nav className="letters" aria-label="الحروف">{groups.map(({ l }) => <button key={l} type="button" onClick={() => document.getElementById(`letter-${l}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>{l}</button>)}</nav>
      </div>
      {!list.length ? <div className="state"><Bird /><h3>لا توجد مكتبة بهذا الاسم</h3><p>جرّب اسماً آخر أو امسح البحث.</p><button type="button" className="btn btn-sun" onClick={() => { setText(''); input.current?.focus(); }}>امسح البحث</button></div>
        : <p className="summary" style={{ marginTop: 0 }}>{countShops(list.length)}{q && ` تطابق «${q}»`}</p>}
      {groups.map(({ l, items }) => (
        <section key={l} className="az-group" id={`letter-${l}`}><h2 className="az-letter">{l}</h2><div className="az-list">
          {items.map((s) => {
            const have = books.filter((b) => level(s, b.id) > 0);
            return (
              <details key={s.id} className="az-shop">
                <summary><span className="az-name">{s.name}</span><span className="where">{[s.area, s.gov, s.hours].filter(Boolean).join('، ')}</span><span className="az-more">{ar(have.length)} من كتبنا هنا</span></summary>
                <ul>{have.map((b) => <li key={b.id}><Link href={`/book/${b.id}`}>{b.title}</Link><span className={`badge s${level(s, b.id)}`}>{STOCK[level(s, b.id)]}</span></li>)}</ul>
              </details>
            );
          })}
        </div></section>
      ))}
    </>
  );
}
