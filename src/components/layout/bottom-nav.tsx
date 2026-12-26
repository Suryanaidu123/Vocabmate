import { motion } from 'framer-motion';
import {
  BookOpen,
  Home,
  Mic,
  Target,
  UserCircle2,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useKeyboardOpen } from '@/hooks/useKeyboardOpen';
import { cn } from '@/lib/utils';

const DOCK_TABS = [
  { id: 'home', path: '/', label: 'Home', icon: Home },
  { id: 'learn', path: '/roadmap', label: 'Learn', icon: BookOpen },
  { id: 'speak', path: '/speak', label: 'Speak', icon: Mic },
  { id: 'practice', path: '/practice', label: 'Practice', icon: Target },
  { id: 'profile', path: '/auth', label: 'Profile', icon: UserCircle2 },
] as const;

const DOCK_SPRING = {
  type: 'spring' as const,
  stiffness: 520,
  damping: 36,
  mass: 0.8,
};

export function BottomNav() {
  const keyboardOpen = useKeyboardOpen();

  return (
    <div
      aria-hidden={keyboardOpen}
      className={cn(
        'pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(0.9rem,env(safe-area-inset-bottom))] transition-all duration-200 ease-out lg:hidden',
        keyboardOpen && 'translate-y-[145%] opacity-0',
      )}
    >
      {/* Signature Floating Dark-Glass Capsule Dock (unique Dynamic-Island inspired look) */}
      <nav
        aria-label="Mobile navigation"
        className={cn(
          'grid h-[4.15rem] w-full max-w-[23.5rem] grid-cols-5 items-center rounded-[2rem] border border-white/12 bg-[#0B2239]/94 px-1.5 shadow-[0_18px_42px_-12px_rgba(6,24,44,0.52),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-2xl',
          keyboardOpen ? 'pointer-events-none' : 'pointer-events-auto',
        )}
      >
        {DOCK_TABS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.id}
              to={item.path}
              end={item.path === '/'}
              tabIndex={keyboardOpen ? -1 : 0}
              className="relative flex h-[3.2rem] flex-col items-center justify-center rounded-full outline-none select-none"
            >
              {({ isActive }) => (
                <>
                  {isActive ? (
                    <motion.span
                      layoutId="dock-active-bubble"
                      transition={DOCK_SPRING}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-[1.5rem] bg-[#38BDF8] shadow-[0_6px_18px_-4px_rgba(56,189,248,0.65)]"
                    />
                  ) : null}

                  <motion.span
                    animate={{
                      y: isActive ? -1 : 0,
                      scale: isActive ? 1.07 : 1,
                    }}
                    whileTap={{ scale: 0.88 }}
                    transition={DOCK_SPRING}
                    className={cn(
                      'relative z-10 flex flex-col items-center justify-center gap-0.5 transition-colors duration-150',
                      isActive ? 'text-[#041C2E]' : 'text-[#A8C6DF]',
                    )}
                  >
                    <Icon
                      className="h-[1.2rem] w-[1.2rem] shrink-0"
                      strokeWidth={isActive ? 2.4 : 1.9}
                      aria-hidden="true"
                    />
                    <span
                      className={cn(
                        'text-[10px] leading-none tracking-[0.02em]',
                        isActive ? 'font-bold' : 'font-medium',
                      )}
                    >
                      {item.label}
                    </span>
                  </motion.span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
