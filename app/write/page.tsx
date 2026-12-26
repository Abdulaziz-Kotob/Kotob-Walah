import type { Metadata } from 'next';
import StoryFrame from '@/components/StoryFrame';
import { WRITE_URL } from '@/lib/story';

export const metadata: Metadata = { title: 'اكتب قصتك' };

export default function Page() { return <StoryFrame title="اكتب قصتك" src={WRITE_URL} back="/shelf" backLabel="رفّ الكتب" />; }
