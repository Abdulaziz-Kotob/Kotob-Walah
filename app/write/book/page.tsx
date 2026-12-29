import type { Metadata } from 'next';
import StoryFrame from '@/components/StoryFrame';
import { WRITE_URL } from '@/lib/story';

export const metadata: Metadata = { title: 'اصنع كتابك من فكرة' };

export default function Page() { return <StoryFrame title="اصنع كتابك" src={WRITE_URL} back="/write" backLabel="اكتب قصتك" />; }
