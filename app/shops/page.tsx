import type { Metadata } from 'next';
import Link from 'next/link';
import Frame from '@/components/Frame';
import Shops from '@/components/Shops';
import { getBooks, getShops } from '@/lib/books';

export const metadata: Metadata = { title: 'مكتبات الكويت' };

export default async function Page() {
  const [books, shops] = await Promise.all([getBooks(), getShops()]);
  return (
    <Frame section="shops">
      <Link className="back" href="/shelf">→ رجوع إلى الرف</Link>
      <div className="page-head"><div><h1>مكتبات الكويت</h1><p className="lead">كل المكتبات مرتّبة حسب الحروف الهجائية. اضغط مكتبة لترى كتبنا المتوفرة فيها.</p></div></div>
      <Shops books={books} shops={shops} />
    </Frame>
  );
}
