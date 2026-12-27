import { KINDS, MAX_SENTENCE, MAX_STORY, suggest, type Kind } from '@/lib/writer';

export const maxDuration = 120; // free models can be slow when busy

// Per visitor and per server, so it is a brake, not a wall. The spending limit on the OpenRouter key is the wall.
const LIMIT = 30, HOUR = 3600_000, seen = new Map<string, number[]>();
function tooMany(req: Request) {
  const who = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local', now = Date.now();
  const hits = (seen.get(who) ?? []).filter((t) => now - t < HOUR);
  if (seen.size > 5000) seen.clear();
  if (hits.length < LIMIT) hits.push(now); else return true;
  seen.set(who, hits);
  return false;
}
const no = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(req: Request) {
  if (!process.env.OPENROUTER_API_KEY) return no(503, 'المساعد غير متاح الآن. تستطيع أن تكمل الكتابة.');
  const body = await req.json().catch(() => null);
  const kind: Kind = body?.kind, story = typeof body?.story === 'string' ? body.story.slice(-MAX_STORY) : '', sentence = typeof body?.sentence === 'string' ? body.sentence.trim() : '';
  if (!KINDS.includes(kind)) return no(400, 'طلب غير مفهوم.');
  if (kind === 'fix' && story.trim().length < 5) return no(400, 'اكتب بضع جمل أولاً.');
  if (kind === 'better' && (sentence.length < 3 || sentence.length > MAX_SENTENCE)) return no(400, 'حدّد جملة واحدة من قصتك أولاً.');
  if (tooMany(req)) return no(429, 'سألت المساعد كثيراً هذه الساعة. أكمل الكتابة وعد إليه لاحقاً.');
  try { return Response.json({ suggestions: await suggest(kind, story, sentence) }); }
  catch (e) { console.error('writing helper:', e instanceof Error ? e.message : e); return no(502, 'لم يستطع المساعد الرد الآن. حاول بعد قليل.'); }
}
