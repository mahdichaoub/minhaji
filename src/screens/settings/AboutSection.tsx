// «حول التطبيق» in «الإعدادات»: short answers with a way to the page that fixes the thing, and which build is open (D-VER-1).
import { versionLine } from '../../build-info';
import { TAFSIR_IDS, TAFSIR_INFO } from '../../content';
import { Button } from '../../ui';
import { Fold, Section } from './parts';

const FAQ: readonly { q: string; a: string; go?: readonly [string, string] }[] = [
  { q: 'لا يصلني الأذان أو التنبيه', a: 'تأكّد أن إذن التنبيهات مفعّل وأن البطارية بلا قيود، ثم جرّب الأذان من الصفحة نفسها. وافتح التطبيق مرة في الأسبوع على الأقل لتبقى التنبيهات مضبوطة.', go: ['settings:phone', 'افحص هاتفك'] },
  { q: 'أوقات الصلاة تختلف عن مسجدي', a: 'تأكّد من المدينة أولاً، ثم اضبط كل صلاة بالدقائق.', go: ['settings:place', 'اضبط المكان والأوقات'] },
  { q: 'التاريخ الهجري يختلف بيوم', a: 'التاريخ محسوب، ورؤية الهلال قد تختلف. قدّمه أو أخّره بيوم.', go: ['settings:place', 'اضبط التاريخ الهجري'] },
  { q: 'كيف أضيف ذكراً خاصاً بي؟', a: 'من «برنامجي»: اختر الذكر وعدده ووقته، فيظهر في مهامك في وقته.', go: ['programme', 'افتح برنامجي'] },
  { q: 'متى يبدأ يوم جديد؟', a: 'مع أذان الفجر، لا عند منتصف الليل. ما تنجزه قبل الفجر يُحسب لليوم السابق.' },
  { q: 'كيف أنقل بياناتي إلى هاتف آخر؟', a: 'احفظ نسخة في ملف، ثم استرجعها من التطبيق على الهاتف الجديد.', go: ['settings:backup', 'افتح النسخة الاحتياطية'] },
];

export function AboutSection({ onOpen }: { onOpen: (page: string) => void }) {
  return (
    <>
      <Fold title="أسئلة شائعة" small={`${FAQ.length} أجوبة قصيرة`} id="st-faq">
        {FAQ.map((x) => (
          <Fold key={x.q} title={x.q} inner>
            <p>{x.a}</p>
            {x.go && <Button onClick={() => onOpen(x.go![0])}>{x.go[1]}</Button>}
          </Fold>
        ))}
      </Fold>
      <Section id="st-about">
        <p><b>منهاجي الإيماني</b></p>
        <p className="note" data-testid="st-version">{versionLine()}</p>
        <p className="note">إعداداتك وتقدّمك محفوظة على هذا الهاتف.</p>
        <p className="note">التفسير عن QuranEnc.com: {TAFSIR_IDS.map((id) => `${TAFSIR_INFO[id].name} (${TAFSIR_INFO[id].publisher})`).join('، ')}.</p>
        <p className="note" data-testid="st-weather-credit">الطقس في صورة الرئيسية من المعهد النرويجي للأرصاد الجوية <bdi>MET Norway (CC BY 4.0)</bdi>، مبسّط إلى صحو وغيوم ومطر. تُرسل إليه المنطقة فقط (تقريب نحو 10 كم).</p>
      </Section>
    </>
  );
}
