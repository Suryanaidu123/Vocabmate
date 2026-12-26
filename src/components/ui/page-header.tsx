import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';

interface PageHeaderProps {
  title: string;
  description?: string;
  badge?: string;
  eyebrow?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, description, badge, eyebrow, actions }: PageHeaderProps) {
  return (
    <header className="mb-5 flex flex-col gap-2.5 border-b border-border pb-4 sm:mb-7 sm:flex-row sm:items-end sm:justify-between sm:pb-6">
      <div className="min-w-0 space-y-1.5">
        {eyebrow ? <p className="vm-eyebrow">{eyebrow}</p> : null}
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-display text-[1.65rem] font-semibold leading-[1.15] tracking-tight text-foreground sm:text-[2.15rem]">
            {title}
          </h1>
          {badge ? <Badge variant="primary">{badge}</Badge> : null}
        </div>
        {description ? (
          <p className="max-w-2xl text-[0.92rem] leading-relaxed text-foreground-secondary sm:text-[1rem]">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}
