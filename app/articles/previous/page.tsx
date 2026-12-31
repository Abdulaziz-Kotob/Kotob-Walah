import type { Metadata } from 'next';
import Link from 'next/link';
import ArticleCards from '@/components/ArticleCards';
import Bird from '@/components/Bird';
import Frame from '@/components/Frame';
import { getArticles } from '@/lib/books';

export const metadata: Metadata = { title: 'المقالات السابقة' };

export default async function Page() {
  const old = (await getArticles()).filter((a) => a.archived);
  return (
    <Frame section="articles">
      <Link className="back" href="/articles">→ المقالات الحالية</Link>
      <div className="page-head"><div><h1>المقالات السابقة</h1><p className="lead">مقالات أقدم، مع كل تعليقات القرّاء عليها.</p></div></div>
      {old.length ? <ArticleCards articles={old} /> : <div className="state"><Bird /><h3>لا توجد مقالات سابقة بعد</h3></div>}
    </Frame>
  );
}
