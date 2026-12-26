import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import ArticleCards from '@/components/ArticleCards';
import Frame from '@/components/Frame';
import { getBooks } from '@/lib/books';
import Shelf, { ShelfRows } from '@/components/Shelf';

export const metadata: Metadata = { title: 'رفّ الكتب' };

export default async function Page() {
  const books = await getBooks();
  return (
    <Frame section="shelf" step="shelf">
      <div className="page-head"><div><h1>رفّ الكتب</h1><p className="lead">إصدارات «كتب وله». اختر كتاباً لتقرأ رأي الناشر فيه، ثم اكتب رأيك وتتبّعه إلى أقرب مكتبة.</p></div>
        <Link className="btn btn-sun" href="/write">✨ اكتب قصتك</Link></div>
      <Suspense fallback={<ShelfRows books={books} skeleton />}><Shelf books={books} /></Suspense>
      <div className="search-strip mid"><p><b>تبحث عن كتاب في مكتبة قريبة منك؟</b><br />تصفّح مكتبات الكويت مرتّبة حسب الحروف الهجائية.</p><Link className="btn btn-leaf" href="/shops">ابحث عن مكتبة ←</Link></div>
      <div className="section-title"><h2 id="articles">من المقالات</h2><Link href="/articles">كل المقالات ←</Link></div>
      <ArticleCards />
    </Frame>
  );
}
