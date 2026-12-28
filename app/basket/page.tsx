import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Checkout from '@/components/Checkout';
import Frame from '@/components/Frame';
import { getBooks } from '@/lib/books';

export const metadata: Metadata = { title: 'سلتك', robots: { index: false } };

export default async function Page() {
  if (!['on', 'test'].includes(process.env.NEXT_PUBLIC_SHOP ?? '')) notFound();
  return <Frame><Checkout books={await getBooks()} /></Frame>;
}
