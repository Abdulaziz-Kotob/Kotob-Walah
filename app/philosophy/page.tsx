import type { Metadata } from 'next';
import Frame from '@/components/Frame';

export const metadata: Metadata = { title: 'فلسفتنا' };

// The publisher's own words. Each line keeps its closing dots.
const TEXT = [
  'القصد الروائي ...',
  'وصفاً يطلق على نوايا المؤلف المختفية بين سطور كتاباته ...',
  'أنصار التحليل النفسي يقولون بأنه يحدد مدى واقعية الكاتب بما يقوله ...',
  'أنصار السياقية يرون بأنه يحدد مدى التزام الكاتب تجاه ما يقوله ...',
  'أنصار الما بعد البنيوية يرون بأنه يحدد مدى هيمنة الكاتب على ما يعنيه ...',
  'أنصار الماركسية يرون بأنه يحدد مدى رضوخ الكاتب لسلطة الطبقة الحاكمة ...',
  'أنصار الحداثية الغربية يصرون على أن القصد الروائي لا علاقة له بإتقان العمل المكتوب وبأن إقحامه يظلم الكاتب طالما لم يفصح عنه وعلى المعنى أن يظل حراً في مخيلة القارئ الذي يجب أن يظل متلقياً خاملاً وما عليه إلا أن يستمتع بجماله ...',
  'أما نحن ...',
  'علينا الاعتبار بأن ليس كل شيئ يصلح للنشر ...',
  'خاصةً للأطفال',
];

export default function Page() {
  return (
    <Frame section="philosophy">
      <div className="page-head"><h1>فلسفتنا</h1></div>
      <div className="note philosophy">{TEXT.map((line) => <p key={line}>{line.replace(' ...', '\u00a0...') /* the dots never start a line */}</p>)}</div>
    </Frame>
  );
}
