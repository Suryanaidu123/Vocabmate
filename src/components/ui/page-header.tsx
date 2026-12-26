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
    <header className="mb-8 flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0 space-y-2">
        {eyebrow ? <p className="vm-eyebrow">{eyebrow}</p> : null}
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-[2.25rem] sm:leading-[1.12]">
            {title}
          </h1>
          {badge ? <Badge variant="primary">{badge}</Badge> : null}
        </div>
        {description ? (
          <p className="max-w-2xl text-[1rem] leading-relaxed text-foreground-secondary">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}
