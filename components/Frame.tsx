'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ar } from '@/lib/data';
import { SHOP_OPEN, useBasket } from '@/lib/shop';
import { supabase } from '@/lib/supabase';
import { useAuth } from './Auth';
import { toast } from './Toast';
import Bird from './Bird';

export type Step = 'shelf' | 'book' | 'find';
type Section = 'shelf' | 'philosophy' | 'articles' | 'stories' | 'shops';

const STEPS = [
  { k: 'mission', label: 'الرسالة' },
  { k: 'shelf', label: 'اختر كتاباً' },
  { k: 'book', label: 'رأي الناشر' },
  { k: 'review', label: 'مراجعتك' },
  { k: 'find', label: 'تتبّع الكتاب' },
];
const NAV: { k: Section; href: string; label: string; cls?: string }[] = [
  { k: 'shelf', href: '/shelf', label: 'رفّ الكتب' },
  { k: 'philosophy', href: '/philosophy', label: 'فلسفتنا' },
  { k: 'articles', href: '/articles', label: 'المقالات' },
  { k: 'stories', href: '/stories', label: 'قصص قرأتها' },
  { k: 'shops', href: '/shops', label: 'ابحث عن مكتبة', cls: 'search-link' },
];

function stepHref(k: string, bookId?: string) {
  if (k === 'mission') return '/';
  if (k === 'shelf') return '/shelf';
  if (!bookId) return null;
  return k === 'find' ? `/find/${bookId}` : `/book/${bookId}${k === 'review' ? '?write=1' : ''}`;
}

/** Where the reader is on the journey. */
function Trail({ now, bookId, noFind }: { now: Step; bookId?: string; noFind?: boolean }) {
  const steps = noFind ? STEPS.filter((s) => s.k !== 'find') : STEPS;
  const idx = steps.findIndex((s) => s.k === now);
  return (
    <ol className="trail" aria-label="مسارك في الموقع">
      {steps.map((s, i) => {
        const href = stepHref(s.k, bookId);
        return (
          <li key={s.k} className={i < idx ? 'done' : i === idx ? 'now' : ''}>
            {i === idx ? <Bird className="bird" /> : <span className="dot">{i < idx ? '✓' : ar(i + 1)}</span>}
            {href && i !== idx ? <Link href={href}>{s.label}</Link> : <span aria-current={i === idx ? 'step' : undefined}>{s.label}</span>}
          </li>
        );
      })}
    </ol>
  );
}

function Account() {
  const { user, admin } = useAuth();
  const router = useRouter();
  if (!user) return <Link href="/login">تسجيل الدخول</Link>;
  async function out() { await supabase().auth.signOut({ scope: 'local' }); router.push('/'); toast('سجّلت الخروج'); }
  return <>{admin && <Link href="/admin">الإدارة</Link>}<button type="button" className="nav-out" title={user.email} onClick={out}>تسجيل الخروج</button></>;
}

function BasketLink() {
  const copies = Object.values(useBasket()).reduce((n, c) => n + c, 0);
  return copies ? <Link href="/basket">السلة ({ar(copies)})</Link> : null;
}

/** The paper sheet, header and footer around every page but the home page. */
export default function Frame({ section, step, bookId, noFind, children }: { section?: Section; step?: Step; bookId?: string; noFind?: boolean; children: React.ReactNode }) {
  return (
    <div className="framed view"><div className="paper">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="كتب وله: العودة إلى الرسالة"><img src="/assets/logo-2d.svg" alt="" width={124} height={150} /></Link>
        <nav className="nav" aria-label="الأقسام">
          {NAV.map((n) => <Link key={n.k} href={n.href} className={n.cls} aria-current={section === n.k ? 'page' : undefined}>{n.label}</Link>)}
          {SHOP_OPEN && <BasketLink />}
          <Account />
        </nav>
      </header>
      {step && <Trail now={step} bookId={bookId} noFind={noFind} />}
      <main id="main" className="page">{children}</main>
      <footer className="foot">
        <span>المقالات هنا أمثلة تجريبية للعرض. تحتاج إلى حساب للتقييم والتعليق فقط.</span>
        <span>حالات التصميم: <Link href="/shelf?state=loading">تحميل</Link>، <Link href="/find/b3?gov=4">لا نتائج</Link>، <Link href="/find/b1?state=error">خطأ</Link></span>
      </footer>
    </div></div>
  );
}
