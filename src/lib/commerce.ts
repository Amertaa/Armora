import type { Database } from './database.types';

type PublicSchema = Database['public'];
export type Product = PublicSchema['Tables']['products']['Row'];
export type Scent = PublicSchema['Tables']['scents']['Row'];
export type Profile = PublicSchema['Tables']['profiles']['Row'];
export type Order = PublicSchema['Tables']['orders']['Row'];
export type OrderItem = PublicSchema['Tables']['order_items']['Row'];
export type OrderStatus = PublicSchema['Enums']['order_status'];
export type ProductFormat = PublicSchema['Enums']['product_format'];
export type PaymentMethod = PublicSchema['Enums']['payment_method'];

export const ORDER_STATUSES: readonly OrderStatus[] = [
  'pending',
  'paid',
  'processing',
  'shipped',
  'completed',
  'cancelled',
];
export const FINAL_STATUSES: readonly OrderStatus[] = [
  'completed',
  'cancelled',
];
export const PAID_STATUSES: readonly OrderStatus[] = [
  'paid',
  'processing',
  'shipped',
  'completed',
];
export const PRODUCT_FORMATS: readonly ProductFormat[] = [
  'starter_kit',
  'refill',
  'case_only',
  'discovery_set',
];
export const PAYMENT_METHODS: readonly PaymentMethod[] = [
  'bank_transfer',
  'cod',
];

/** Per product, per order. Mirrors the check in public.create_order. */
export const MAX_QUANTITY = 20;
export const LOW_STOCK = 5;

// Mirrors public.create_order in supabase/migrations/*_commerce_schema.sql.
// The database is the source of truth; this is only the cart estimate.
export const SHIPPING_FEE = 15000;
export const FREE_SHIPPING_FROM = 300000;
export function shippingFor(subtotal: number) {
  return subtotal === 0 || subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;
}

const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});
export function formatRupiah(amount: number) {
  return rupiah.format(amount);
}
export function formatDate(iso: string, language: 'id' | 'en') {
  return new Intl.DateTimeFormat(language === 'id' ? 'id-ID' : 'en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso));
}

export type CheckoutFields = {
  recipient_name: string;
  phone: string;
  address: string;
  city: string;
  postal_code: string;
  notes: string;
  payment_method: PaymentMethod;
};
export type CheckoutErrors = Partial<Record<keyof CheckoutFields, true>>;

/** Same rules as the CHECK constraints on public.orders. */
export function validateCheckout(fields: CheckoutFields): CheckoutErrors {
  const errors: CheckoutErrors = {};
  const length = (value: string) => value.trim().length;
  if (length(fields.recipient_name) < 2 || length(fields.recipient_name) > 80)
    errors.recipient_name = true;
  if (!/^[0-9+() -]{6,20}$/.test(fields.phone.trim())) errors.phone = true;
  if (length(fields.address) < 5 || length(fields.address) > 300)
    errors.address = true;
  if (length(fields.city) < 2 || length(fields.city) > 80) errors.city = true;
  if (!/^[0-9]{5}$/.test(fields.postal_code.trim())) errors.postal_code = true;
  if (length(fields.notes) > 300) errors.notes = true;
  if (!PAYMENT_METHODS.includes(fields.payment_method))
    errors.payment_method = true;
  return errors;
}

/** Only same-site paths, so ?redirect= cannot send people elsewhere. */
export function safeRedirect(value: string | null, fallback: string) {
  return value && value.startsWith('/') && !value.startsWith('//')
    ? value
    : fallback;
}

export type ErrorKey =
  | 'out_of_stock'
  | 'product_unavailable'
  | 'invalid_cart'
  | 'invalid_quantity'
  | 'not_authenticated'
  | 'order_not_cancellable'
  | 'order_locked'
  | 'check'
  | 'permission'
  | 'duplicate'
  | 'generic';

/** Maps Supabase/PostgREST errors (and our RPC codes) to a copy key. */
export function errorKey(
  error: { message?: string; code?: string } | null,
): ErrorKey {
  if (!error) return 'generic';
  const known: ErrorKey[] = [
    'out_of_stock',
    'product_unavailable',
    'invalid_cart',
    'invalid_quantity',
    'not_authenticated',
    'order_not_cancellable',
    'order_locked',
  ];
  const fromMessage = known.find((key) => key === error.message);
  if (fromMessage) return fromMessage;
  if (error.code === '23514' || error.code === '22P02') return 'check';
  if (error.code === '23505') return 'duplicate';
  if (error.code === '42501') return 'permission';
  return 'generic';
}
