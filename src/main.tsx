import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { ErrorScreen } from './ui/ErrorScreen';
import { installPhoneBars } from './native/bars';
import { restoreFromPhone } from './native/keep';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');
// The opening animation plays once per launch (the app is drawn underneath it). Automated browsers skip it so
// the screen tests reach the app at once, unless the address asks for it with ?splash (its own e2e test).
const splash = !navigator.webdriver || new URLSearchParams(location.search).has('splash');
// The phone's top and bottom bars take the app's colours, not white (D-BARS-1).
installPhoneBars();
// D-KEEP-1: if Android cleared the web view's storage, the records come back from the phone copy before the app draws.
void restoreFromPhone().finally(() => {
  createRoot(root).render(
    <StrictMode>
      <ErrorScreen>
        <App splash={splash} />
      </ErrorScreen>
    </StrictMode>,
  );
});
