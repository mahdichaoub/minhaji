// «الورد اليومي»: `opt.today` (going on to the next act, list or cards) and `opt.tasbih` (vibration, set, goal), and
// the ways to the pages where the acts, the day's plan and the reminders are set.
import { useState } from 'react';
import { adhkarLists } from '../../content';
import { GOALS, RANGES } from '../../core/tasbih';
import type { SaveResult, Store } from '../../storage/store';
import { loadTasbihOptions, saveTasbihOptions, type TasbihOptions } from '../../storage/tasbih';
import { loadTodayOptions, saveTodayOptions, type TodayOptions } from '../../storage/today-options';
import { Choices, LinkRow, Section, SwitchRow } from './parts';

export function WirdPage({ store, saved, onOpen }: { store: Store; saved: (r: SaveResult) => void; onOpen: (page: string) => void }) {
  const [today, setToday] = useState<TodayOptions>(() => loadTodayOptions(store));
  const [tsb, setTsb] = useState<TasbihOptions>(() => loadTasbihOptions(store, adhkarLists.tasbih.length));
  const day = (p: Partial<TodayOptions>) => { const n = { ...today, ...p }; setToday(n); saved(saveTodayOptions(store, n)); };
  const bead = (p: Partial<TasbihOptions>) => { const n = { ...tsb, ...p }; setTsb(n); saved(saveTasbihOptions(store, n)); };
  return (
    <>
      <Section title="صفحة الورد" id="st-wird">
        <SwitchRow name="الانتقال التلقائي" small="عند إتمام عمل ينتقل الورد إلى العمل التالي" on={today.autoAdvance} onChange={() => day({ autoAdvance: !today.autoAdvance })} />
        <Choices name="طريقة العرض" cols={2} items={[['list', 'قائمة'], ['cards', 'بطاقات']] as const} value={today.view} onPick={(view) => day({ view })} />
      </Section>

      <Section title="ماذا في وردك؟" id="st-wird-links">
        <LinkRow icon="programme" name="أعمالي وأذكاري" small="ما يظهر كل يوم، وعدده، وذكرك الخاص" onOpen={() => onOpen('programme')} />
        <LinkRow icon="today" name="وقتي" small="النوم والعمل وتقسيم اليوم" onOpen={() => onOpen('programme:time')} />
        <LinkRow icon="bell" name="تذكيرات الورد" small="في التنبيهات والأذان" onOpen={() => onOpen('settings:reminders')} />
      </Section>

      <Section title="عدّاد التسبيح" id="st-tasbih">
        <SwitchRow name="الاهتزاز عند العدّ" on={tsb.vibrate} onChange={() => bead({ vibrate: !tsb.vibrate })} />
        <Choices name="المدى" small="عدد الحبّات في الدورة" items={RANGES.map((r) => [r, String(r)] as const)} value={tsb.range} onPick={(range) => bead({ range })} />
        <Choices name="هدف اليوم" items={GOALS.map((g) => [g, String(g)] as const)} value={tsb.goal} onPick={(goal) => bead({ goal })} />
      </Section>
    </>
  );
}
