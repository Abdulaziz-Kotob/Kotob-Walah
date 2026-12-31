// Sample articles for the prototype. The books and bookshops live in the database; see lib/books.ts.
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
export type Article = { id: string; title: string; date: string; mins: number; body: string[] };
/** A row of the shops table, with the books it has (rows of shop_books). */
export type Shop = { id: string; name: string; area: string; gov: string; hours: string; stock: { book_id: string; level: number }[] };

const KW: {
  mission: string[]; articles: Article[]; governorates: string[]; nationalities: string[];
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

  articles: [
    { id: 'a1', title: 'لماذا نتبع الحكايات؟', date: '٢٠ نوفمبر ٢٠٢٦', mins: 4,
      body: [
        'كل قارئ يتذكر أول كتاب أخذه بعيداً. قد لا يتذكر العنوان، ولا الرسومات، لكنه يتذكر الشعور: أنه تبع شيئاً ولم يعد تماماً.',
        'في «كتب وله» نبحث عن هذا الشعور في كل مخطوطة تصلنا. نسأل أنفسنا: هل سيتبع القارئ هذه الحكاية حتى آخرها؟',
        'هذه المقالة الأولى في سلسلة نكتب فيها عن الكتب التي نختارها، ولماذا.'
      ] },
    { id: 'a2', title: 'كيف نصنع أغلفة كتبنا', date: '٢ نوفمبر ٢٠٢٦', mins: 3,
      body: [
        'أغلفة كتبنا مطويّة كالأوريغامي: أشكال بسيطة، وألوان من أشجار الكينا وسماء الصباح وزهر النوير.',
        'نبدأ كل غلاف بسؤال واحد: ما الشكل الذي لم يُرسم بعد في هذه الحكاية؟'
      ] },
    { id: 'a3', title: 'القراءة مع الأطفال قبل النوم', date: '١٥ أكتوبر ٢٠٢٦', mins: 5,
      body: [
        'عشر دقائق كل مساء تكفي. اختر كتاباً قصيراً، واقرأه بصوتك العادي، ودَع الطفل يقلب الصفحات.',
        'لا تسأله ماذا فهم؛ اسأله ماذا يتوقّع أن يحدث بعد ذلك.'
      ] }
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

/** Arabic-Indic digits */
export const ar = (n: number | string) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
