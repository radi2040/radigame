import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';

export interface NativeLifecycleHandlers {
  onBackButton: () => boolean; // return true if handled inside app
  onPause: () => void;
  onResume: () => void;
}

export function isNativeAndroid(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

export async function initNativeAndroid(handlers: NativeLifecycleHandlers): Promise<() => void> {
  if (!Capacitor.isNativePlatform()) {
    return () => {};
  }

  try {
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#08080a' });
    await StatusBar.setOverlaysWebView({ overlay: true });
    await StatusBar.hide();
  } catch {
    // Ignore on platforms/versions where plugin call is unsupported
  }

  try {
    await SplashScreen.hide();
  } catch {
    // Ignore if splash screen already hidden
  }

  // Attempt landscape lock in WebView if supported
  try {
    const orientation = screen.orientation as unknown as { lock?: (mode: string) => Promise<void> };
    orientation?.lock?.('landscape').catch(() => {});
  } catch {
    // Ignore
  }

  const removeFns: Array<() => void> = [];

  try {
    const backHandle = await CapApp.addListener('backButton', () => {
      let handled = false;
      try {
        handled = handlers.onBackButton();
      } catch {
        handled = false;
      }
      if (!handled) {
        CapApp.minimizeApp().catch(() => {});
      }
    });
    removeFns.push(() => {
      backHandle.remove().catch(() => {});
    });
  } catch {
    // Ignore
  }

  try {
    const stateHandle = await CapApp.addListener('appStateChange', ({ isActive }) => {
      try {
        if (isActive) {
          StatusBar.hide().catch(() => {});
          handlers.onResume();
        } else {
          handlers.onPause();
        }
      } catch {
        // A failing handler must never break the native bridge listener
      }
    });
    removeFns.push(() => {
      stateHandle.remove().catch(() => {});
    });
  } catch {
    // Ignore
  }

  return () => {
    for (const fn of removeFns) fn();
  };
}
