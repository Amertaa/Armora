import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, PlugZap, RotateCcw } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useCopy } from '../../hooks/useCopy';
import type { OrderStatus } from '../../lib/commerce';
import { Badge } from '@/components/ui/badge';

export function PageHeader({
  eyebrow,
  title,
  italic,
  children,
}: {
  eyebrow: string;
  title: string;
  italic?: string;
  children?: ReactNode;
}) {
  return (
    <header className="page-header">
      <span className="eyebrow">{eyebrow}</span>
      <h1 className="page-title">
        {title}
        {italic && (
          <>
            {' '}
            <em>{italic}</em>
          </>
        )}
      </h1>
      {children && <div className="page-intro">{children}</div>}
    </header>
  );
}

export function NotConfigured() {
  const { t } = useCopy();
  return (
    <Alert className="shop-alert">
      <PlugZap />
      <AlertTitle>{t.common.notConfiguredTitle}</AlertTitle>
      <AlertDescription>{t.common.notConfigured}</AlertDescription>
    </Alert>
  );
}

export function ErrorNotice({
  children,
  onRetry,
  action,
}: {
  children: ReactNode;
  onRetry?: () => void;
  action?: { label: string; onClick: () => void };
}) {
  const { t } = useCopy();
  const button =
    action ?? (onRetry && { label: t.common.retry, onClick: onRetry });
  return (
    <Alert variant="destructive" className="shop-alert shop-alert-error">
      <AlertCircle />
      <AlertDescription>
        {children}
        {button && (
          <Button
            variant="link"
            className="shop-alert-action"
            onClick={button.onClick}
          >
            {onRetry && !action && <RotateCcw className="size-3.5" />}
            {button.label}
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
}

export function SuccessNotice({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <Alert className="shop-alert shop-alert-success">
      <CheckCircle2 />
      <AlertTitle>{title}</AlertTitle>
      {children && <AlertDescription>{children}</AlertDescription>}
    </Alert>
  );
}

export function LoadingRows({ rows = 3 }: { rows?: number }) {
  const { t } = useCopy();
  return (
    <div className="loading-rows" aria-busy="true">
      <span className="sr-only">{t.common.loading}</span>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="loading-row" />
      ))}
    </div>
  );
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  const { t } = useCopy();
  return (
    <Badge variant="outline" className="status-badge" data-status={status}>
      {t.status[status]}
    </Badge>
  );
}
