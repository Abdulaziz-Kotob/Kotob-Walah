import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import ArticleCards from '@/components/ArticleCards';
import Frame from '@/components/Frame';
import { getBooks } from '@/lib/books';
import Shelf, { ShelfRows } from '@/components/Shelf';

/** The story maker lives on the site of the book «هكذا أصبحت». */
const STORY_MAKER = 'https://the-hollow-boy.vercel.app';

export const metadata: Metadata = { title: 'رفّ الكتب' };

export default async function Page() {
  const books = await getBooks();
  return (
    <Frame section="shelf" step="shelf">
      <div className="page-head"><div><h1>رفّ الكتب</h1><p className="lead">إصدارات «كتب وله». اختر كتاباً لتقرأ رأي الناشر فيه، ثم اكتب رأيك وتتبّعه إلى أقرب مكتبة.</p></div>
        <a className="btn btn-sun" href={STORY_MAKER} target="_blank" rel="noopener">✨ اكتب قصتك</a></div>
      <Suspense fallback={<ShelfRows books={books} skeleton />}><Shelf books={books} /></Suspense>
      <div className="search-strip mid"><p><b>تبحث عن كتاب في مكتبة قريبة منك؟</b><br />تصفّح مكتبات الكويت مرتّبة حسب الحروف الهجائية.</p><Link className="btn btn-leaf" href="/shops">ابحث عن مكتبة ←</Link></div>
      <div className="section-title"><h2 id="articles">من المقالات</h2><Link href="/articles">كل المقالات ←</Link></div>
      <ArticleCards />
    </Frame>
  );
}
