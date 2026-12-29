import { allow, visitor } from '@/lib/limit';
import { KINDS, MAX_IDEA, MAX_SENTENCE, MAX_STORY, suggest, wholeStory, type Kind } from '@/lib/writer';

export const maxDuration = 120; // free models can be slow when busy

// Counted in the database. The spending limit on the OpenRouter key is the last wall.
const HOUR = 3600, DAY = 24 * HOUR;
const no = (status: number, error: string) => Response.json({ error }, { status });

export async function POST(req: Request) {
  if (!process.env.OPENROUTER_API_KEY || !process.env.SUPABASE_SECRET_KEY) return no(503, 'المساعد غير متاح الآن. تستطيع أن تكمل الكتابة.');
  const body = await req.json().catch(() => null);
  const kind: Kind = body?.kind, story = typeof body?.story === 'string' ? body.story.slice(-MAX_STORY) : '', sentence = typeof body?.sentence === 'string' ? body.sentence.trim() : '';
  if (!KINDS.includes(kind)) return no(400, 'طلب غير مفهوم.');
  if (kind === 'fix' && story.trim().length < 5) return no(400, 'اكتب بضع جمل أولاً.');
  if (kind === 'better' && (sentence.length < 3 || sentence.length > MAX_SENTENCE)) return no(400, 'حدّد جملة واحدة من قصتك أولاً.');
  if (kind === 'story' && (sentence.length > MAX_IDEA || (sentence || story.trim()).length < 5)) return no(400, 'اكتب فكرتك في جملة أولاً.');
  try {
    const who = visitor(req);
    if (!await allow(`write:${who}`, 30, HOUR) || !await allow(`write-day:${who}`, 60, DAY)) return no(429, 'سألت المساعد كثيراً. أكمل الكتابة وعد إليه لاحقاً.');
    if (!await allow('write-all', 300, DAY)) return no(429, 'ساعد المساعد كثيرين اليوم وتعب. أكمل الكتابة وعد إليه غداً.');
  } catch (e) { console.error(e); return no(503, 'المساعد غير متاح الآن. تستطيع أن تكمل الكتابة.'); } // no counting, no asking
  try { if (kind === 'story') return Response.json(await wholeStory(sentence, story)); return Response.json({ suggestions: await suggest(kind, story, sentence) }); }
  catch (e) { console.error('writing helper:', e instanceof Error ? e.message : e); return no(502, 'لم يستطع المساعد الرد الآن. حاول بعد قليل.'); }
}
