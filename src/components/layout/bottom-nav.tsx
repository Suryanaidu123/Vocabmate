import { motion } from 'framer-motion';
import {
  BookOpen,
  Home,
  Mic,
  Target,
  UserCircle2,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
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
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3.5 pb-[max(0.85rem,env(safe-area-inset-bottom))] lg:hidden">
      <nav
        aria-label="Mobile navigation"
        className="pointer-events-auto grid h-[4.15rem] w-full max-w-[23.5rem] grid-cols-5 items-center rounded-[2rem] border border-border-strong/75 bg-surface/94 px-1.5 shadow-[0_14px_40px_-10px_rgba(12,35,56,0.28),0_2px_8px_-2px_rgba(12,35,56,0.08)] backdrop-blur-2xl"
      >
        {DOCK_TABS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.id}
              to={item.path}
              end={item.path === '/'}
              className="relative flex h-[3.25rem] flex-col items-center justify-center rounded-full outline-none select-none"
            >
              {({ isActive }) => (
                <>
                  {isActive ? (
                    <motion.span
                      layoutId="dock-active-bubble"
                      transition={DOCK_SPRING}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-[1.5rem] bg-primary shadow-[0_6px_16px_-4px_rgba(2,132,199,0.52)]"
                    />
                  ) : null}

                  <motion.span
                    animate={{
                      y: isActive ? -1.5 : 0,
                      scale: isActive ? 1.08 : 1,
                    }}
                    whileTap={{ scale: 0.88 }}
                    transition={DOCK_SPRING}
                    className={cn(
                      'relative z-10 flex flex-col items-center justify-center gap-0.5 transition-colors duration-150',
                      isActive
                        ? 'text-primary-foreground'
                        : 'text-foreground-muted',
                    )}
                  >
                    <Icon
                      className="h-[1.2rem] w-[1.2rem] shrink-0"
                      strokeWidth={isActive ? 2.35 : 1.9}
                      aria-hidden="true"
                    />
                    <span
                      className={cn(
                        'text-[10.5px] leading-none tracking-[0.01em]',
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
