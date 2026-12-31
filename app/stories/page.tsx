import type { Metadata } from 'next';
import Link from 'next/link';
import Bird from '@/components/Bird';
import Frame from '@/components/Frame';
import { getStories } from '@/lib/books';

export const metadata: Metadata = { title: 'قصص قرأتها' };

export default async function Page() {
  const stories = await getStories();
  return (
    <Frame section="stories">
      <div className="page-head"><div><h1>قصص قرأتها</h1><p className="lead">كتب قرأتها وأحببت أن أحدّثكم عنها. اختر كتاباً لتقرأ تعليقي، ثم اكتب تعليقك.</p></div></div>
      {!stories.length ? <div className="state"><Bird /><h3>لا توجد قصص بعد</h3><p>عُد إلينا قريباً.</p></div> : (
        <div className="cards stories">
          {stories.map((s) => (
            <Link key={s.id} className="card" href={`/article/${s.id}`}>
              {s.cover && <img src={s.cover} alt={`غلاف ${s.title}`} loading="lazy" />}
              <h3>{s.title}</h3>{s.author && <span className="meta">{s.author}</span>}
              <span>{s.body.length > 90 ? s.body.slice(0, 90).trim() + '…' : s.body}</span><span className="more">اقرأ التعليق ←</span>
            </Link>
          ))}
        </div>
      )}
    </Frame>
  );
}
