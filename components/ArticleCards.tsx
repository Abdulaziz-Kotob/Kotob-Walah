import Link from 'next/link';
import KW, { ar } from '@/lib/data';

export default function ArticleCards() {
  return (
    <div className="cards">
      {KW.articles.map((a) => (
        <Link key={a.id} className="card" href={`/article/${a.id}`}>
          <span className="meta">{a.date} · {ar(a.mins)} دقائق قراءة</span><h3>{a.title}</h3>
          <span>{a.body[0].slice(0, 90)}…</span><span className="more">اقرأ المقالة ←</span>
        </Link>
      ))}
    </div>
  );
}
