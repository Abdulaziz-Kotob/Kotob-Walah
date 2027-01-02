import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import ArticleCards from '@/components/ArticleCards';
import Cabinet from '@/components/Cabinet';
import Frame from '@/components/Frame';
import { getArticles, getBooks } from '@/lib/books';
import Shelf, { ShelfRows } from '@/components/Shelf';

export const metadata: Metadata = { title: 'رفّ الكتب' };

export default async function Page() {
  const [books, articles] = await Promise.all([getBooks(), getArticles()]);
  const latest = articles.filter((a) => !a.archived).slice(0, 3);
  return (
    <Frame section="shelf" step="shelf">
      <div className="page-head"><div><h1>رفّ الكتب</h1><p className="lead">إصدارات «كتب وله». اختر كتاباً لتقرأ رأي الناشر فيه، ثم اكتب رأيك وتتبّعه إلى أقرب مكتبة.</p></div>
        <div className="head-actions">
          <a className="btn btn-ghost insta" href="https://www.instagram.com/kotob_walah/" target="_blank" rel="noopener noreferrer" aria-label="Kotob_Walah إنستغرام (يفتح في نافذة جديدة)">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.2" /><circle cx="12" cy="12" r="4.2" /><circle cx="17.2" cy="6.8" r="1.2" fill="currentColor" stroke="none" /></svg>
            <span className="insta-name"><b dir="ltr">Kotob_Walah</b><span>إنستغرام</span></span>
          </a>
          <Link className="btn btn-sun" href="/write">✨ اكتب قصتك</Link>
        </div></div>
      <div className="only-cabinet"><Cabinet books={books} latest={latest[0]} /></div>
      <div className="only-drawn"><Suspense fallback={<ShelfRows books={books} skeleton />}><Shelf books={books} /></Suspense></div>
      <div className="search-strip mid"><p><b>تبحث عن كتاب في مكتبة قريبة منك؟</b><br />تصفّح مكتبات الكويت مرتّبة حسب الحروف الهجائية.</p><Link className="btn btn-leaf" href="/shops">ابحث عن مكتبة ←</Link></div>
      {!!latest.length && <section className="green-section" aria-labelledby="articles">
      <div className="section-title"><h2 id="articles">من المقالات</h2><Link href="/articles">كل المقالات ←</Link></div>
      <ArticleCards articles={latest} />
      </section>}
    </Frame>
  );
}
