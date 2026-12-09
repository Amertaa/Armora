import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ArrowUpRight, LayoutDashboard, LogOut } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  ErrorNotice,
  LoadingRows,
  PageHeader,
  StatusBadge,
  SuccessNotice,
} from '../components/shop/Feedback';
import { useAuth } from '../context/AuthContext';
import { fill, useCopy } from '../hooks/useCopy';
import {
  errorKey,
  formatDate,
  formatRupiah,
  type Order,
  type OrderItem,
} from '../lib/commerce';
import { supabase } from '../lib/supabase';

type OrderWithItems = Order & { order_items: OrderItem[] };

export default function AccountPage() {
  const { t } = useCopy();
  const { session, profile, isAdmin, signOut } = useAuth();
  const [params] = useSearchParams();
  const placed = params.get('order');
  const userId = session?.user.id;
  const [orders, setOrders] = useState<OrderWithItems[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [version, setVersion] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase || !userId) return;
    let active = true;
    void supabase
      .from('orders')
      .select('*, order_items(*)')
      // Admins can read every order through RLS; this page shows only theirs.
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        setLoadFailed(Boolean(error));
        setOrders(data ?? []);
      });
    return () => {
      active = false;
    };
  }, [userId, version]);

  async function cancel(order: Order) {
    if (!supabase) return;
    setActionError(null);
    const { data, error } = await supabase.rpc('cancel_my_order', {
      target_order_id: order.id,
    });
    if (error || !data) {
      setActionError(t.errors[errorKey(error)]);
      return;
    }
    setOrders(
      (current) =>
        current?.map((o) => (o.id === data.id ? { ...o, ...data } : o)) ??
        current,
    );
    setNotice(fill(t.account.cancelled, { number: data.order_number }));
  }

  const name = profile?.full_name || session?.user.email || '';

  return (
    <div className="container page-section">
      <PageHeader
        eyebrow={t.account.eyebrow}
        title={fill(t.account.greeting, { name })}
      >
        <p>{session?.user.email}</p>
        <div className="account-actions">
          {isAdmin && (
            <Link
              viewTransition
              to="/admin"
              className={buttonVariants({
                variant: 'outline',
                className: 'button button-light',
              })}
            >
              <LayoutDashboard className="size-4" />
              {t.account.adminLink}
            </Link>
          )}
          <Button
            variant="outline"
            className="button button-light"
            onClick={() => void signOut()}
          >
            <LogOut className="size-4" />
            {t.account.signOut}
          </Button>
        </div>
      </PageHeader>

      {placed && (
        <SuccessNotice title={fill(t.account.orderPlaced, { number: placed })}>
          {t.account.orderPlacedBody}
        </SuccessNotice>
      )}
      {notice && <SuccessNotice title={notice} />}
      {actionError && <ErrorNotice>{actionError}</ErrorNotice>}

      <h2 className="section-heading">{t.account.ordersTitle}</h2>
      {loadFailed ? (
        <ErrorNotice
          onRetry={() => {
            setOrders(null);
            setVersion((v) => v + 1);
          }}
        >
          {t.common.loadError}
        </ErrorNotice>
      ) : orders === null ? (
        <LoadingRows />
      ) : orders.length === 0 ? (
        <div className="empty-state">
          <p>{t.account.noOrders}</p>
          <Link
            viewTransition
            to="/shop"
            className={buttonVariants({ className: 'button button-dark' })}
          >
            {t.account.shopCta}
            <ArrowUpRight className="size-4" />
          </Link>
        </div>
      ) : (
        <ul className="order-list">
          {orders.map((order) => (
            <li key={order.id}>
              <OrderCard
                order={order}
                highlighted={order.order_number === placed}
                onCancel={() => cancel(order)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function OrderCard({
  order,
  highlighted,
  onCancel,
}: {
  order: OrderWithItems;
  highlighted: boolean;
  onCancel: () => Promise<void>;
}) {
  const { t, language } = useCopy();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const count = order.order_items.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <Card
      render={<article />}
      className={`order-card ${highlighted ? 'is-new' : ''}`}
      aria-labelledby={`order-${order.id}`}
    >
      <CardContent className="order-content">
        <header className="order-head">
          <div>
            <h3 id={`order-${order.id}`}>{order.order_number}</h3>
            <p>
              {formatDate(order.created_at, language)} ·{' '}
              {fill(t.account.items, { count })}
            </p>
          </div>
          <StatusBadge status={order.status} />
        </header>
        <ul className="order-items">
          {order.order_items.map((item) => (
            <li key={item.id}>
              <span>
                {item.product_name} × {item.quantity}
              </span>
              <span>
                {formatRupiah(
                  item.line_total ?? item.unit_price * item.quantity,
                )}
              </span>
            </li>
          ))}
        </ul>
        <dl className="order-summary">
          <div>
            <dt>{t.cart.subtotal}</dt>
            <dd>{formatRupiah(order.subtotal)}</dd>
          </div>
          <div>
            <dt>{t.cart.shipping}</dt>
            <dd>
              {order.shipping_fee === 0
                ? t.cart.free
                : formatRupiah(order.shipping_fee)}
            </dd>
          </div>
          <div className="summary-total">
            <dt>{t.cart.total}</dt>
            <dd>
              {formatRupiah(order.total ?? order.subtotal + order.shipping_fee)}
            </dd>
          </div>
        </dl>
        <div className="order-foot">
          <p>
            <span className="tiny-label">{t.account.shipTo}</span>
            {order.recipient_name}, {order.address}, {order.city}{' '}
            {order.postal_code}
          </p>
          <p>
            <span className="tiny-label">{t.account.payment}</span>
            {t.cart.methods[order.payment_method]}
          </p>
          {order.status === 'pending' && (
            <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
              <AlertDialogTrigger
                render={
                  <Button
                    variant="outline"
                    className="button button-light order-cancel"
                  />
                }
              >
                {t.account.cancel}
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    {fill(t.account.cancelTitle, {
                      number: order.order_number,
                    })}
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    {t.account.cancelBody}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t.account.keep}</AlertDialogCancel>
                  <AlertDialogAction
                    variant="destructive"
                    onClick={() => {
                      setConfirmOpen(false);
                      void onCancel();
                    }}
                  >
                    {t.account.cancelConfirm}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
