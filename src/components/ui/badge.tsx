import type { HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-[4px] px-2.5 py-0.5 font-mono text-[11.5px] font-medium tracking-[0.02em] whitespace-nowrap',
  {
    variants: {
      variant: {
        neutral: 'bg-surface-muted text-foreground-secondary border border-border',
        primary: 'bg-primary-soft text-primary border border-primary-border',
        accent: 'bg-accent-soft text-accent border border-accent-border',
        success: 'bg-success-soft text-success border border-success/25',
        warning: 'bg-warning-soft text-warning border border-warning/25',
        danger: 'bg-danger-soft text-danger border border-danger/25',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  },
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
