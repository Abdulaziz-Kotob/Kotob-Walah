import type { Metadata } from 'next';
import AuthForm from '@/components/AuthForm';

export const metadata: Metadata = { title: 'نسيت كلمة السر؟', robots: { index: false } }; // search engines should show the front page, not this one

export default function Page() { return <AuthForm mode="forgot" />; }
