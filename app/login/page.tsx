import type { Metadata } from 'next';
import AuthForm from '@/components/AuthForm';
import StartAtFront from '@/components/StartAtFront';

export const metadata: Metadata = { title: 'تسجيل الدخول' };

export default function Page() { return <><StartAtFront /><AuthForm mode="login" /></>; }
