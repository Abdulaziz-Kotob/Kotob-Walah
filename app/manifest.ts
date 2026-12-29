import type { MetadataRoute } from 'next';

/** An icon added to a phone's home screen always opens the front page, whichever page it was added from. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'كتب وله', short_name: 'كتب وله', lang: 'ar', dir: 'rtl',
    id: '/', start_url: '/', scope: '/',
    display: 'browser', // opens in the browser, so the sign-in and the links in our emails stay together
    background_color: '#d3e6f0', theme_color: '#4f7a70',
    icons: [192, 512].map((n) => ({ src: `/assets/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })),
  };
}
