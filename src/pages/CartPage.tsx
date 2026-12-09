import { useRef, useState, type SubmitEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowUpRight, LoaderCircle, Trash2 } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import {
  ErrorNotice,
  LoadingRows,
  NotConfigured,
  PageHeader,
} from '../components/shop/Feedback';
import { QuantityStepper } from '../components/shop/QuantityStepper';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useCatalog } from '../hooks/useCatalog';
import { fill, useCopy } from '../hooks/useCopy';
import {
  FREE_SHIPPING_FROM,
  MAX_QUANTITY,
  PAYMENT_METHODS,
  errorKey,
  formatRupiah,
  shippingFor,
  validateCheckout,
  type CheckoutErrors,
  type CheckoutFields,
  type PaymentMethod,
  type Product,
} from '../lib/commerce';
import { productImage, scentClass } from '../lib/productMedia';
import { supabase } from '../lib/supabase';

type Line = {
  product: Product;
  quantity: number;
  problem: 'soldOut' | 'stock' | null;
};

export default function CartPage() {
  const { t } = useCopy();
  const cart = useCart();
  const catalog = useCatalog();
  const { loading, session, isAdmin } = useAuth();

  // Items an admin deactivated or deleted since they were added.
  const ready = catalog.status === 'ready';
  const activeIds = catalog.products.map((product) => product.id);
  const missing = ready
    ? cart.lines.filter((line) => !activeIds.includes(line.productId)).length
    : 0;

  const lines: Line[] = cart.lines.flatMap((line) => {
    const product = catalog.products.find((p) => p.id === line.productId);
    if (!product) return [];
    const problem =
      product.stock <= 0
        ? 'soldOut'
        : line.quantity > product.stock
          ? 'stock'
          : null;
    return [{ product, quantity: line.quantity, problem }];
  });
  const subtotal = lines.reduce(
    (sum, l) => sum + l.product.price * l.quantity,
    0,
  );
  const shipping = shippingFor(subtotal);

  if (!supabase)
    return (
      <div className="container page-section">
        <PageHeader eyebrow={t.cart.eyebrow} title={t.cart.title} />
        <NotConfigured />
      </div>
    );

  return (
    <div className="container page-section">
      <PageHeader eyebrow={t.cart.eyebrow} title={t.cart.title} />
      {missing > 0 && (
        <ErrorNotice
          action={{
            label: t.cart.removeUnavailable,
            onClick: () => cart.retain(activeIds),
          }}
        >
          {t.cart.unavailable}
        </ErrorNotice>
      )}
      {catalog.status === 'error' ? (
        <ErrorNotice onRetry={catalog.reload}>{t.common.loadError}</ErrorNotice>
      ) : catalog.status === 'loading' && cart.lines.length > 0 ? (
        <LoadingRows />
      ) : lines.length === 0 ? (
        <div className="empty-state">
          <p>{t.cart.empty}</p>
          <Link
            viewTransition
            to="/shop"
            className={buttonVariants({ className: 'button button-dark' })}
          >
            {t.cart.emptyCta}
            <ArrowUpRight className="size-4" />
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          <ul className="cart-lines">
            {lines.map(({ product, quantity, problem }) => (
              <li
                key={product.id}
                className={`cart-line ${scentClass(product)}`}
              >
                <img
                  src={productImage(product)}
                  alt=""
                  width="96"
                  height="96"
                />
                <div className="cart-line-copy">
                  <h2>{product.name}</h2>
                  <p>
                    {formatRupiah(product.price)} {t.cart.each}
                  </p>
                  {problem && (
                    <p className="field-error">
                      {problem === 'soldOut'
                        ? t.shop.soldOut
                        : fill(t.shop.lowStock, { count: product.stock })}
                    </p>
                  )}
                </div>
                <QuantityStepper
                  name={product.name}
                  value={quantity}
                  max={Math.min(product.stock, MAX_QUANTITY)}
                  onChange={(next) => cart.setQuantity(product.id, next)}
                />
                <strong className="cart-line-total">
                  {formatRupiah(product.price * quantity)}
                </strong>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="cart-remove"
                  aria-label={fill(t.cart.removeLabel, { name: product.name })}
                  onClick={() => cart.remove(product.id)}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
          <aside className="cart-aside">
            <Card className="summary-card">
              <CardContent className="summary-content">
                <h2 className="summary-title">{t.cart.summary}</h2>
                <dl className="summary-rows">
                  <div>
                    <dt>{t.cart.subtotal}</dt>
                    <dd>{formatRupiah(subtotal)}</dd>
                  </div>
                  <div>
                    <dt>{t.cart.shipping}</dt>
                    <dd>
                      {shipping === 0 ? t.cart.free : formatRupiah(shipping)}
                    </dd>
                  </div>
                  <Separator />
                  <div className="summary-total">
                    <dt>{t.cart.total}</dt>
                    <dd>{formatRupiah(subtotal + shipping)}</dd>
                  </div>
                </dl>
                {shipping > 0 && (
                  <p className="summary-hint">
                    {fill(t.cart.freeHint, {
                      amount: formatRupiah(FREE_SHIPPING_FROM),
                    })}
                  </p>
                )}
              </CardContent>
            </Card>
            {loading ? (
              <LoadingRows rows={2} />
            ) : session ? (
              <>
                {isAdmin && <p className="summary-hint">{t.cart.adminNote}</p>}
                <CheckoutForm
                  lines={lines}
                  blocked={lines.some((l) => l.problem)}
                  onStockChanged={catalog.reload}
                />
              </>
            ) : (
              <Card className="summary-card">
                <CardContent className="summary-content">
                  <h2 className="summary-title">{t.cart.loginTitle}</h2>
                  <p className="summary-hint">{t.cart.loginBody}</p>
                  <div className="auth-actions">
                    <Link
                      viewTransition
                      to="/login?redirect=%2Fcart"
                      className={buttonVariants({
                        className: 'button button-dark',
                      })}
                    >
                      {t.cart.loginCta}
                    </Link>
                    <Link
                      viewTransition
                      to="/register?redirect=%2Fcart"
                      className={buttonVariants({
                        variant: 'outline',
                        className: 'button button-light',
                      })}
                    >
                      {t.cart.registerCta}
                    </Link>
                  </div>
                </CardContent>
              </Card>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}

function CheckoutForm({
  lines,
  blocked,
  onStockChanged,
}: {
  lines: Line[];
  blocked: boolean;
  onStockChanged: () => void;
}) {
  const { t } = useCopy();
  const { profile } = useAuth();
  const cart = useCart();
  const navigate = useNavigate();
  const formRef = useRef<HTMLFormElement>(null);
  // Mounted after the profile has loaded, so it can prefill once.
  const [fields, setFields] = useState<CheckoutFields>(() => ({
    recipient_name: profile?.full_name ?? '',
    phone: profile?.phone ?? '',
    address: '',
    city: '',
    postal_code: '',
    notes: '',
    payment_method: 'bank_transfer',
  }));
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const update = (key: keyof CheckoutFields, value: string) => {
    setFields((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
    setServerError(null);
  };

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || !supabase) return;
    const found = validateCheckout(fields);
    setErrors(found);
    const firstInvalid = Object.keys(found)[0];
    if (firstInvalid) {
      formRef.current
        ?.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)
        ?.focus();
      return;
    }
    setSubmitting(true);
    setServerError(null);
    const { data, error } = await supabase.rpc('create_order', {
      items: lines.map((l) => ({
        product_id: l.product.id,
        quantity: l.quantity,
      })),
      shipping: fields,
    });
    setSubmitting(false);
    if (error || !data) {
      const key = errorKey(error);
      setServerError(fill(t.errors[key], { name: error?.details ?? '' }));
      if (key === 'out_of_stock' || key === 'product_unavailable')
        onStockChanged();
      return;
    }
    cart.clear();
    void navigate(`/account?order=${encodeURIComponent(data.order_number)}`, {
      viewTransition: true,
    });
  }

  const field = (
    key: Exclude<keyof CheckoutFields, 'payment_method'>,
    label: string,
    props: Record<string, unknown> = {},
  ) => (
    <div className="field">
      <Label htmlFor={`checkout-${key}`}>{label}</Label>
      <Input
        id={`checkout-${key}`}
        name={key}
        value={fields[key]}
        onChange={(e) => update(key, e.target.value)}
        aria-invalid={Boolean(errors[key])}
        aria-describedby={errors[key] ? `checkout-${key}-error` : undefined}
        {...props}
      />
      {errors[key] && (
        <span className="field-error" id={`checkout-${key}-error`}>
          {t.cart.invalid[key]}
        </span>
      )}
    </div>
  );

  return (
    <Card className="summary-card">
      <CardContent className="summary-content">
        <h2 className="summary-title">{t.cart.checkoutTitle}</h2>
        <form
          ref={formRef}
          noValidate
          onSubmit={handleSubmit}
          aria-busy={submitting}
        >
          <fieldset disabled={submitting} className="checkout-fields">
            {field('recipient_name', t.cart.recipient, {
              autoComplete: 'name',
              maxLength: 80,
            })}
            {field('phone', t.cart.phone, {
              type: 'tel',
              autoComplete: 'tel',
              inputMode: 'tel',
              maxLength: 20,
            })}
            <div className="field">
              <Label htmlFor="checkout-address">{t.cart.address}</Label>
              <Textarea
                id="checkout-address"
                name="address"
                rows={3}
                maxLength={300}
                autoComplete="street-address"
                value={fields.address}
                onChange={(e) => update('address', e.target.value)}
                aria-invalid={Boolean(errors.address)}
                aria-describedby={
                  errors.address ? 'checkout-address-error' : undefined
                }
              />
              {errors.address && (
                <span className="field-error" id="checkout-address-error">
                  {t.cart.invalid.address}
                </span>
              )}
            </div>
            <div className="form-row">
              {field('city', t.cart.city, {
                autoComplete: 'address-level2',
                maxLength: 80,
              })}
              {field('postal_code', t.cart.postal, {
                autoComplete: 'postal-code',
                inputMode: 'numeric',
                maxLength: 5,
              })}
            </div>
            <div className="field">
              <Label htmlFor="checkout-notes">
                {t.cart.notes} <span>{t.cart.optional}</span>
              </Label>
              <Textarea
                id="checkout-notes"
                name="notes"
                rows={2}
                maxLength={300}
                value={fields.notes}
                onChange={(e) => update('notes', e.target.value)}
              />
            </div>
            <div className="field">
              <span className="field-label" id="checkout-payment-label">
                {t.cart.payment}
              </span>
              <RadioGroup
                value={fields.payment_method}
                onValueChange={(value) =>
                  update('payment_method', value as PaymentMethod)
                }
                aria-labelledby="checkout-payment-label"
                className="payment-options"
              >
                {PAYMENT_METHODS.map((method) => (
                  <Label key={method} className="payment-option">
                    <RadioGroupItem value={method} />
                    <span>
                      <strong>{t.cart.methods[method]}</strong>
                      <small>{t.cart.methodHints[method]}</small>
                    </span>
                  </Label>
                ))}
              </RadioGroup>
            </div>
            <p className="privacy-note">{t.cart.simulated}</p>
            <Button
              type="submit"
              className="button button-dark form-submit"
              disabled={submitting || blocked}
            >
              {submitting ? t.cart.placing : t.cart.placeOrder}
              {submitting ? (
                <LoaderCircle className="spin size-4.5" />
              ) : (
                <ArrowUpRight className="size-4.5" />
              )}
            </Button>
          </fieldset>
        </form>
        {serverError && <ErrorNotice>{serverError}</ErrorNotice>}
      </CardContent>
    </Card>
  );
}
