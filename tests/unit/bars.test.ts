// D-BARS-1: the phone's top and bottom bars take the app's colours, never Android's white (Mahdi, 19 Dec 2026).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { barsFor, boxColour, lightIconsOn, toHex } from '../../src/native/bars';
import { PALETTES, SPLASH } from '../../src/ui/tokens';

const read = (p: string) => readFileSync(p, 'utf8');
const JAVA = 'android/app/src/main/java/com/mahdicorp/manhaji';

describe('D-BARS-1 colours the page sends', () => {
  it('reads the colours the browser gives back', () => {
    expect(toHex('rgb(247, 244, 236)')).toBe('#f7f4ec');
    expect(toHex('rgba(16, 28, 25, 1)')).toBe('#101c19');
    expect(toHex('rgb(6 63 53 / 0.9)')).toBe('#063f35');
    expect(toHex('#ABC')).toBe('#aabbcc');
    expect(toHex(' #063F35 ')).toBe('#063f35');
  });
  it('a see-through colour is not the colour of the screen there', () => {
    expect(toHex('rgba(0, 0, 0, 0)')).toBeNull();
    expect(toHex('transparent')).toBeNull();
    expect(toHex('rgba(255, 255, 255, 0.2)')).toBeNull();
  });
  it("a box's colour: its own, else its gradient's edge colour, else none", () => {
    expect(boxColour('rgb(247, 244, 236)', 'none')).toBe('#f7f4ec');
    expect(boxColour('rgba(0, 0, 0, 0)', 'linear-gradient(rgb(11, 89, 72), rgb(4, 46, 39))')).toBe('#042e27');
    expect(boxColour('rgba(0, 0, 0, 0)', 'none')).toBeNull();
  });
  it('the green header gets light icons; the cream day page dark ones; the night page light ones', () => {
    for (const look of ['light', 'night'] as const) expect(lightIconsOn(PALETTES[look].head)).toBe(true);
    expect(lightIconsOn(SPLASH.bg)).toBe(true);
    expect(barsFor(PALETTES.light.head, PALETTES.light.bg)).toEqual({ top: PALETTES.light.head, bottom: PALETTES.light.bg, lightTopIcons: true, lightBottomIcons: false });
    expect(barsFor(PALETTES.night.head, PALETTES.night.bg).lightBottomIcons).toBe(true);
  });
});

describe('D-BARS-1 Android side', () => {
  const styles = read('android/app/src/main/res/values/styles.xml');
  const app = styles.match(/<style name="AppTheme.NoActionBar"[^>]*>[\s\S]*?<\/style>/)?.[0] ?? '';
  it("the app window's ground and both bars start in the opening's emerald, not the light theme's white", () => {
    for (const item of ['android:windowBackground', 'android:statusBarColor', 'android:navigationBarColor']) {
      expect(app).toContain(`<item name="${item}">@color/splash_background</item>`);
    }
    expect(read('android/app/src/main/res/values/splash_background.xml').toUpperCase()).toContain(SPLASH.bg.toUpperCase());
  });
  it('the Bars link is registered and paints the window ground, both bars and their icons, after any reset', () => {
    expect(read(`${JAVA}/MainActivity.java`)).toContain('registerPlugin(BarsPlugin.class)');
    const j = read(`${JAVA}/BarsPlugin.java`);
    expect(j).toContain('@CapacitorPlugin(name = "Bars")');
    for (const s of ['decor.setBackground(', 'setStatusBarColor(top)', 'setNavigationBarColor(bottom)', 'setNavigationBarContrastEnforced(false)',
      'setAppearanceLightStatusBars(!lightTopIcons)', 'setAppearanceLightNavigationBars(!lightBottomIcons)', 'handleOnConfigurationChanged', 'handleOnResume']) {
      expect(j).toContain(s);
    }
    expect(j.toUpperCase()).toContain(SPLASH.bg.slice(1).toUpperCase());
  });
  it('the page starts the bar painting at launch', () => {
    expect(read('src/main.tsx')).toMatch(/installPhoneBars\(\)/);
  });
});
