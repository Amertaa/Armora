import type { ReactNode } from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router';
import { ShieldAlert } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { buttonVariants } from '@/components/ui/button';
import { useAuth } from '../context/AuthContext';
import { useCopy } from '../hooks/useCopy';
import { LoadingRows, NotConfigured } from './shop/Feedback';

/**
 * Signed-in users only; with `admin`, profiles.role must be 'admin'.
 * Wraps `children`, or the nested routes when used as a layout route.
 */
export function RequireAuth({
  admin = false,
  children,
}: {
  admin?: boolean;
  children?: ReactNode;
}) {
  const { configured, loading, session, isAdmin } = useAuth();
  const { t } = useCopy();
  const location = useLocation();

  if (!configured)
    return (
      <div className="container page-section">
        <NotConfigured />
      </div>
    );
  if (loading)
    return (
      <div className="container page-section">
        <LoadingRows />
      </div>
    );
  if (!session) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return (
      <Navigate
        to={`/login?redirect=${redirect}${admin ? '&as=admin' : ''}`}
        replace
      />
    );
  }
  if (admin && !isAdmin)
    return (
      <div className="container page-section">
        <Alert variant="destructive" className="shop-alert shop-alert-error">
          <ShieldAlert />
          <AlertDescription>{t.admin.forbidden}</AlertDescription>
        </Alert>
        <Link
          viewTransition
          to="/account"
          className={buttonVariants({ className: 'button button-dark mt-6' })}
        >
          {t.nav.account}
        </Link>
      </div>
    );
  return children ?? <Outlet />;
}
