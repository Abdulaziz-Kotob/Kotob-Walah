import { notFound } from 'next/navigation';
import BookView from '@/components/BookView';
import { getBooks } from '@/lib/books';

type Props = { params: Promise<{ id: string }> };

const findBook = async ({ params }: Props) => { const { id } = await params; return (await getBooks()).find((b) => b.id === id); };

export const generateStaticParams = async () => (await getBooks()).map(({ id }) => ({ id }));
export const generateMetadata = async (props: Props) => ({ title: (await findBook(props))?.title });

export default async function Page(props: Props) {
  const book = await findBook(props);
  if (!book) notFound();
  return <BookView book={book} />;
}
