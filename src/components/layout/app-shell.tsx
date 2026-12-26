import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Outlet, useLocation } from 'react-router-dom';
import { BottomNav } from '@/components/layout/bottom-nav';
import { Sidebar } from '@/components/layout/sidebar';
import { TopBar } from '@/components/layout/top-bar';
import { EASE_PREMIUM } from '@/components/motion/MotionPrimitives';
import { useNativeAppBridge } from '@/hooks/useNativeAppBridge';

export function AppShell() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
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
          className="mx-auto w-full max-w-[78rem] flex-1 px-4 py-7 pb-[calc(var(--bottom-nav-height)+3.25rem)] outline-none sm:px-7 lg:px-10 lg:py-9 lg:pb-14"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 10, scale: 0.994 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.996 }}
              transition={{ duration: 0.22, ease: EASE_PREMIUM }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <BottomNav />
    </div>
  );
}
