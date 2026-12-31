'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ar } from '@/lib/data';
import { supabase } from '@/lib/supabase';

type Post = { id: string; book_id: string | null; article_id: string | null; stars: number | null; body: string; name: string; gender: string; age: string; gov: string; created_at: string; book_title: string | null };

/** What one user has told us, taken from their reviews and comments. */
export default function UserDetails({ id, day }: { id: string; day: (s: string) => string }) {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [titles, setTitles] = useState<Record<string, string>>({});
  const [failed, setFailed] = useState(false);
  const load = useCallback(async () => {
    const { data, error } = await supabase().rpc('user_posts', { target: id });
    setFailed(!!error); if (data) setPosts(data);
    const { data: articles } = await supabase().from('articles').select('id,title');
    if (articles) setTitles(Object.fromEntries(articles.map((a) => [a.id, a.title])));
  }, [id]);
  useEffect(() => { void load(); }, [load]);

  if (failed) return <p>تعذّر تحميل التفاصيل. <button type="button" className="text-btn" onClick={load}>حاول مجدداً</button></p>;
  if (!posts) return <div className="dots"><i /><i /><i /></div>;
  if (!posts.length) return <p>لم يكتب شيئاً بعد، لذلك لا نعرف عنه غير بريده.</p>;
  const now = posts[0], names = [...new Set(posts.map((p) => p.name))];
  return (
    <>
      <dl>
        {[['الاسم', names.join('، ')], ['الجنس', now.gender], ['العمر', now.age], ['المحافظة', now.gov]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
      </dl>
      <h3>ما كتبه ({ar(posts.length)})</h3>
      <ul>
        {posts.map((p) => (
          <li key={p.id}>
            <Link href={p.book_id ? `/book/${p.book_id}` : `/article/${p.article_id}`}>{p.book_id ? p.book_title ?? 'كتاب' : titles[p.article_id ?? ''] ?? 'مقالة'}</Link>
            <span className="meta">{p.stars ? `${ar(p.stars)} من ٥، ` : 'تعليق، '}{day(p.created_at)}</span>
            <p>{p.body}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
