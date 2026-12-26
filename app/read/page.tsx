import type { Metadata } from 'next';
import StoryFrame from '@/components/StoryFrame';
import { READABLE_BOOK, READ_URL } from '@/lib/story';

export const metadata: Metadata = { title: 'اقرأ «هكذا أصبحت»' };

export default function Page() { return <StoryFrame title="هكذا أصبحت" src={READ_URL} back={`/book/${READABLE_BOOK}`} backLabel="صفحة الكتاب" />; }
