import Link from 'next/link';
import { notFound } from 'next/navigation';
import CommentForm from '@/components/CommentForm';
import Frame from '@/components/Frame';
import { ReviewList } from '@/components/Reviews';
import { getArticles } from '@/lib/books';
import { articleDay, minutes } from '@/lib/data';

type Props = { params: Promise<{ id: string }> };
const find = async ({ params }: Props) => { const { id } = await params; return (await getArticles()).find((a) => a.id === id); };

export const generateStaticParams = async () => (await getArticles()).map(({ id }) => ({ id }));
export const generateMetadata = async (props: Props) => ({ title: (await find(props))?.title });

export default async function Page(props: Props) {
  const a = await find(props);
  if (!a) notFound();
  return (
    <Frame section="articles">
      <Link className="back" href={a.archived ? '/articles/previous' : '/articles'}>→ {a.archived ? 'المقالات السابقة' : 'كل المقالات'}</Link>
      <div className="split" style={{ marginTop: 0 }}>
        <article className="article">
          <span className="meta" style={{ color: 'var(--ink-2)', fontSize: '.9rem' }}>{articleDay(a)}، {minutes(a)}</span><h1>{a.title}</h1>
          {a.body.split('\n').filter((p) => p.trim()).map((p, i) => <p key={i}>{p}</p>)}
          <h2 style={{ margin: '2rem 0 1rem' }}>التعليقات</h2>
          <ReviewList item={{ article_id: a.id }} empty="كن أول من يعلّق على هذه المقالة." />
        </article>
        <CommentForm id={a.id} />
      </div>
    </Frame>
  );
}
