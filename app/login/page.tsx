import type { Metadata } from 'next';
import AuthForm from '@/components/AuthForm';
import StartAtFront from '@/components/StartAtFront';

export const metadata: Metadata = { title: { absolute: 'كتب وله' }, robots: { index: false } }; // search engines should show the front page, not this one

export default function Page() { return <><StartAtFront /><AuthForm mode="login" /></>; }
