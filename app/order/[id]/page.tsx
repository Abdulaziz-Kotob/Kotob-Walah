import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Frame from '@/components/Frame';
import OrderResult from '@/components/OrderResult';
import { getOrder, SHOP_READY } from '@/lib/pay';

export const metadata: Metadata = { title: 'طلبك', robots: { index: false }, referrer: 'no-referrer' };
export const dynamic = 'force-dynamic';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const order = SHOP_READY ? await getOrder((await params).id) : null;
  if (!order) notFound();
  // Only what the buyer needs to see: no name, phone or address leaves the server.
  return <Frame><OrderResult id={order.id} number={order.number} total={order.total} status={order.status} titles={order.items.map((i) => ({ id: i.id, title: i.title, qty: i.qty }))} /></Frame>;
}
