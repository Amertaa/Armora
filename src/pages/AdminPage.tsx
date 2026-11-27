import { useEffect, useState, type SubmitEvent } from 'react';
import { Eye, LoaderCircle, Plus, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  NativeSelect,
  NativeSelectOption,
} from '@/components/ui/native-select';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import {
  ErrorNotice,
  LoadingRows,
  PageHeader,
  StatusBadge,
  SuccessNotice,
} from '../components/shop/Feedback';
import { useCatalog } from '../hooks/useCatalog';
import { fill, useCopy } from '../hooks/useCopy';
import {
  FINAL_STATUSES,
  LOW_STOCK,
  ORDER_STATUSES,
  PAID_STATUSES,
  PRODUCT_FORMATS,
  errorKey,
  formatDate,
  formatRupiah,
  type Order,
  type OrderItem,
  type OrderStatus,
  type Product,
  type ProductFormat,
  type Scent,
} from '../lib/commerce';
import { supabase } from '../lib/supabase';

type AdminOrder = Order & {
  order_items: OrderItem[];
  profiles: { full_name: string; email: string | null } | null;
};
type Feedback = { kind: 'success' | 'error'; text: string } | null;

const ORDER_SELECT = '*, order_items(*), profiles(full_name, email)';

export default function AdminPage() {
  const { t } = useCopy();
  const catalog = useCatalog({ includeInactive: true });
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);
  const [ordersFailed, setOrdersFailed] = useState(false);
  const [version, setVersion] = useState(0);
  const [feedback, setFeedback] = useState<Feedback>(null);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void supabase
      .from('orders')
      .select(ORDER_SELECT)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (!active) return;
        setOrdersFailed(Boolean(error));
        setOrders((data as AdminOrder[] | null) ?? []);
      });
    return () => {
      active = false;
    };
  }, [version]);

  const allOrders = orders ?? [];
  const revenue = allOrders
    .filter((order) => PAID_STATUSES.includes(order.status))
    .reduce((sum, order) => sum + (order.total ?? 0), 0);
  const lowStock = catalog.products.filter(
    (product) => product.is_active && product.stock <= LOW_STOCK,
  ).length;
  const stats = [
    { label: t.admin.stats.orders, value: String(allOrders.length) },
    {
      label: t.admin.stats.pending,
      value: String(allOrders.filter((o) => o.status === 'pending').length),
    },
    {
      label: t.admin.stats.revenue,
      value: formatRupiah(revenue),
      hint: t.admin.revenueHint,
    },
    {
      label: t.admin.stats.lowStock,
      value: String(lowStock),
      hint: fill(t.admin.lowStockHint, { count: lowStock, limit: LOW_STOCK }),
    },
  ];

  return (
    <div className="container page-section">
      <PageHeader eyebrow={t.admin.eyebrow} title={t.admin.title} />
      <dl className="admin-stats">
        {stats.map((stat) => (
          <Card key={stat.label} className="stat-card">
            <CardContent className="stat-content">
              <dt>{stat.label}</dt>
              <dd>{orders === null ? '–' : stat.value}</dd>
              {stat.hint && <p>{stat.hint}</p>}
            </CardContent>
          </Card>
        ))}
      </dl>

      <div aria-live="polite">
        {feedback?.kind === 'success' && (
          <SuccessNotice title={feedback.text} />
        )}
        {feedback?.kind === 'error' && (
          <ErrorNotice>{feedback.text}</ErrorNotice>
        )}
      </div>

      <Tabs defaultValue="orders" className="admin-tabs">
        <TabsList className="admin-tab-list">
          <TabsTrigger value="orders">{t.admin.tabs.orders}</TabsTrigger>
          <TabsTrigger value="products">{t.admin.tabs.products}</TabsTrigger>
        </TabsList>
        <TabsContent value="orders">
          {ordersFailed ? (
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
          ) : (
            <OrdersPanel
              orders={orders}
              onSaved={(saved, previous) => {
                setOrders(
                  (current) =>
                    current?.map((o) => (o.id === saved.id ? saved : o)) ??
                    current,
                );
                setFeedback({
                  kind: 'success',
                  text: fill(t.admin.statusUpdated, {
                    number: saved.order_number,
                  }),
                });
                // Cancelling returns stock in the database; refresh the catalog.
                if (saved.status === 'cancelled' && previous !== 'cancelled')
                  catalog.reload();
              }}
              onError={(text) => setFeedback({ kind: 'error', text })}
            />
          )}
        </TabsContent>
        <TabsContent value="products">
          {catalog.status === 'error' ? (
            <ErrorNotice onRetry={catalog.reload}>
              {t.common.loadError}
            </ErrorNotice>
          ) : catalog.status === 'loading' ? (
            <LoadingRows />
          ) : (
            <ProductsPanel
              products={catalog.products}
              scents={catalog.scents}
              onSaved={(product, created) => {
                catalog.upsertProduct(product);
                setFeedback({
                  kind: 'success',
                  text: fill(created ? t.admin.created : t.admin.productSaved, {
                    name: product.name,
                  }),
                });
              }}
              onError={(text) => setFeedback({ kind: 'error', text })}
            />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function OrdersPanel({
  orders,
  onSaved,
  onError,
}: {
  orders: AdminOrder[];
  onSaved: (order: AdminOrder, previous: OrderStatus) => void;
  onError: (text: string) => void;
}) {
  const { t, language } = useCopy();
  const [filter, setFilter] = useState<OrderStatus | 'all'>('all');
  const [savingId, setSavingId] = useState<number | null>(null);
  const visible =
    filter === 'all' ? orders : orders.filter((o) => o.status === filter);

  async function changeStatus(order: AdminOrder, status: OrderStatus) {
    if (!supabase || status === order.status) return;
    setSavingId(order.id);
    const { data, error } = await supabase
      .from('orders')
      .update({ status })
      .eq('id', order.id)
      .select(ORDER_SELECT)
      .single();
    setSavingId(null);
    if (error || !data) onError(t.errors[errorKey(error)]);
    else onSaved(data as AdminOrder, order.status);
  }

  return (
    <>
      <div className="admin-toolbar">
        <Label htmlFor="order-filter">{t.admin.filterLabel}</Label>
        <NativeSelect
          id="order-filter"
          value={filter}
          onChange={(e) => setFilter(e.target.value as OrderStatus | 'all')}
        >
          <NativeSelectOption value="all">
            {t.admin.filterAll}
          </NativeSelectOption>
          {ORDER_STATUSES.map((status) => (
            <NativeSelectOption key={status} value={status}>
              {t.status[status]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      {visible.length === 0 ? (
        <p className="empty-note">{t.admin.noOrders}</p>
      ) : (
        <Table className="admin-table">
          <TableHeader>
            <TableRow>
              <TableHead>{t.admin.columns.order}</TableHead>
              <TableHead>{t.admin.columns.customer}</TableHead>
              <TableHead className="num">{t.admin.columns.items}</TableHead>
              <TableHead className="num">{t.admin.columns.total}</TableHead>
              <TableHead>{t.admin.columns.status}</TableHead>
              <TableHead>
                <span className="sr-only">{t.admin.detail}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((order) => {
              const final = FINAL_STATUSES.includes(order.status);
              const items = order.order_items.reduce(
                (sum, i) => sum + i.quantity,
                0,
              );
              return (
                <TableRow key={order.id}>
                  <TableCell>
                    <strong>{order.order_number}</strong>
                    <small>{formatDate(order.created_at, language)}</small>
                  </TableCell>
                  <TableCell>
                    {order.profiles?.full_name || order.recipient_name}
                    <small>{order.profiles?.email}</small>
                  </TableCell>
                  <TableCell className="num">{items}</TableCell>
                  <TableCell className="num">
                    {formatRupiah(order.total ?? 0)}
                  </TableCell>
                  <TableCell>
                    <div className="status-cell">
                      <NativeSelect
                        size="sm"
                        aria-label={fill(t.admin.statusLabel, {
                          number: order.order_number,
                        })}
                        title={final ? t.admin.final : undefined}
                        value={order.status}
                        disabled={final || savingId === order.id}
                        onChange={(e) =>
                          void changeStatus(
                            order,
                            e.target.value as OrderStatus,
                          )
                        }
                      >
                        {ORDER_STATUSES.map((status) => (
                          <NativeSelectOption key={status} value={status}>
                            {t.status[status]}
                          </NativeSelectOption>
                        ))}
                      </NativeSelect>
                      {savingId === order.id && (
                        <LoaderCircle
                          className="spin size-4"
                          aria-label={t.common.saving}
                        />
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <OrderDetail order={order} />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </>
  );
}

function OrderDetail({ order }: { order: AdminOrder }) {
  const { t, language } = useCopy();
  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            variant="ghost"
            size="sm"
            aria-label={fill(t.admin.detailLabel, {
              number: order.order_number,
            })}
          />
        }
      >
        <Eye />
        {t.admin.detail}
      </DialogTrigger>
      <DialogContent className="order-dialog">
        <DialogHeader>
          <DialogTitle className="order-dialog-title">
            {order.order_number}
          </DialogTitle>
        </DialogHeader>
        <div className="order-dialog-body">
          <p className="order-dialog-meta">
            {formatDate(order.created_at, language)} ·{' '}
            <StatusBadge status={order.status} />
          </p>
          <h3 className="tiny-label">{t.admin.orderItems}</h3>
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
              <dd>{formatRupiah(order.total ?? 0)}</dd>
            </div>
          </dl>
          <h3 className="tiny-label">{t.admin.shipping}</h3>
          <p>
            {order.recipient_name} · {order.phone}
            <br />
            {order.address}, {order.city} {order.postal_code}
            <br />
            {t.cart.methods[order.payment_method]}
          </p>
          {order.notes && (
            <>
              <h3 className="tiny-label">{t.admin.notes}</h3>
              <p>{order.notes}</p>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ProductsPanel({
  products,
  scents,
  onSaved,
  onError,
}: {
  products: Product[];
  scents: Scent[];
  onSaved: (product: Product, created: boolean) => void;
  onError: (text: string) => void;
}) {
  const { t } = useCopy();
  return (
    <>
      <div className="admin-toolbar">
        <NewProductDialog scents={scents} onSaved={onSaved} onError={onError} />
      </div>
      <Table className="admin-table">
        <TableHeader>
          <TableRow>
            <TableHead>{t.admin.columns.product}</TableHead>
            <TableHead>{t.admin.columns.format}</TableHead>
            <TableHead>{t.admin.columns.price}</TableHead>
            <TableHead>{t.admin.columns.stock}</TableHead>
            <TableHead>{t.admin.columns.active}</TableHead>
            <TableHead>
              <span className="sr-only">{t.common.save}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.map((product) => (
            // Remount when the saved row changes so the draft resets.
            <ProductRow
              key={`${product.id}-${product.updated_at}`}
              product={product}
              onSaved={onSaved}
              onError={onError}
            />
          ))}
        </TableBody>
      </Table>
    </>
  );
}

const toWhole = (value: string) =>
  /^\d+$/.test(value.trim()) ? Number(value) : NaN;

function ProductRow({
  product,
  onSaved,
  onError,
}: {
  product: Product;
  onSaved: (product: Product, created: boolean) => void;
  onError: (text: string) => void;
}) {
  const { t } = useCopy();
  const [price, setPrice] = useState(String(product.price));
  const [stock, setStock] = useState(String(product.stock));
  const [active, setActive] = useState(product.is_active);
  const [saving, setSaving] = useState(false);
  const priceValue = toWhole(price);
  const stockValue = toWhole(stock);
  const valid =
    Number.isInteger(priceValue) &&
    priceValue <= 100_000_000 &&
    Number.isInteger(stockValue);
  const dirty =
    priceValue !== product.price ||
    stockValue !== product.stock ||
    active !== product.is_active;

  async function save() {
    if (!supabase || !valid) return;
    setSaving(true);
    const { data, error } = await supabase
      .from('products')
      .update({ price: priceValue, stock: stockValue, is_active: active })
      .eq('id', product.id)
      .select('*')
      .single();
    setSaving(false);
    if (error || !data) onError(t.errors[errorKey(error)]);
    else onSaved(data, false);
  }

  return (
    <TableRow className={product.is_active ? '' : 'is-inactive'}>
      <TableCell>
        <strong>{product.name}</strong>
        <small>{product.slug}</small>
      </TableCell>
      <TableCell>{t.shop.formats[product.format]}</TableCell>
      <TableCell>
        <Input
          className="admin-number"
          inputMode="numeric"
          aria-label={fill(t.admin.priceLabel, { name: product.name })}
          aria-invalid={
            !Number.isInteger(priceValue) || priceValue > 100_000_000
          }
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
      </TableCell>
      <TableCell>
        <Input
          className="admin-number admin-stock"
          inputMode="numeric"
          aria-label={fill(t.admin.stockLabel, { name: product.name })}
          aria-invalid={!Number.isInteger(stockValue)}
          value={stock}
          onChange={(e) => setStock(e.target.value)}
        />
      </TableCell>
      <TableCell>
        <Switch
          checked={active}
          onCheckedChange={setActive}
          aria-label={fill(t.admin.activeLabel, { name: product.name })}
        />
      </TableCell>
      <TableCell>
        <Button
          size="sm"
          className="admin-save"
          disabled={!dirty || !valid || saving}
          aria-label={fill(t.admin.saveLabel, { name: product.name })}
          title={dirty ? t.admin.unsaved : undefined}
          onClick={() => void save()}
        >
          {saving ? <LoaderCircle className="spin" /> : <Save />}
          {saving ? t.common.saving : t.common.save}
        </Button>
      </TableCell>
    </TableRow>
  );
}

const emptyProduct = {
  slug: '',
  name: '',
  format: 'refill' as ProductFormat,
  scent_id: '',
  price: '',
  stock: '0',
  description_id: '',
  description_en: '',
  is_active: true,
};

function NewProductDialog({
  scents,
  onSaved,
  onError,
}: {
  scents: Scent[];
  onSaved: (product: Product, created: boolean) => void;
  onError: (text: string) => void;
}) {
  const { t } = useCopy();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(emptyProduct);
  const [invalid, setInvalid] = useState(false);
  const [saving, setSaving] = useState(false);
  const update = (key: keyof typeof emptyProduct, value: string | boolean) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setInvalid(false);
  };

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || saving) return;
    const price = toWhole(draft.price);
    const stock = toWhole(draft.stock);
    const name = draft.name.trim();
    if (
      !/^[a-z0-9-]{2,60}$/.test(draft.slug) ||
      name.length < 2 ||
      name.length > 120 ||
      !Number.isInteger(price) ||
      price > 100_000_000 ||
      !Number.isInteger(stock)
    ) {
      setInvalid(true);
      return;
    }
    setSaving(true);
    const { data, error } = await supabase
      .from('products')
      .insert({
        slug: draft.slug,
        name,
        format: draft.format,
        scent_id: draft.scent_id || null,
        price,
        stock,
        description_id: draft.description_id.trim(),
        description_en: draft.description_en.trim(),
        is_active: draft.is_active,
        sort_order: 100,
      })
      .select('*')
      .single();
    setSaving(false);
    if (error || !data) {
      onError(t.errors[errorKey(error)]);
      return;
    }
    onSaved(data, true);
    setDraft(emptyProduct);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button className="button button-dark admin-add" />}
      >
        <Plus className="size-4" />
        {t.admin.addProduct}
      </DialogTrigger>
      <DialogContent className="product-dialog">
        <DialogHeader>
          <DialogTitle className="order-dialog-title">
            {t.admin.newProduct}
          </DialogTitle>
        </DialogHeader>
        <form noValidate onSubmit={handleSubmit} className="product-form">
          <fieldset disabled={saving} className="checkout-fields">
            <div className="field">
              <Label htmlFor="product-name">{t.admin.name}</Label>
              <Input
                id="product-name"
                maxLength={120}
                value={draft.name}
                onChange={(e) => update('name', e.target.value)}
              />
            </div>
            <div className="field">
              <Label htmlFor="product-slug">{t.admin.slug}</Label>
              <Input
                id="product-slug"
                maxLength={60}
                aria-describedby="product-slug-hint"
                value={draft.slug}
                onChange={(e) => update('slug', e.target.value.toLowerCase())}
              />
              <span className="field-hint" id="product-slug-hint">
                {t.admin.slugHint}
              </span>
            </div>
            <div className="form-row">
              <div className="field">
                <Label htmlFor="product-format">{t.admin.columns.format}</Label>
                <NativeSelect
                  id="product-format"
                  value={draft.format}
                  onChange={(e) => update('format', e.target.value)}
                >
                  {PRODUCT_FORMATS.map((format) => (
                    <NativeSelectOption key={format} value={format}>
                      {t.shop.formats[format]}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </div>
              <div className="field">
                <Label htmlFor="product-scent">{t.admin.scent}</Label>
                <NativeSelect
                  id="product-scent"
                  value={draft.scent_id}
                  onChange={(e) => update('scent_id', e.target.value)}
                >
                  <NativeSelectOption value="">
                    {t.admin.noScent}
                  </NativeSelectOption>
                  {scents.map((scent) => (
                    <NativeSelectOption key={scent.id} value={scent.id}>
                      {scent.name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </div>
            </div>
            <div className="form-row">
              <div className="field">
                <Label htmlFor="product-price">{t.admin.columns.price}</Label>
                <Input
                  id="product-price"
                  inputMode="numeric"
                  value={draft.price}
                  onChange={(e) => update('price', e.target.value)}
                />
              </div>
              <div className="field">
                <Label htmlFor="product-stock">{t.admin.columns.stock}</Label>
                <Input
                  id="product-stock"
                  inputMode="numeric"
                  value={draft.stock}
                  onChange={(e) => update('stock', e.target.value)}
                />
              </div>
            </div>
            <div className="field">
              <Label htmlFor="product-description-id">
                {t.admin.descriptionId}
              </Label>
              <Textarea
                id="product-description-id"
                rows={2}
                maxLength={500}
                value={draft.description_id}
                onChange={(e) => update('description_id', e.target.value)}
              />
            </div>
            <div className="field">
              <Label htmlFor="product-description-en">
                {t.admin.descriptionEn}
              </Label>
              <Textarea
                id="product-description-en"
                rows={2}
                maxLength={500}
                value={draft.description_en}
                onChange={(e) => update('description_en', e.target.value)}
              />
            </div>
            <Label className="switch-field">
              <Switch
                checked={draft.is_active}
                onCheckedChange={(checked) => update('is_active', checked)}
              />
              {t.admin.columns.active}
            </Label>
            {invalid && <p className="field-error">{t.admin.invalidProduct}</p>}
            <Button type="submit" className="button button-dark form-submit">
              {saving ? t.common.saving : t.admin.createProduct}
              {saving ? (
                <LoaderCircle className="spin size-4.5" />
              ) : (
                <Save className="size-4.5" />
              )}
            </Button>
          </fieldset>
        </form>
      </DialogContent>
    </Dialog>
  );
}
