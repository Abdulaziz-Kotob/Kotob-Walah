'use client';
import { useEffect, useRef } from 'react';
import Link from 'next/link';
import KW from '@/lib/data';
import Logo3D from '@/lib/logo3d';
import { useAuth } from './Auth';

// Wide screens: pick how far the two hidden wedges reach in, so the lines get shorter from top to bottom
// and the last line (with the Follow button) is the shortest.
function fitTaper(ol: HTMLElement | null) {
  if (!ol || innerWidth < 761) return;
  const items = [...ol.querySelectorAll('li:not(.taper)')], last = items.pop()!, range = document.createRange();
  function widths() {
    const rows: { top: number; l: number; r: number }[] = [];
    for (const li of items) {
      range.selectNodeContents(li);
      for (const r of range.getClientRects()) {
        if (r.width < 2) continue;
        let row = rows.find((x) => Math.abs(x.top - r.top) < 12);
        if (!row) rows.push(row = { top: r.top, l: r.left, r: r.right });
        row.l = Math.min(row.l, r.left); row.r = Math.max(row.r, r.right);
      }
    }
    return rows.sort((a, b) => a.top - b.top).map((x) => x.r - x.l);
  }
  range.selectNodeContents(last);
  const rects = [...range.getClientRects()];
  const lastW = Math.max(...rects.map((r) => r.right)) - Math.min(...rects.map((r) => r.left));
  for (let t = 26; t >= 0; t--) {
    ol.style.setProperty('--taper', t + '%');
    // the wedges stop where the text stops, so the closing line sits right under it at full width
    for (let k = 0, n = 6; k < 4; k++) { ol.style.setProperty('--taper-h', n * 2.05 + 'em'); const m = widths().length; if (m === n) break; n = m; }
    const w = widths();
    if (w.length && w[w.length - 1] >= lastW && w.every((x, i) => !i || x <= w[i - 1] + 4)) return;
  }
}

export default function Home() {
  const { user } = useAuth();
  const logo = useRef<HTMLDivElement>(null), list = useRef<HTMLOListElement>(null);

  useEffect(() => { Logo3D.mount(logo.current); return () => Logo3D.stop(); }, []);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const fit = () => fitTaper(list.current), resize = () => { clearTimeout(timer); timer = setTimeout(fit, 150); };
    fit(); document.fonts.ready.then(fit);
    addEventListener('resize', resize);
    // warm up the next page's frame while the reader is reading
    const warm = setTimeout(() => { new Image().src = innerWidth > 760 ? '/assets/frame.svg' : '/assets/frame-phone.webp'; }, 1500);
    return () => { removeEventListener('resize', resize); clearTimeout(timer); clearTimeout(warm); };
  }, []);

  return (
    <main id="main" className="home view">
      <div className="scene" aria-hidden="true">
        <img src="/assets/home-base.svg" alt="" />
        {[0, 1, 2].map((i) => <img key={i} className={`fl fl${i}`} src={`/assets/home-flowers-${i}.svg`} alt="" />)}
        <img className="tree" src="/assets/home-tree.svg" alt="" /><img className="leaves" src="/assets/home-leaves.svg" alt="" /><img className="tree birds" src="/assets/home-birds.svg" alt="" />
      </div>
      <section className="hero" aria-labelledby="mission-title">
        <div className="logo3d" ref={logo}><img className="logo-still" src="/assets/logo-ball.webp" alt="" width={520} height={520} /></div>
        <div className="wordmark" role="img" aria-label="كتب وله" />
        <h1 className="sr" id="mission-title">كتب وله — مهمتي</h1>
        <ol className="mission" ref={list}>
          <li className="taper l" aria-hidden="true" /><li className="taper r" aria-hidden="true" />
          {KW.mission.map((line, i) => {
            const [before, after] = line.split('{FOLLOW}');
            return (
              <li key={i} style={{ animationDelay: (0.25 + i * 0.16).toFixed(2) + 's' }}>
                {before}
                {after !== undefined && <><Link className="follow" href={user ? '/shelf' : '/login'} aria-label="اتبعني إلى رفّ الكتب">اتبعني <span className="arrow" aria-hidden="true">←</span></Link>{after}</>}
              </li>
            );
          })}
        </ol>
      </section>
    </main>
  );
}
