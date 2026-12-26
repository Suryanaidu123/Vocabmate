import { useEffect, useState } from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export function AdminPage() {
  const { t } = useTranslation();
  const [status, setStatus] = useState<
    'checking' | 'unconfigured' | 'unauthenticated' | 'forbidden' | 'authorized'
  >('checking');

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setStatus('unconfigured');
      return;
    }

    let cancelled = false;
    supabase.auth.getSession().then(async ({ data }) => {
      const userId = data.session?.user?.id;
      if (!userId) {
        if (!cancelled) setStatus('unauthenticated');
        return;
      }
      const { data: roleRow, error } = await supabase!
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .eq('role', 'admin')
        .maybeSingle();

      if (cancelled) return;
      setStatus(error || !roleRow ? 'forbidden' : 'authorized');
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader title={t('admin.title')} description={t('admin.subtitle')} />

      {status === 'authorized' ? (
        <Card className="border-success/30">
          <CardHeader>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-success" aria-hidden="true" />
              <CardTitle>{t('admin.verified')}</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="text-sm text-foreground-secondary">
            All writes are enforced by PostgreSQL Row Level Security.
          </CardContent>
        </Card>
      ) : (
        <Card className="border-warning/30 bg-warning-soft">
          <CardHeader>
            <div className="flex flex-wrap items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-warning" aria-hidden="true" />
              <CardTitle>{t('admin.restricted')}</CardTitle>
              <Badge variant="warning">{status}</Badge>
            </div>
          </CardHeader>
          <CardContent className="text-sm text-foreground">
            {t(`admin.${status}`)}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
