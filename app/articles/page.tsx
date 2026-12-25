import type { Metadata } from 'next';
import ArticleCards from '@/components/ArticleCards';
import Frame from '@/components/Frame';

export const metadata: Metadata = { title: 'المقالات' };

export default function Page() {
  return (
    <Frame section="articles">
      <div className="page-head"><div><h1>المقالات</h1><p className="lead">ما نكتبه عن الكتب والقراءة. اقرأ وعلّق.</p></div></div>
      <ArticleCards />
    </Frame>
  );
}
