import type { NextConfig } from 'next';
import { STORY_SITE } from './lib/story';
import { SUPABASE_URL } from './lib/supabase';

const dev = process.env.NODE_ENV === 'development', TURNSTILE = 'https://challenges.cloudflare.com';

/** Where a page may load things from. Anything else is refused, so a flaw elsewhere does less harm. */
const policy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${TURNSTILE}${dev ? " 'unsafe-eval'" : ''}`, // Next.js writes small scripts into its ready-made pages
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${SUPABASE_URL} ${STORY_SITE}`, // book covers live in both
  "font-src 'self'",
  `connect-src 'self' ${SUPABASE_URL}`,
  `frame-src ${STORY_SITE} ${TURNSTILE}`,
  "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
].join('; ');

const nextConfig: NextConfig = {
  turbopack: { root: __dirname },
  headers: async () => [{ source: '/:path*', headers: [
    { key: 'Content-Security-Policy', value: policy },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  ] }],
};

export default nextConfig;
