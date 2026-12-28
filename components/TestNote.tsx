import { SHOP_TEST } from '@/lib/shop';

/** Shown wherever money is mentioned while the shop runs on MyFatoorah's test system. */
export default function TestNote({ card }: { card?: boolean }) {
  if (!SHOP_TEST) return null;
  return (
    <div className="test-note" role="note"><b>متجر تجريبي لمشروع دراسي</b>
      <p>لا يُدفع أي مال، ولن يُرسل أي كتاب. لا تكتب بياناتك الحقيقية ولا بطاقتك الحقيقية.</p>
      {card && <p>اختر «كي نت» وادفع ببطاقة الاختبار: <bdi dir="ltr">8888 8800 0000 0001</bdi>، تاريخ الانتهاء <bdi dir="ltr">09/30</bdi>، وأي ٤ أرقام للرقم السري.</p>}
    </div>
  );
}
