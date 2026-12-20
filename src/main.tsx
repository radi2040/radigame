import {createRoot} from 'react-dom/client';
import {Capacitor} from '@capacitor/core';
import App from './App.tsx';
import '@fontsource-variable/cinzel/wght.css';
import '@fontsource-variable/dm-sans/wght.css';
import '@fontsource-variable/jetbrains-mono/wght.css';
import './index.css';

// Inside the Capacitor shell every asset is already bundled locally; a service worker only adds a
// second cache layer that can serve stale builds after an app update. Remove any that exists.
try {
  if (Capacitor.isNativePlatform() && 'serviceWorker' in navigator) {
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => regs.forEach((r) => r.unregister()))
      .catch(() => {});
    if ('caches' in window) {
      caches.keys().then((keys) => keys.forEach((k) => caches.delete(k))).catch(() => {});
    }
  }
} catch {
  // ignore
}

// Offline PWA support for the browser build only (never inside the native shell).
try {
  if (!Capacitor.isNativePlatform()) {
    import('virtual:pwa-register')
      .then(({registerSW}) => registerSW({immediate: true}))
      .catch(() => {});
  }
} catch {
  // ignore
}

createRoot(document.getElementById('root')!).render(<App />);
