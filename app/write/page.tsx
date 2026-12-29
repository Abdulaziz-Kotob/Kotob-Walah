import type { Metadata } from 'next';
import Link from 'next/link';
import Frame from '@/components/Frame';
import Writer from '@/components/Writer';

export const metadata: Metadata = { title: 'اكتب قصتك' };

export default function Page() {
  return (
    <Frame section="shelf">
      <Link className="back" href="/shelf">→ رجوع إلى الرف</Link>
      <div className="page-head"><div><h1>اكتب قصتك</h1><p className="lead">اكتبها بكلماتك أنت، أو أعطِ مساعد الكتابة فكرة واحدة ليكتب منها قصة كاملة.</p></div></div>
      <Writer />
    </Frame>
  );
}
