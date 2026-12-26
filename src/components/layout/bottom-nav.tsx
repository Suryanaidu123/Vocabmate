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

const FLOATING_TABS = [
  { id: 'home', path: '/', label: 'Home', icon: Home },
  { id: 'learn', path: '/roadmap', label: 'Learn', icon: BookOpen },
  { id: 'speak', path: '/speak', label: 'Speak', icon: Mic },
  { id: 'practice', path: '/practice', label: 'Practice', icon: Target },
  { id: 'profile', path: '/auth', label: 'Profile', icon: UserCircle2 },
] as const;

export function BottomNav() {
  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
    >
      <nav
        aria-label="Mobile navigation"
        className="pointer-events-auto flex w-full max-w-[26rem] items-center justify-between gap-1 rounded-full border border-border-strong/80 bg-surface/92 p-1.5 shadow-[0_12px_36px_-10px_rgba(12,35,56,0.28)] backdrop-blur-xl"
      >
        {FLOATING_TABS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.id}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                cn(
                  'relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full py-2 text-[10.5px] font-semibold transition-colors active:scale-95',
                  isActive ? 'text-primary-foreground' : 'text-foreground-muted hover:text-foreground',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive ? (
                    <motion.span
                      layoutId="floating-nav-bubble"
                      transition={{ type: 'spring', stiffness: 460, damping: 32 }}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-primary shadow-sm"
                    />
                  ) : null}
                  <Icon
                    className="relative z-10 h-[1.15rem] w-[1.15rem] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="relative z-10 truncate">{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
