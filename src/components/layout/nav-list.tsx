import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';
import { NAV_ITEMS } from '@/config/navigation';
import { cn } from '@/lib/utils';

interface NavListProps {
  collapsed?: boolean;
  onNavigate?: () => void;
}

export function NavList({ collapsed = false, onNavigate }: NavListProps) {
  const { t } = useTranslation();

  return (
    <ul className="space-y-0.5">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const label = t(item.labelKey);
        return (
          <li key={item.id}>
            <NavLink
              to={item.path}
              end={item.path === '/'}
              onClick={onNavigate}
              title={collapsed ? label : undefined}
              className={({ isActive }) =>
                cn(
                  'relative flex items-center gap-3 rounded-md px-3 py-2.5 text-[0.94rem] transition-colors',
                  collapsed && 'justify-center px-2',
                  isActive
                    ? 'font-semibold text-foreground'
                    : 'font-normal text-foreground-muted hover:bg-surface-muted/70 hover:text-foreground',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive ? (
                    <motion.span
                      layoutId={collapsed ? 'sidebar-rule-sm' : 'sidebar-rule'}
                      transition={{ type: 'spring', stiffness: 440, damping: 36 }}
                      aria-hidden="true"
                      className={cn(
                        'absolute rounded-md bg-surface-muted',
                        collapsed ? 'inset-0' : 'inset-0 border-s-2 border-primary',
                      )}
                    />
                  ) : null}
                  <Icon
                    className={cn(
                      'relative z-10 h-[1.05rem] w-[1.05rem] shrink-0 transition-colors',
                      isActive ? 'text-primary' : 'text-foreground-muted',
                    )}
                    aria-hidden="true"
                  />
                  {collapsed ? (
                    <span className="sr-only">{label}</span>
                  ) : (
                    <span className="relative z-10 truncate">{label}</span>
                  )}
                </>
              )}
            </NavLink>
          </li>
        );
      })}
    </ul>
  );
}
