import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
}

export function BrandLogo({ compact = false, className }: BrandLogoProps) {
  const { t } = useTranslation();

  return (
    <span className={cn('group inline-flex items-center gap-2.5 select-none', className)}>
      <motion.svg
        width="32"
        height="32"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        whileHover={{ scale: 1.05 }}
        transition={{ type: 'spring', stiffness: 420, damping: 24 }}
        className="h-8 w-8 shrink-0"
      >
        <rect width="64" height="64" rx="14" fill="#0284C7" />
        <path
          d="M18 19l14 27 14-27"
          stroke="#FFFFFF"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="17" r="4" fill="#5EEAD4" />
      </motion.svg>
      {compact ? null : (
        <span className="flex flex-col leading-none">
          <span className="font-display text-[1.15rem] font-semibold tracking-tight text-foreground">
            {t('app.name')}
          </span>
          <span className="mt-0.5 font-mono text-[9.5px] font-medium tracking-[0.12em] text-foreground-muted uppercase">
            {t('app.tagline')}
          </span>
        </span>
      )}
    </span>
  );
}
