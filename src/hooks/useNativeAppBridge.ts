import { useEffect } from 'react';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Network } from '@capacitor/network';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';
import { useLocation, useNavigate } from 'react-router-dom';
import { syncCurrentUserData } from '@/services/sync/userSyncService';
import { useAppStore } from '@/stores/useAppStore';

/**
 * Native Android lifecycle bridge (safe no-op in desktop/mobile browsers):
 * - Hardware back button navigates React Router history cleanly
 * - Notification tap deep-links straight to `/daily-words`, `/roadmap`, or `/speak`
 * - App resume & network reconnect trigger automatic Supabase two-way sync
 * - StatusBar style/background tracks light & dark theme
 */
export function useNativeAppBridge(): void {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const theme = useAppStore((s) => s.theme);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    void SplashScreen.hide().catch(() => {});

    const prefersDark =
      theme === 'dark' ||
      (theme === 'system' &&
        window.matchMedia?.('(prefers-color-scheme: dark)').matches);

    void StatusBar.setStyle({ style: prefersDark ? Style.Dark : Style.Light }).catch(() => {});
    void StatusBar.setBackgroundColor({
      color: prefersDark ? '#081421' : '#F0F9FF',
    }).catch(() => {});
  }, [theme]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const backSub = App.addListener('backButton', ({ canGoBack }) => {
      if (pathname === '/' || !canGoBack) {
        void App.exitApp();
      } else {
        navigate(-1);
      }
    });

    const stateSub = App.addListener('appStateChange', ({ isActive }) => {
      if (isActive) {
        void syncCurrentUserData();
      }
    });

    const netSub = Network.addListener('networkStatusChange', (status) => {
      if (status.connected) {
        void syncCurrentUserData();
      }
    });

    const notifSub = LocalNotifications.addListener(
      'localNotificationActionPerformed',
      (action) => {
        const route = action.notification?.extra?.route;
        if (typeof route === 'string' && route.startsWith('/')) {
          navigate(route);
        } else {
          navigate('/daily-words');
        }
      },
    );

    return () => {
      void backSub.then((h) => h.remove());
      void stateSub.then((h) => h.remove());
      void netSub.then((h) => h.remove());
      void notifSub.then((h) => h.remove());
    };
  }, [navigate, pathname]);
}

