// Which test app is open: the version and the moment it was built (Morocco time), shown at the foot of «برنامجي» ›
// «الصلاة والتنبيهات» › «المظهر», so a test on the phone can be matched to the build (D-VER-1). Filled in by vite.config.ts.
declare const __APP_VERSION__: string | undefined;
declare const __APP_BUILT__: string | undefined;

export const APP_VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';
export const APP_BUILT = typeof __APP_BUILT__ === 'string' ? __APP_BUILT__ : '';

/** «الإصدار 0.1.0 · بُني 16/12 13:52», or the version alone when the build moment is unknown (tests). */
export const versionLine = (version = APP_VERSION, built = APP_BUILT): string =>
  built ? `الإصدار ${version} · بُني ${built}` : `الإصدار ${version}`;
