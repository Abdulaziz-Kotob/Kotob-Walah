import Link from 'next/link';
import { notFound } from 'next/navigation';
import CommentForm from '@/components/CommentForm';
import Frame from '@/components/Frame';
import { ReviewList } from '@/components/Reviews';
import KW, { ar } from '@/lib/data';

type Props = { params: Promise<{ id: string }> };
const find = (id: string) => KW.articles.find((a) => a.id === id);

export const generateStaticParams = () => KW.articles.map(({ id }) => ({ id }));
export const generateMetadata = async ({ params }: Props) => ({ title: find((await params).id)?.title });

export default async function Page({ params }: Props) {
  const a = find((await params).id);
  if (!a) notFound();
  return (
    <Frame section="articles">
      <Link className="back" href="/articles">→ كل المقالات</Link>
      <div className="split" style={{ marginTop: 0 }}>
        <article className="article">
          <span className="meta" style={{ color: 'var(--ink-2)', fontSize: '.9rem' }}>{a.date} · {ar(a.mins)} دقائق قراءة</span><h1>{a.title}</h1>
          {a.body.map((p) => <p key={p}>{p}</p>)}
          <h2 style={{ margin: '2rem 0 1rem' }}>التعليقات</h2>
          <ReviewList item={{ article_id: a.id }} empty="كن أول من يعلّق على هذه المقالة." />
        </article>
        <CommentForm id={a.id} />
      </div>
    </Frame>
  );
}
