// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { Programme } from '../../src/screens/programme/Programme';
import { BackProvider } from '../../src/ui';
import { createStore, memoryBackend, type Store } from '../../src/storage/store';
import { DEFAULT_SETTINGS, loadProgramme, type Settings } from '../../src/storage/programme';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });
const TUE = new Date(2026, 11, 15, 14, 30);

function show({ store = createStore(memoryBackend()), tab }: { store?: Store; tab?: 'prog' | 'salat' } = {}) {
  const go = vi.fn();
  const saved: Settings[] = [];
  function Host() {
    const [s, setS] = useState<Settings>(DEFAULT_SETTINGS);
    return (
      <Programme store={store} settings={s} onSettings={(x) => { saved.push(x); setS(x); }} now={TUE}
        {...(tab ? { tab } : {})} onNavigate={go} onBack={vi.fn()} />
    );
  }
  render(<BackProvider browserHistory={false}><Host /></BackProvider>);
  return { go, store, saved };
}

describe('«برنامجي» (S10)', () => {
  it('opens on «أذكاري وبرنامجي»: your dhikr first, then each prayer time with its acts', () => {
    show();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('برنامجي');
    expect(screen.getByRole('tab', { name: 'أذكاري وبرنامجي' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByTestId('pg-my').textContent).toContain('لم تضف ذكراً خاصاً بعد');
    expect(screen.getAllByTestId('pg-period-fajr').length).toBeGreaterThan(1);
  });

  it('switches an act off and saves it; an obligatory prayer has no switch to turn', () => {
    const { store } = show();
    const asr = screen.getAllByTestId('pg-period-asr');
    const all = asr.flatMap((c) => within(c).getAllByRole('switch', { hidden: true }));
    const fard = all.find((b) => b.getAttribute('aria-label') === 'صلاة العصر' || (b as HTMLButtonElement).disabled)! as HTMLButtonElement;
    expect(fard.disabled).toBe(true);
    const tasb = all.find((b) => !(b as HTMLButtonElement).disabled && b.closest('.pg-row')?.querySelector('input'))!;
    fireEvent.click(tasb);
    expect(tasb.getAttribute('aria-checked')).toBe('false');
    expect(loadProgramme(store).hidden.length).toBe(1);
  });

  it('adds your own dhikr in two cards, with v23’s check when no prayer is chosen', () => {
    const { store } = show();
    fireEvent.click(screen.getByRole('button', { name: 'أضف ذكراً' }));
    const one = screen.getByTestId('pg-form-1');
    fireEvent.click(within(one).getAllByRole('button', { pressed: false, hidden: true })[0]!);
    fireEvent.click(within(one).getByRole('button', { name: 'التالي ‹', hidden: true }));
    const two = screen.getByTestId('pg-form-2');
    fireEvent.click(within(two).getByRole('button', { name: 'حفظ', hidden: true }));
    expect(within(two).getByRole('alert', { hidden: true }).textContent).toBe('اختر صلاة واحدة على الأقل.');
    fireEvent.click(within(two).getByRole('button', { name: 'الفجر', hidden: true }));
    fireEvent.click(within(two).getByRole('button', { name: '33', hidden: true }));
    fireEvent.click(within(two).getByRole('button', { name: 'حفظ', hidden: true }));
    const my = loadProgramme(store).my;
    expect(my).toHaveLength(1);
    expect(my[0]).toMatchObject({ t: 'سبحان الله', n: 33, w: 'after', p: ['fajr'], on: true });
    expect(screen.getByTestId('pg-my').textContent).toContain('بعد الفجر');
  });

  it('«الصلاة والتنبيهات» sets the city, the hijri correction, each prayer’s minutes and the colours', () => {
    const { saved } = show({ tab: 'salat' });
    expect(screen.getByRole('tab', { name: 'الصلاة والتنبيهات' }).getAttribute('aria-selected')).toBe('true');
    fireEvent.change(screen.getByRole('combobox', { name: 'المدينة' }), { target: { value: 'fes' } });
    expect(saved.at(-1)!.city).toBe('fes');
    fireEvent.click(screen.getByRole('button', { name: 'يوم بعد' }));
    expect(saved.at(-1)!.hoff).toBe(0);
    fireEvent.click(screen.getByRole('button', { name: 'الفجر بعد دقيقة', hidden: true }));
    expect(saved.at(-1)!.off).toEqual({ fajr: 1 });
    expect(screen.getByTestId('pg-off-fajr').textContent).toBe('+1 د');
    fireEvent.click(screen.getByRole('button', { name: 'الفجر قبل دقيقة', hidden: true }));
    expect(saved.at(-1)!.off).toEqual({});
    fireEvent.click(screen.getByRole('button', { name: 'ليلي دائماً', hidden: true }));
    expect(saved.at(-1)!.look).toBe('night');
  });

  it('S24: v23 «التنبيهات»: adhan alerts and the sound switch on and off, and are saved', () => {
    const { saved } = show({ tab: 'salat' });
    const card = screen.getByTestId('pg-alerts');
    const adhan = within(card).getByRole('switch', { name: 'تنبيه عند الأذان', hidden: true });
    expect(adhan.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(adhan);
    expect(saved.at(-1)!.rem.adhan).toBe(false);
    fireEvent.click(within(card).getByRole('switch', { name: 'صوت التنبيه', hidden: true }));
    expect(saved.at(-1)!.rem).toMatchObject({ adhan: false, sound: false });
  });

  it('S26: v23 «الأربعون النووية»: the daily hadith switch and its time are saved; the button opens the Forty', () => {
    const { store, go } = show();
    const card = screen.getByTestId('pg-nawawi');
    expect(card.textContent).toContain('قرأت 0 من 42');
    const time = within(card).getByLabelText('في وقت') as HTMLSelectElement;
    expect(time.value).toBe('isha');
    fireEvent.change(time, { target: { value: 'fajr' } });
    expect(loadProgramme(store).nw).toEqual({ on: true, pid: 'fajr' });
    const sw = within(card).getByRole('switch', { name: 'حديث كل يوم', hidden: true });
    fireEvent.click(sw);
    expect(loadProgramme(store).nw).toEqual({ on: false, pid: 'fajr' });
    expect(within(screen.getByTestId('pg-nawawi')).queryByLabelText('في وقت')).toBeNull();
    fireEvent.click(within(screen.getByTestId('pg-nawawi')).getByRole('button', { name: 'افتح الأربعين النووية', hidden: true }));
    expect(go).toHaveBeenCalledWith('nawawi');
  });

  it('each prayer time links to the library', () => {
    const { go } = show();
    fireEvent.click(screen.getAllByRole('button', { name: 'أضف ذكراً لهذا الوقت من المكتبة', hidden: true })[0]!);
    expect(go).toHaveBeenCalledWith('library');
  });
});
