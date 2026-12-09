import { useState, type SubmitEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import {
  ArrowUpRight,
  LoaderCircle,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  ErrorNotice,
  NotConfigured,
  PageHeader,
} from '../components/shop/Feedback';
import { useAuth } from '../context/AuthContext';
import { useCopy } from '../hooks/useCopy';
import { safeRedirect } from '../lib/commerce';
import { authErrorText } from '../data/shopTranslations';

type Role = 'customer' | 'admin';

export default function LoginPage() {
  const { t } = useCopy();
  const auth = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const role: Role = params.get('as') === 'admin' ? 'admin' : 'customer';
  const redirect = params.get('redirect');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!auth.configured)
    return (
      <div className="container page-section auth-page">
        <PageHeader eyebrow={t.auth.eyebrow} title={t.auth.loginTitle} />
        <NotConfigured />
      </div>
    );
  // Already signed in (and not mid-way through the admin check below).
  if (auth.session && !auth.loading && !submitting)
    return (
      <Navigate
        to={safeRedirect(redirect, auth.isAdmin ? '/admin' : '/account')}
        replace
      />
    );

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    const result = await auth.signIn(email.trim(), password);
    if (result.error) {
      setSubmitting(false);
      setError(authErrorText(t, result.error.code));
      return;
    }
    const isAdmin = result.profile?.role === 'admin';
    if (role === 'admin' && !isAdmin) {
      // The admin tab only lets admins in; the role comes from the database.
      await auth.signOut();
      setSubmitting(false);
      setError(t.auth.notAdmin);
      return;
    }
    setSubmitting(false);
    void navigate(safeRedirect(redirect, isAdmin ? '/admin' : '/account'), {
      replace: true,
      viewTransition: true,
    });
  }

  return (
    <div className="container page-section auth-page">
      <PageHeader eyebrow={t.auth.eyebrow} title={t.auth.loginTitle} />
      <Card className="auth-card">
        <CardContent className="auth-content">
          <Tabs
            value={role}
            onValueChange={(next) => {
              setError(null);
              const updated = new URLSearchParams(params);
              if (next === 'admin') updated.set('as', 'admin');
              else updated.delete('as');
              setParams(updated, { replace: true });
            }}
          >
            <TabsList className="auth-tabs" aria-label={t.auth.roleLabel}>
              <TabsTrigger value="customer">
                <UserRound />
                {t.auth.customerTab}
              </TabsTrigger>
              <TabsTrigger value="admin">
                <ShieldCheck />
                {t.auth.adminTab}
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <p className="auth-hint">
            {role === 'admin' ? t.auth.adminHint : t.auth.customerHint}
          </p>
          <form noValidate onSubmit={handleSubmit} aria-busy={submitting}>
            <fieldset disabled={submitting} className="checkout-fields">
              <div className="field">
                <Label htmlFor="login-email">{t.auth.email}</Label>
                <Input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="field">
                <Label htmlFor="login-password">{t.auth.password}</Label>
                <Input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <Button
                type="submit"
                className="button button-dark form-submit"
                disabled={submitting || !email || !password}
              >
                {submitting ? t.auth.loggingIn : t.auth.submitLogin}
                {submitting ? (
                  <LoaderCircle className="spin size-4.5" />
                ) : (
                  <ArrowUpRight className="size-4.5" />
                )}
              </Button>
            </fieldset>
          </form>
          {error && <ErrorNotice>{error}</ErrorNotice>}
          {role === 'customer' && (
            <p className="auth-switch">
              {t.auth.noAccount}{' '}
              <Link
                viewTransition
                to={`/register${redirect ? `?redirect=${encodeURIComponent(redirect)}` : ''}`}
              >
                {t.auth.register}
              </Link>
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
