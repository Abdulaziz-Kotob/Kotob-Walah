// Fixed texts and lists. The books, bookshops and articles live in the database; see lib/books.ts.
/** A row of the books table. */
export type Book = {
  id: string; title: string; author: string; genre: string; tagline: string; pages: number | null; year: number | null;
  deposit_no: string; isbn: string;
  price?: number | null; // fils; 0 = free, empty = not for sale. The column comes with the shop (see lib/shop.ts)
  sold_out?: boolean; // for sale, but no copies left: the buy button says so and orders are refused
  review: string; // one paragraph per line
  cover: string | null; mark: string | null; color: string; style: 'plain' | 'stripes' | 'lines' | 'blue' | 'taped'; dark: boolean;
  h: number; w: number; position: number; published: boolean;
};
/** A row of the articles table. kind "story" = a book by someone else that the publisher read: it has a cover, and body is the comment on it. */
export type Article = { id: string; kind: 'article' | 'story'; title: string; author: string; body: string /* one paragraph per line */; cover: string | null; pdf: string | null; created_at: string; archived: boolean };
/** A row of the shops table, with the books it has (rows of shop_books). */
export type Shop = { id: string; name: string; area: string; gov: string; hours: string; stock: { book_id: string; level: number }[] };

const KW: {
  mission: string[]; governorates: string[]; nationalities: string[];
  ages: string[];
} = {
  mission: [
    'لا أتذكر كم كنت أبلغ من العمر في ذلك الحين ...',
    'و لا حتى أتذكر من أين اقتنيت ذلك الكتاب ...',
    'عازف ناي هاملن ... كان ذلك منذ زمن بعيد ...',
    'لا أحفظ الكلمات ... و لم أعد أتذكر الرسومات ...',
    'و لكني إلى الآن مأسور ...',
    'لم يُذكر له وصف ... و لم يُرسم له شكل ...',
    'ذلك المكان ... حيث ذهب الأطفال ...',
    'كانوا يتبعون عازف ناي هاملن ...',
    'تبعتهم ... توغلت معهم بعيداً ... و إلى الآن لم أعد من هناك ...',
    'أين أنا؟ ... لعلّي أدلُّك إلى هناك ...',
    '{FOLLOW} ... أنا ناشر كتاب الأحمدي ... هذه هي مهمتي'
  ],

  governorates: ['العاصمة', 'حولي', 'الفروانية', 'الأحمدي', 'الجهراء', 'مبارك الكبير'],

  nationalities: ['كويتي/ة', 'سعودي/ة', 'بحريني/ة', 'قطري/ة', 'إماراتي/ة', 'عُماني/ة', 'مصري/ة', 'أردني/ة',
    'لبناني/ة', 'سوري/ة', 'فلسطيني/ة', 'عراقي/ة', 'يمني/ة', 'سوداني/ة', 'مغربي/ة', 'تونسي/ة', 'جزائري/ة', 'هندي/ة', 'باكستاني/ة', 'فلبيني/ة', 'أخرى'],

  ages: ['أقل من ١٨', '١٨–٢٤', '٢٥–٣٤', '٣٥–٤٤', '٤٥–٥٤', '٥٥ فأكثر']
};

export default KW;

export const STOCK = ['غير متوفر حالياً', 'نسخ قليلة', 'متوفر'];

/** A book in a shop: 2 = available, 1 = few copies, 0 = not available. */
export const level = (shop: Shop, bookId: string) => shop.stock.find((x) => x.book_id === bookId)?.level ?? 0;

/** "مكتبة واحدة", "مكتبتين", "٣ مكتبات", "١١ مكتبة" */
export const countShops = (n: number) => n === 1 ? 'مكتبة واحدة' : n === 2 ? 'مكتبتين' : `${ar(n)} ${n <= 10 ? 'مكتبات' : 'مكتبة'}`;

const day = new Intl.DateTimeFormat('ar-KW-u-nu-arab', { dateStyle: 'long', timeZone: 'Asia/Kuwait' });
export const articleDay = (a: Article) => day.format(new Date(a.created_at));
/** Reading time, at 150 words a minute. */
export function minutes(a: Article) {
  const n = Math.max(1, Math.round(a.body.split(/\s+/).length / 150));
  return n === 1 ? 'دقيقة قراءة' : n === 2 ? 'دقيقتا قراءة' : `${ar(n)} ${n <= 10 ? 'دقائق' : 'دقيقة'} قراءة`;
}

export const countComments = (n: number) => !n ? 'بلا تعليقات' : n === 1 ? 'تعليق واحد' : n === 2 ? 'تعليقان' : `${ar(n)} ${n <= 10 ? 'تعليقات' : 'تعليقاً'}`;

/** Arabic-Indic digits */
export const ar = (n: number | string) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
