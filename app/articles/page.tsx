import type { Metadata } from 'next';
import Link from 'next/link';
import ArticleCards from '@/components/ArticleCards';
import Bird from '@/components/Bird';
import Frame from '@/components/Frame';
import { getArticles } from '@/lib/books';

export const metadata: Metadata = { title: 'المقالات' };

export default async function Page() {
  const all = await getArticles(), now = all.filter((a) => !a.archived);
  return (
    <Frame section="articles">
      <div className="page-head"><div><h1>المقالات</h1><p className="lead">ما نكتبه عن الكتب والقراءة. اقرأ وعلّق.</p></div>
        {now.length < all.length && <Link className="btn btn-ghost" href="/articles/previous">المقالات السابقة ←</Link>}</div>
      {now.length ? <ArticleCards articles={now} /> : <div className="state"><Bird /><h3>لا توجد مقالات جديدة الآن</h3></div>}
    </Frame>
  );
}
