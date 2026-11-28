import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

/**
 * The layout is drawn for a 390px-wide phone. Scale it to the screen so it
 * looks the same everywhere: smaller on narrow phones, larger on tablets,
 * never larger on a phone turned sideways.
 */
function fitToScreen() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  let z = 1;
  if (w < 390) z = Math.max(0.78, w / 390);
  else if (w >= 600 && h >= 600) z = Math.max(1, Math.min(1.6, w / 480, h / 640));
  document.documentElement.style.setProperty('--z', z.toFixed(3));
}
fitToScreen();
window.addEventListener('resize', fitToScreen);
window.addEventListener('orientationchange', fitToScreen);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Offline support once the app is on its own website (not inside a preview frame).
const framed = (() => { try { return window.self !== window.top; } catch { return true; } })();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost') && !framed) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); });
}
