import type { Metadata } from 'next';
import Link from 'next/link';
import Frame from '@/components/Frame';
import Writer from '@/components/Writer';

export const metadata: Metadata = { title: 'اكتب قصتك' };

export default function Page() {
  return (
    <Frame section="shelf">
      <Link className="back" href="/shelf">→ رجوع إلى الرف</Link>
      <div className="page-head"><div><h1>اكتب قصتك</h1><p className="lead">اكتبها بكلماتك أنت. وإن توقفت، فاسأل مساعد الكتابة.</p></div></div>
      <section className="form-card make-book" aria-labelledby="make-book">
        <div><h2 id="make-book">عندك فكرة واحدة؟</h2><p>اكتبها، وسيكتب الذكاء الاصطناعي منها قصة كاملة في كتاب مصوّر تقلّب صفحاته.</p></div>
        <Link className="btn btn-sun" href="/write/book">✨ اصنع كتاباً من فكرتي</Link>
      </section>
      <Writer />
    </Frame>
  );
}
