import Link from 'next/link';
import { articleDay, minutes, type Article } from '@/lib/data';

export default function ArticleCards({ articles }: { articles: Article[] }) {
  return (
    <div className="cards">
      {articles.map((a) => (
        <Link key={a.id} className="card" href={`/article/${a.id}`}>
          <span className="meta">{articleDay(a)}، {minutes(a)}</span><h3>{a.title}</h3>
          <span>{a.body.length > 90 ? a.body.slice(0, 90).trim() + '…' : a.body}</span><span className="more">اقرأ المقالة ←</span>
        </Link>
      ))}
    </div>
  );
}
