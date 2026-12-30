import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Finder from '@/components/Finder';
import { getBooks, getShops } from '@/lib/books';
import KW from '@/lib/data';

export const metadata: Metadata = { title: 'تتبّع الكتاب' };

export default async function Page({ params, searchParams }: {
  params: Promise<{ id?: string[] }>; searchParams: Promise<{ gov?: string; state?: string }>;
}) {
  const { id = [] } = await params, { gov, state } = await searchParams;
  if (id.length > 1) notFound();
  const n = Number(gov), picked = gov && Number.isInteger(n) && n >= -1 && n < KW.governorates.length ? n : undefined;
  const [books, shops] = await Promise.all([getBooks(), getShops()]), bookId = books.find((b) => b.id === id[0])?.id ?? '';
  return <Finder key={`${bookId}|${gov}|${state}`} books={books} shops={shops} bookId={bookId} gov={picked} error={state === 'error'} />;
}
