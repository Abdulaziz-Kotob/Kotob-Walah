import Link from 'next/link';

/** A full-screen page holding the book or the book maker, with a way back. The book may run and use its own form, but not lead the reader to another site or open windows. */
export default function StoryFrame({ title, src, back, backLabel }: { title: string; src: string; back: string; backLabel: string }) {
  return (
    <div className="story-page view">
      <header className="story-bar"><Link href={back}>→ {backLabel}</Link><h1>{title}</h1><Link className="story-logo" href="/shelf" aria-label="كتب وله: رفّ الكتب"><img src="/assets/logo-2d.svg" alt="" width={36} height={44} /></Link></header>
      <main id="main"><iframe src={src} title={title} sandbox="allow-scripts allow-same-origin allow-forms" /></main>
    </div>
  );
}
