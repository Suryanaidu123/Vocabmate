import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';

export function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <Card className="mx-auto max-w-md text-center">
      <CardContent className="py-12">
        <p className="text-sm font-semibold text-primary">404</p>
        <h1 className="mt-2 text-xl font-semibold text-foreground">
          {t('app.notFoundTitle')}
        </h1>
        <p className="mt-2 text-sm text-foreground-muted">
          {t('app.notFoundDescription')}
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          {t('app.goHome')}
        </Link>
      </CardContent>
    </Card>
  );
}
