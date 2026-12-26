import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

export const SPRING_SMOOTH = {
  type: 'spring' as const,
  stiffness: 360,
  damping: 30,
};

export const EASE_PREMIUM = [0.22, 1, 0.36, 1] as const;

export function PageTransition({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: EASE_PREMIUM }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerContainer({
  children,
  className = '',
  delayChildren = 0.04,
  staggerChildren = 0.06,
}: {
  children: ReactNode;
  className?: string;
  delayChildren?: number;
  staggerChildren?: number;
}) {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: {
          transition: { delayChildren, staggerChildren },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 14, scale: 0.985 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.38, ease: EASE_PREMIUM },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function AnimatedProgressBar({
  percent,
  colorClass = 'bg-primary',
  heightClass = 'h-2',
}: {
  percent: number;
  colorClass?: string;
  heightClass?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div className={`${heightClass} w-full overflow-hidden rounded-full bg-surface-muted`}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.72, ease: EASE_PREMIUM }}
        className={`h-full rounded-full ${colorClass}`}
      />
    </div>
  );
}

export function AnimatedRing({
  percent,
  size = 86,
  stroke = 7,
  trackColor = 'rgba(247,243,236,0.18)',
  indicatorColor = '#E27A64',
  label,
}: {
  percent: number;
  size?: number;
  stroke?: number;
  trackColor?: string;
  indicatorColor?: string;
  label?: string;
}) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circ - (clamped / 100) * circ;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={trackColor}
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={indicatorColor}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.9, ease: EASE_PREMIUM }}
        />
      </svg>
      <span className="absolute text-sm font-bold tracking-tight">
        {label ?? `${clamped}%`}
      </span>
    </div>
  );
}

export function AudioWaveBars({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <span className="inline-flex h-3.5 items-end gap-[2px]" aria-hidden="true">
      {[0, 0.14, 0.28].map((delay, idx) => (
        <motion.span
          key={idx}
          className="w-[2.5px] rounded-full bg-current"
          animate={{ height: ['28%', '100%', '35%'] }}
          transition={{ duration: 0.62, repeat: Infinity, delay, ease: 'easeInOut' }}
        />
      ))}
    </span>
  );
}
