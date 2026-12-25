// Sample content for the prototype: replace with the real publications, articles and bookshops.
export type Book = {
  id: string; title: string; author: string; genre: string; color: string; h: number; w: number; review: string[];
  cover?: string; mark?: string; tagline?: string; pages?: number; year?: number;
  dark?: boolean; stripes?: boolean; lines?: boolean; blue?: boolean; taped?: boolean;
};
export type Article = { id: string; title: string; date: string; mins: number; body: string[] };
export type Shop = { id: string; name: string; area: string; gov: string; hours: string };
export type Review = { name?: string; text: string; meta?: string; stars?: number; mine?: boolean };

const KW: {
  mission: string[]; books: Book[]; articles: Article[]; governorates: string[]; nationalities: string[];
  ages: string[]; shops: Shop[]; seedReviews: Record<string, Review[]>;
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

  // The four current books. Author, genre, year and publisher's review are to be added.
  books: [
    { id: 'b1', title: 'هل تعرفون من هو خالد', author: '', genre: '', color: '#ffffff', h: 250, w: 72, dark: true, lines: true, cover: '/assets/covers/b1.jpg',
      review: ['بمناسبة اليوم العالمي لصحة الأسنان ... كن طبيب نفسك ... فرِّش أسنانك'] },
    { id: 'b2', title: 'حمارة القايلة', author: '', genre: '', color: '#f08a1c', h: 232, w: 68, dark: true, stripes: true, cover: '/assets/covers/b2.jpg',
      review: ['سيُضاف رأي الناشر في هذا الكتاب قريباً.'] },
    { id: 'b3', title: 'قصتنا', author: '', genre: '', color: '#2f6fb8', h: 214, w: 66, blue: true, cover: '/assets/covers/b3.jpg', mark: '/assets/koc.png', // published by Kuwait Oil Company
      review: ['سيُضاف رأي الناشر في هذا الكتاب قريباً.'] },
    { id: 'b4', title: 'مذكرات عوّاشة الفراشة', author: '', genre: '', color: '#e6d3ae', h: 242, w: 74, dark: true, taped: true, cover: '/assets/covers/b4.jpg',
      review: ['سيُضاف رأي الناشر في هذا الكتاب قريباً.'] }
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

  ages: ['أقل من ١٨', '١٨–٢٤', '٢٥–٣٤', '٣٥–٤٤', '٤٥–٥٤', '٥٥ فأكثر'],

  // Al-Jahra has no bookshop on purpose: it shows the empty state.
  shops: [
    { id: 's1', name: 'مكتبة الورّاق', area: 'السالمية', gov: 'حولي', hours: '٩ ص – ١٠ م' },
    { id: 's2', name: 'دار الحكايا', area: 'الشويخ', gov: 'العاصمة', hours: '١٠ ص – ١٠ م' },
    { id: 's3', name: 'رفّ المدينة', area: 'القبلة', gov: 'العاصمة', hours: '٩ ص – ٩ م' },
    { id: 's4', name: 'مكتبة النوير', area: 'الفحيحيل', gov: 'الأحمدي', hours: '٤ م – ١١ م' },
    { id: 's5', name: 'بيت القرّاء', area: 'الجابرية', gov: 'حولي', hours: '١٠ ص – ١١ م' },
    { id: 's6', name: 'مكتبة الزرزور', area: 'خيطان', gov: 'الفروانية', hours: '٩ ص – ١٠ م' },
    { id: 's7', name: 'كتب الصباح', area: 'صباح السالم', gov: 'مبارك الكبير', hours: '١٠ ص – ١٠ م' },
    { id: 's8', name: 'مكتبة القلم الأزرق', area: 'العارضية', gov: 'الفروانية', hours: '٤ م – ١٠ م' },
    { id: 's9', name: 'ركن الكينا', area: 'المنقف', gov: 'الأحمدي', hours: '١٠ ص – ٩ م' },
    { id: 's10', name: 'أوراق الخليج', area: 'الشرق', gov: 'العاصمة', hours: '٩ ص – ٩ م' },
    { id: 's11', name: 'سنابل للكتب', area: 'الرميثية', gov: 'حولي', hours: '١٠ ص – ١٠ م' },
    { id: 's12', name: 'حكايا الصغار', area: 'الفروانية', gov: 'الفروانية', hours: '٤ م – ١٠ م' },
    { id: 's13', name: 'تاء الحكاية', area: 'العدان', gov: 'مبارك الكبير', hours: '١٠ ص – ١٠ م' },
    { id: 's14', name: 'فنار الكتب', area: 'أبو حليفة', gov: 'الأحمدي', hours: '٩ ص – ١١ م' },
    { id: 's15', name: 'نون والقلم', area: 'كيفان', gov: 'العاصمة', hours: '١٠ ص – ٩ م' }
  ],

  // Seed reviews; books with none show the empty state.
  seedReviews: {
    a1: [
      { name: 'قارئ', text: 'أول كتاب أخذني بعيداً كان عن جزيرة. لم أعد منها بعد.', meta: 'ذكر · ١٨–٢٤ · الفروانية' }
    ]
  }
};

export default KW;

export const STOCK = ['غير متوفر حالياً', 'نسخ قليلة', 'متوفر'];

// Stock level of a book in a shop: 2 = available, 1 = few copies, 0 = not available.
export function stock(shopId: string, bookId: string) {
  const s = parseInt(shopId.slice(1), 10), b = parseInt(bookId.slice(1), 10);
  const v = (s * 7 + b * 3 + s * b) % 5;
  return v >= 3 ? 2 : v === 2 ? 1 : 0;
}

export const findBook = (id?: string) => KW.books.find((b) => b.id === id);

/** Arabic-Indic digits */
export const ar = (n: number | string) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);
