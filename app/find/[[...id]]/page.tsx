import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Finder from '@/components/Finder';
import KW, { findBook } from '@/lib/data';

export const metadata: Metadata = { title: 'تتبّع الكتاب' };

export default async function Page({ params, searchParams }: {
  params: Promise<{ id?: string[] }>; searchParams: Promise<{ gov?: string; state?: string }>;
}) {
  const { id = [] } = await params, { gov, state } = await searchParams;
  if (id.length > 1) notFound();
  const n = Number(gov), picked = gov && Number.isInteger(n) && n >= -1 && n < KW.governorates.length ? n : undefined;
  const bookId = findBook(id[0])?.id ?? '';
  return <Finder key={`${bookId}|${gov}|${state}`} bookId={bookId} gov={picked} error={state === 'error'} />;
}
