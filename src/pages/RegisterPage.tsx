import { useState, type SubmitEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { ArrowUpRight, LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  ErrorNotice,
  NotConfigured,
  PageHeader,
  SuccessNotice,
} from '../components/shop/Feedback';
import { useAuth } from '../context/AuthContext';
import { useCopy } from '../hooks/useCopy';
import { safeRedirect } from '../lib/commerce';
import { authErrorText } from '../data/shopTranslations';

type Fields = { fullName: string; email: string; password: string };
type FieldErrors = Partial<Record<keyof Fields, true>>;

function validate(fields: Fields): FieldErrors {
  const errors: FieldErrors = {};
  const name = fields.fullName.trim();
  if (name.length < 2 || name.length > 80) errors.fullName = true;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim()))
    errors.email = true;
  if (fields.password.length < 6) errors.password = true;
  return errors;
}

export default function RegisterPage() {
  const { t } = useCopy();
  const auth = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = safeRedirect(params.get('redirect'), '/account');
  const [fields, setFields] = useState<Fields>({
    fullName: '',
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkEmail, setCheckEmail] = useState(false);

  if (!auth.configured)
    return (
      <div className="container page-section auth-page">
        <PageHeader eyebrow={t.auth.eyebrow} title={t.auth.registerTitle} />
        <NotConfigured />
      </div>
    );
  if (auth.session && !auth.loading && !submitting)
    return <Navigate to={redirect} replace />;

  const update = (key: keyof Fields, value: string) => {
    setFields((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const found = validate(fields);
    setErrors(found);
    if (Object.keys(found).length) return;
    setError(null);
    setSubmitting(true);
    const result = await auth.signUp(
      fields.email.trim(),
      fields.password,
      fields.fullName.trim(),
    );
    setSubmitting(false);
    if (result.error) {
      setError(authErrorText(t, result.error.code));
      return;
    }
    if (result.needsConfirmation) {
      setCheckEmail(true);
      return;
    }
    void navigate(redirect, { replace: true, viewTransition: true });
  }

  const messages = {
    fullName: t.auth.errors.name,
    email: t.auth.errors.email,
    password: t.auth.errors.password,
  };
  const input = (
    key: keyof Fields,
    label: string,
    props: Record<string, unknown>,
    hint?: string,
  ) => (
    <div className="field">
      <Label htmlFor={`register-${key}`}>{label}</Label>
      <Input
        id={`register-${key}`}
        name={key}
        value={fields[key]}
        onChange={(e) => update(key, e.target.value)}
        aria-invalid={Boolean(errors[key])}
        aria-describedby={`register-${key}-note`}
        {...props}
      />
      {errors[key] ? (
        <span className="field-error" id={`register-${key}-note`}>
          {messages[key]}
        </span>
      ) : (
        hint && (
          <span className="field-hint" id={`register-${key}-note`}>
            {hint}
          </span>
        )
      )}
    </div>
  );

  return (
    <div className="container page-section auth-page">
      <PageHeader eyebrow={t.auth.eyebrow} title={t.auth.registerTitle}>
        <p>{t.auth.registerIntro}</p>
      </PageHeader>
      <Card className="auth-card">
        <CardContent className="auth-content">
          {checkEmail ? (
            <SuccessNotice title={t.auth.checkEmail} />
          ) : (
            <form noValidate onSubmit={handleSubmit} aria-busy={submitting}>
              <fieldset disabled={submitting} className="checkout-fields">
                {input('fullName', t.auth.fullName, {
                  autoComplete: 'name',
                  maxLength: 80,
                })}
                {input('email', t.auth.email, {
                  type: 'email',
                  autoComplete: 'email',
                })}
                {input(
                  'password',
                  t.auth.password,
                  { type: 'password', autoComplete: 'new-password' },
                  t.auth.passwordHint,
                )}
                <Button
                  type="submit"
                  className="button button-dark form-submit"
                  disabled={submitting}
                >
                  {submitting ? t.auth.registering : t.auth.submitRegister}
                  {submitting ? (
                    <LoaderCircle className="spin size-4.5" />
                  ) : (
                    <ArrowUpRight className="size-4.5" />
                  )}
                </Button>
              </fieldset>
            </form>
          )}
          {error && <ErrorNotice>{error}</ErrorNotice>}
          <p className="auth-switch">
            {t.auth.haveAccount}{' '}
            <Link
              viewTransition
              to={`/login?redirect=${encodeURIComponent(redirect)}`}
            >
              {t.auth.login}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
