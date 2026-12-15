// The app's pages and the bottom tab bar (S17, D-S17-1: the tab bar replaces the left pull-out menu).
import type { IconName } from './icons';

export interface MenuItem {
  id: string;
  label: string;
  icon: IconName;
}

/** Every page of the app (docs/spec/screens.md). */
export const APP_PAGES: MenuItem[] = [
  { id: 'home', label: 'الرئيسية', icon: 'home' },
  { id: 'today', label: 'ورد اليوم', icon: 'today' },
  { id: 'library', label: 'المكتبة', icon: 'library' },
  { id: 'progress', label: 'تقدّمي', icon: 'progress' },
  { id: 'programme', label: 'برنامجي', icon: 'programme' },
  { id: 'quran', label: 'المصحف', icon: 'quran' },
  { id: 'nawawi', label: 'الأربعون النووية', icon: 'nawawi' },
  { id: 'calendar', label: 'التقويم وأوقات الصلاة', icon: 'calendar' },
  { id: 'tasbih', label: 'عدّاد التسبيح', icon: 'tasbih' },
];

/** The four tabs, right to left (handoff §5.1). */
export const TABS: MenuItem[] = [
  { id: 'home', label: 'الرئيسية', icon: 'home' },
  { id: 'today', label: 'الورد', icon: 'today' },
  { id: 'tasbih', label: 'المسبحة', icon: 'tasbih' },
  { id: 'more', label: 'المزيد', icon: 'more' },
];

/** What «المزيد» lists: every page that has no tab of its own. */
export const MORE_PAGES: MenuItem[] = [
  { id: 'quran', label: 'المصحف', icon: 'quran' },
  { id: 'nawawi', label: 'الأربعون النووية', icon: 'nawawi' },
  { id: 'library', label: 'المكتبة', icon: 'library' },
  { id: 'calendar', label: 'التقويم وأوقات الصلاة', icon: 'calendar' },
  { id: 'progress', label: 'تقدّمي', icon: 'progress' },
  { id: 'programme', label: 'برنامجي', icon: 'programme' },
  { id: 'programme:salat', label: 'الصلاة والتنبيهات', icon: 'bell' },
];

/** The tab a page belongs to: its own tab, or «المزيد». */
export function tabOf(page: string): string {
  const id = page.split(':')[0] ?? '';
  return TABS.some((t) => t.id === id) ? id : 'more';
}
