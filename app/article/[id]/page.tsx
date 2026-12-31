import Link from 'next/link';
import { notFound } from 'next/navigation';
import CommentForm from '@/components/CommentForm';
import Frame from '@/components/Frame';
import { ReviewList } from '@/components/Reviews';
import { getPosts } from '@/lib/books';
import { articleDay, minutes } from '@/lib/data';

type Props = { params: Promise<{ id: string }> };
const find = async ({ params }: Props) => { const { id } = await params; return (await getPosts()).find((a) => a.id === id); };

export const generateStaticParams = async () => (await getPosts()).map(({ id }) => ({ id }));
export const generateMetadata = async (props: Props) => ({ title: (await find(props))?.title });

export default async function Page(props: Props) {
  const a = await find(props);
  if (!a) notFound();
  const story = a.kind === 'story'; // a book the publisher read: its cover, and the comment on it
  const [back, label] = story ? ['/stories', 'قصص قرأتها'] : a.archived ? ['/articles/previous', 'المقالات السابقة'] : ['/articles', 'كل المقالات'];
  return (
    <Frame section={story ? 'stories' : 'articles'}>
      <Link className="back" href={back}>→ {label}</Link>
      <div className="split" style={{ marginTop: 0 }}>
        <article className="article">
          {story && a.cover && <img className="cover-img story-cover" src={a.cover} alt={`غلاف ${a.title}`} />}
          <span className="meta" style={{ color: 'var(--ink-2)', fontSize: '.9rem' }}>{story ? a.author || articleDay(a) : `${articleDay(a)}، ${minutes(a)}`}</span><h1>{a.title}</h1>
          {a.body.split('\n').filter((p) => p.trim()).map((p, i) => <p key={i}>{p}</p>)}
          {a.pdf && <a className="btn btn-leaf" href={a.pdf} target="_blank" rel="noopener noreferrer">📄 افتح ملف PDF<span className="sr"> (يفتح في نافذة جديدة)</span></a>}
          <h2 style={{ margin: '2rem 0 1rem' }}>التعليقات</h2>
          <ReviewList item={{ article_id: a.id }} empty={`كن أول من يعلّق على ${story ? 'هذا الكتاب' : 'هذه المقالة'}.`} />
        </article>
        <CommentForm id={a.id} story={story} />
      </div>
    </Frame>
  );
}
