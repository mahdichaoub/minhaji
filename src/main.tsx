import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');
// The opening animation plays once per launch (the app is drawn underneath it). Automated browsers skip it so
// the screen tests reach the app at once, unless the address asks for it with ?splash (its own e2e test).
const splash = !navigator.webdriver || new URLSearchParams(location.search).has('splash');
createRoot(root).render(
  <StrictMode>
    <App splash={splash} />
  </StrictMode>,
);
