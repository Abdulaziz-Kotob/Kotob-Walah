import Link from 'next/link';
import Bird from '@/components/Bird';
import Frame from '@/components/Frame';

export default function NotFound() {
  return <Frame><div className="state" style={{ margin: '2rem auto', maxWidth: 520 }}><Bird /><h1 style={{ fontSize: '1.6rem' }}>ضلّ الطريق</h1><p>لم نجد هذه الصفحة. ربما طار الزرزور بها.</p><Link className="btn btn-sun" href="/shelf">عُد إلى رفّ الكتب</Link></div></Frame>;
}
