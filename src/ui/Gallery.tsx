// معرض التصميم: the design file «Nour» as a page, so Mahdi can see every shared part on his phone
// and the screen pictures can be taken at the 3 phone sizes. Opened at #gallery until Home arrives (S04).
// Religious text shown here comes from the content files only (never typed here).
import { useState } from 'react';
import { adhkarLists, periods } from '../content';
import { Button, IconButton } from './Button';
import { Counter, CountUp } from './Counter';
import { Deck } from './Deck';
import { ICON_NAMES, Icon } from './icons';
import { PALETTES, type Look, type Palette } from './tokens';
import { PageShell, FullView } from './Shell';
import { Sheet } from './Sheet';

const COLOUR_NAMES: Partial<Record<keyof Palette, string>> = {
  bg: 'الخلفية',
  surface: 'البطاقة',
  soft: 'لوحة هادئة',
  ink: 'النص',
  mute: 'نص ثانوي',
  accent: 'الزمردي',
  gold: 'الكهرماني',
  goldInk: 'كهرماني للنص',
  head: 'الرأس الفيروزي',
  headCard: 'بطاقة على الرأس',
  danger: 'فات وقته',
  line: 'الخطوط',
};

const ICON_WORDS: Record<string, string> = {
  home: 'الرئيسية', today: 'اليوم', quran: 'المصحف', nawawi: 'الأربعون', tasbih: 'التسبيح', calendar: 'التقويم',
  library: 'المكتبة', progress: 'تقدّمي', programme: 'برنامجي', more: 'المزيد', close: 'إغلاق', next: 'التالي',
  prev: 'السابق', check: 'تمّ', plus: 'زيادة', minus: 'إنقاص', reset: 'من جديد', bell: 'تنبيه', settings: 'الإعدادات', moon: 'الليل', bookmark: 'علامة',
};

/** The shortest morning dhikr in the content files, to show the text font with real content. */
function sampleDhikr() {
  return [...adhkarLists.morning].filter((d) => d.t).sort((a, b) => (a.t!.length - b.t!.length))[0];
}

export function Gallery({ look, onToggleLook }: { look: Look; onToggleLook: () => void }) {
  const [sheet, setSheet] = useState(false);
  const [view, setView] = useState(false);
  const [count, setCount] = useState(0);
  const [replay, setReplay] = useState(0);
  const [card, setCard] = useState(0);
  const dhikr = sampleDhikr();
  const p = PALETTES[look];

  const cards = [
    <div className="card" key="c" data-testid="card-colours">
      <h2 className="big-title">ألوان منهاجي</h2>
      <p className="mute small">كريمي وزمردي وذهبي. {look === 'night' ? 'المظهر الليلي.' : 'المظهر النهاري.'}</p>
      <ul className="swatches">
        {(Object.keys(COLOUR_NAMES) as (keyof Palette)[]).map((k) => (
          <li key={k}>
            <span className="swatch" style={{ background: `var(--${k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())})` }} />
            <span>{COLOUR_NAMES[k]}</span>
            <bdi dir="ltr" className="mute small">{p[k]}</bdi>
          </li>
        ))}
      </ul>
    </div>,
    <div className="card" key="f" data-testid="card-fonts">
      <h2 className="big-title">الخطوط</h2>
      <p className="mute small">خط ريم الكوفي للعناوين الكبيرة فقط.</p>
      <p className="title">عنوان صغير بخط IBM Plex Sans Arabic</p>
      <p>نص عادي للشرح والأزرار، بحجم 16 على الأقل في الفقرات و13 أدنى حدّ.</p>
      {dhikr && <p className="text">{dhikr.t}</p>}
      {dhikr?.source && <p className="note">({dhikr.source})</p>}
      <p className="quran mute">خط المصحف (أميري قرآن) لصفحات المصحف</p>
      <p><span className="num big-num">12:32</span> <span className="mute small">الأرقام بخط Oswald</span></p>
    </div>,
    <div className="card" key="i" data-testid="card-icons">
      <h2 className="big-title">الأيقونات</h2>
      <ul className="icon-grid">
        {ICON_NAMES.map((n) => (
          <li key={n}>
            <Icon name={n} size={28} />
            <span className="small">{ICON_WORDS[n] ?? n}</span>
          </li>
        ))}
      </ul>
    </div>,
    <div className="card" key="b" data-testid="card-buttons">
      <h2 className="big-title">الأزرار</h2>
      <p className="mute small">كل زر 48 × 48 على الأقل.</p>
      <div className="row-wrap">
        <Button kind="primary" icon="today">ابدأ الورد</Button>
        <Button kind="gold" icon="check">تمّ</Button>
        <Button kind="quiet">تعديل</Button>
      </div>
      <div className="row-wrap">
        <IconButton icon="bell" label="التنبيهات" />
        <IconButton icon="settings" label="الإعدادات" />
        <IconButton icon="plus" label="إضافة" />
      </div>
      <div className="row-wrap">
        <Button kind="quiet" onClick={() => setSheet(true)} data-testid="open-sheet">الفضل (نافذة سفلية)</Button>
        <Button kind="quiet" onClick={() => setView(true)} data-testid="open-view">عرض بملء الشاشة</Button>
      </div>
    </div>,
    <div className="card" key="n" data-testid="card-counter">
      <h2 className="big-title">العدّاد</h2>
      <Counter
        value={count}
        target={33}
        label="عدّاد التجربة"
        onTap={() => setCount((c) => c + 1)}
        onMinus={() => setCount((c) => Math.max(0, c - 1))}
        onReset={() => setCount(0)}
      />
      <p className="note">كل ضغطة تُحسب مهما كانت سريعة.</p>
      <div className="tiles">
        <div><b className="num tile-num"><CountUp to={87} replayKey={`${replay}-${card}`} /></b><small>من 100</small></div>
        <div><b className="num tile-num"><CountUp to={5} replayKey={`${replay}-${card}`} /></b><small>صلوات اليوم</small></div>
        <div><b className="num tile-num"><CountUp to={0} replayKey={`${replay}-${card}`} /></b><small>القضاء</small></div>
      </div>
      <Button kind="quiet" onClick={() => setReplay((r) => r + 1)}>أعد العدّ من الصفر</Button>
    </div>,
    <div className="card" key="l" data-testid="card-list">
      <h2 className="big-title">البطاقات والقوائم</h2>
      <p className="mute small">البطاقات تتحرك جانبيًا، والقوائم تنزل إلى الأسفل. فوق 7 بطاقات يظهر عدّاد «3 / 12» مكان النقاط.</p>
      <ul className="plain-list">
        {periods.map((per) => (
          <li key={per.id}>
            <b>{per.name}</b>
            <span className="mute small"><bdi dir="ltr">{per.items.length}</bdi> عملًا</span>
          </li>
        ))}
      </ul>
    </div>,
  ];

  return (
    <PageShell
      title="ملف التصميم"
      page="gallery"
      actions={<IconButton icon="moon" label={look === 'night' ? 'المظهر النهاري' : 'المظهر الليلي'} onClick={onToggleLook} />}
    >
      <Deck label="ملف التصميم" cards={cards} index={card} onIndexChange={setCard} />
      <Sheet open={sheet} title="الفضل" onClose={() => setSheet(false)}>
        {dhikr?.f && <p>{dhikr.f}</p>}
        {dhikr?.source && <p className="note">({dhikr.source})</p>}
        <Button kind="primary" onClick={() => setSheet(false)}>حسنًا</Button>
      </Sheet>
      <FullView open={view} title="عرض بملء الشاشة" onClose={() => setView(false)}>
        <div className="card" style={{ margin: 'var(--page-pad)' }}>
          <p>زر «الأقسام» يفتح كل الصفحات من هنا، والرجوع يغلق هذا العرض أولًا.</p>
        </div>
      </FullView>
    </PageShell>
  );
}
