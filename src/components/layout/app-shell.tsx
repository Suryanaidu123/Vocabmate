import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Outlet, useLocation } from 'react-router-dom';
import { BottomNav } from '@/components/layout/bottom-nav';
import { Sidebar } from '@/components/layout/sidebar';
import { TopBar } from '@/components/layout/top-bar';
import { EASE_PREMIUM } from '@/components/motion/MotionPrimitives';
import { useKeyboardOpen } from '@/hooks/useKeyboardOpen';
import { useNativeAppBridge } from '@/hooks/useNativeAppBridge';
import { cn } from '@/lib/utils';

export function AppShell() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const keyboardOpen = useKeyboardOpen();
  useNativeAppBridge();

  return (
    <div className="flex min-h-dvh bg-background text-foreground">
      <a href="#main-content" className="skip-link">
        {t('app.skipToContent')}
      </a>

      <Sidebar />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />

        <main
          id="main-content"
          tabIndex={-1}
          className={cn(
            'mx-auto w-full max-w-[78rem] flex-1 px-4 pt-5 outline-none sm:px-7 lg:px-10 lg:py-9 lg:pb-14',
            keyboardOpen
              ? 'pb-4'
              : 'pb-[calc(5.85rem+env(safe-area-inset-bottom))]',
          )}
        >
          <motion.div
            key={pathname}
            initial={{ opacity: 0.01, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: EASE_PREMIUM }}
            style={{ willChange: 'transform, opacity' }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      <BottomNav />
    </div>
  );
}
