'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import KW, { type Book } from '@/lib/data';
import Bird from './Bird';
import Eucalyptus from './Eucalyptus';

const size = (b: Book) => ({ '--h': b.h + 'px', '--w': b.w + 'px' });

function Spine({ b }: { b: Book }) {
  const looks = (['dark', 'stripes', 'lines', 'blue', 'taped'] as const).filter((k) => b[k]);
  return (
    <Link className={['book', ...looks].join(' ')} href={`/book/${b.id}`} style={{ '--c': b.color, ...size(b) } as React.CSSProperties}>
      <span className="t">{b.title}</span><img className="mark" src={b.mark ?? '/assets/logo.png'} alt="" aria-hidden="true" />
      <span className="tip" role="tooltip"><b>{b.title}</b>{[b.author, b.genre].filter(Boolean).join(' · ')}</span>
    </Link>
  );
}

export function ShelfRows({ skeleton }: { skeleton?: boolean }) {
  return (
    <div className={'shelf-wrap' + (skeleton ? ' skeleton' : '')} aria-busy={skeleton || undefined}>
      <p className="shelf-note">
        {skeleton ? <><span className="dots"><i /><i /><i /></span> نرتّب الكتب على الرف…</>
          : <><Bird className="bird" style={{ width: 30, height: 20 }} /> كل كتاب على الرف بابٌ: اضغطه لتقرأ رأيي فيه.</>}
      </p>
      <div className="shelf-row">
        <Eucalyptus />
        {KW.books.map((b) => skeleton ? <span key={b.id} className="book" style={size(b) as React.CSSProperties} /> : <Spine key={b.id} b={b} />)}
        <span className="perch" aria-hidden="true"><Bird /><span className="prop" /></span>
      </div>
      <div className="plank" aria-hidden="true" />
    </div>
  );
}

export default function Shelf() {
  const forced = useSearchParams().get('state') === 'loading'; // stay in the loading state, for showing the design
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let first = true;
    try { first = !sessionStorage.getItem('kw.shelf'); } catch { /* storage blocked */ }
    const t = setTimeout(() => { setReady(true); try { sessionStorage.setItem('kw.shelf', '1'); } catch { /* storage blocked */ } }, first ? 900 : 250);
    return () => clearTimeout(t);
  }, []);
  return <ShelfRows skeleton={forced || !ready} />;
}
