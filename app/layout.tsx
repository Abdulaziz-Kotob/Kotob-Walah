import type { Metadata } from 'next';
import { Amiri, IBM_Plex_Sans_Arabic, Playpen_Sans_Arabic } from 'next/font/google';
import AuthProvider from '@/components/Auth';
import Toaster from '@/components/Toast';
import './globals.css';

const amiri = Amiri({ subsets: ['arabic', 'latin'], weight: ['400', '700'], variable: '--font-amiri' });
const plex = IBM_Plex_Sans_Arabic({ subsets: ['arabic', 'latin'], weight: ['400', '500', '600'], variable: '--font-plex' });
// headings look written by a schoolboy with a pen
const playpen = Playpen_Sans_Arabic({ subsets: ['arabic', 'latin'], variable: '--font-playpen' });

export const metadata: Metadata = {
  title: { default: 'كتب وله', template: '%s | كتب وله' },
  description: 'دار كتب وله: إصداراتنا، رأي الناشر في كل كتاب، مراجعات القرّاء، والبحث عن الكتاب في مكتبات الكويت.',
  icons: { icon: '/assets/logo.png', apple: '/assets/icon-180.png' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={`${amiri.variable} ${plex.variable} ${playpen.variable}`}>
      <body>
        <a className="skip" href="#main">تخطَّ إلى المحتوى</a>
        <AuthProvider>{children}</AuthProvider>
        <Toaster />
      </body>
    </html>
  );
}
