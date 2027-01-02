import Link from 'next/link';
import type { Article, Book } from '@/lib/data';

/** The cabinet is one picture with an empty first shelf, where the books from the database stand; these are the places on it that open something: left, top, width, height in % of the picture. */
type Spot = { href: string; label: string; at: [number, number, number, number]; note?: string };
/** The bookshelf on computers and tablets. Phones keep the drawn shelf (see .only-cabinet and .only-drawn in globals.css). */
export default function Cabinet({ books, latest }: { books: Book[]; latest?: Article }) {
  const spots: Spot[] = [
    { href: '/shops', label: 'مكتبات', note: 'ابحث عن مكتبة قريبة منك', at: [20.6, 10.8, 25.3, 25.3] },
    { href: '/', label: 'كتب وله', note: 'العودة إلى الرسالة', at: [54.3, 6, 18.7, 21.5] },
    { href: '/stories', label: 'قصص قرأتها', at: [15.9, 53.6, 57.4, 15.8] },
    { href: latest ? `/article/${latest.id}` : '/articles', label: 'مقالة الشهر', note: latest?.title, at: [54.4, 69.9, 23.9, 10.6] },
    { href: '/articles/previous', label: 'مقالات سابقة', at: [21.6, 69.9, 23.8, 10.6] },
  ];
  return (
    <nav className="cabinet" aria-label="خزانة الكتب">
      <picture>
        {/* phones never show the cabinet, so they get an empty picture instead of downloading it */}
        <source media="(min-width: 761px) and (min-height: 501px)" srcSet="/assets/cabinet-1200.webp 1200w, /assets/cabinet-2000.webp 2000w" sizes="min(92vw, 1180px)" />
        <img src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" alt="" width={2000} height={2108} />
      </picture>
      {/* every published book stands on the first shelf; the more there are, the narrower each one's place */}
      <div className="cab-row" style={{ '--n': books.length } as React.CSSProperties}>
        {books.map((b) => (
          <Link key={b.id} className="cab-book" href={`/book/${b.id}`} aria-label={b.title}>
            {b.cover ? <img src={b.cover} alt="" loading="lazy" /> : <span className="no-cover" style={{ background: b.color, color: b.dark ? '#2a2000' : '#fff' }}>{b.title}</span>}
            <span className="tip"><b>{b.title}</b>{b.author}</span>
          </Link>
        ))}
      </div>
      {spots.map(({ href, label, note, at: [left, top, width, height] }) => (
        <Link key={href + label} className="spot" href={href} style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` }}>
          <span className="tip"><b>{label}</b>{note}</span>
        </Link>
      ))}
    </nav>
  );
}
