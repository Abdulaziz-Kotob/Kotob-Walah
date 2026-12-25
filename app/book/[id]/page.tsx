import { notFound } from 'next/navigation';
import BookView from '@/components/BookView';
import KW, { findBook } from '@/lib/data';

type Props = { params: Promise<{ id: string }> };

export const generateStaticParams = () => KW.books.map(({ id }) => ({ id }));
export const generateMetadata = async ({ params }: Props) => ({ title: findBook((await params).id)?.title });

export default async function Page({ params }: Props) {
  const book = findBook((await params).id);
  if (!book) notFound();
  return <BookView book={book} />;
}
