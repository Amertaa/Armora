// Integration test for the commerce schema, RLS and RPCs.
// Needs the LOCAL stack with seed data:  npx supabase start && npx supabase db reset
// Run:  npm run test:db
// Uses the public local demo keys printed by `npx supabase status`; override with env vars.
import assert from 'node:assert/strict';
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL ?? 'http://127.0.0.1:54321';
const key =
  process.env.SUPABASE_PUBLISHABLE_KEY ??
  'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH';
if (!/^https?:\/\/(127\.0\.0\.1|localhost)/.test(url))
  throw new Error('test:db only runs against a local Supabase stack.');

const client = () =>
  createClient(url, key, { auth: { persistSession: false } });
const results = [];
async function test(name, fn) {
  try {
    await fn();
    results.push(`  ok  ${name}`);
  } catch (error) {
    results.push(`  FAIL ${name}\n       ${error.message}`);
  }
}
async function signIn(email, password = 'armora123') {
  const c = client();
  const { error } = await c.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return c;
}
async function signUp(fullName) {
  const c = client();
  const email = `test-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@armora.test`;
  const { data, error } = await c.auth.signUp({
    email,
    password: 'armora123',
    options: { data: { full_name: fullName, role: 'admin' } }, // role must be ignored
  });
  if (error) throw error;
  assert.ok(data.session, 'local stack should not require email confirmation');
  return { c, user: data.user };
}
const shipping = {
  recipient_name: 'Test Customer',
  phone: '081234567890',
  address: 'Jl. Contoh No. 1',
  city: 'Balikpapan',
  postal_code: '76114',
  notes: '',
  payment_method: 'bank_transfer',
};

const anon = client();
const admin = await signIn('admin@armora.test');
const { c: alice, user: aliceUser } = await signUp('Alice Test');
const { c: bob } = await signUp('Bob Test');
const { data: products } = await anon
  .from('products')
  .select('id, slug, price, stock')
  .order('sort_order');
const bySlug = Object.fromEntries(products.map((p) => [p.slug, p]));
const stockOf = async (slug) =>
  (await admin.from('products').select('stock').eq('slug', slug).single()).data
    .stock;

await test('guest reads the active catalog (8 products, 3 scents)', async () => {
  assert.equal(products.length, 8);
  const { data: scents } = await anon.from('scents').select('id');
  assert.equal(scents.length, 3);
});
await test('guest cannot read orders or call create_order', async () => {
  const { error } = await anon.from('orders').select('id');
  assert.equal(error?.code, '42501');
  const rpc = await anon.rpc('create_order', { items: [], shipping });
  assert.ok(rpc.error, 'anon RPC must fail');
});
await test('sign-up creates a customer profile (metadata role ignored)', async () => {
  const { data } = await alice
    .from('profiles')
    .select('full_name, role, email')
    .eq('id', aliceUser.id)
    .single();
  assert.equal(data.full_name, 'Alice Test');
  assert.equal(data.role, 'customer');
  assert.equal(data.email, aliceUser.email);
});
await test('customer can edit name but cannot promote themselves', async () => {
  const ok = await alice
    .from('profiles')
    .update({ full_name: 'Alice T.' })
    .eq('id', aliceUser.id);
  assert.equal(ok.error, null);
  const bad = await alice
    .from('profiles')
    .update({ role: 'admin' })
    .eq('id', aliceUser.id);
  assert.equal(bad.error?.code, '42501');
});
await test('customer cannot change prices or add products', async () => {
  const before = bySlug['refill-canopy'].price;
  await alice.from('products').update({ price: 1 }).eq('slug', 'refill-canopy');
  const after = (
    await anon
      .from('products')
      .select('price')
      .eq('slug', 'refill-canopy')
      .single()
  ).data.price;
  assert.equal(after, before);
  const ins = await alice
    .from('products')
    .insert({ slug: 'hack', format: 'refill', name: 'Hack', price: 1 });
  assert.ok(ins.error);
});

let aliceOrder;
await test('create_order prices from the DB, merges lines, decrements stock', async () => {
  const kit = bySlug['starter-kit-canopy'];
  const refill = bySlug['refill-concrete'];
  const kitStock = await stockOf(kit.slug);
  const { data, error } = await alice.rpc('create_order', {
    items: [
      { product_id: kit.id, quantity: 1, price: 1 }, // client price is ignored
      { product_id: refill.id, quantity: 1 },
      { product_id: kit.id, quantity: 1 },
    ],
    shipping,
  });
  assert.equal(error, null, error?.message);
  aliceOrder = data;
  assert.match(data.order_number, /^ARM-\d{6}-[0-9A-F]{6}$/);
  assert.equal(data.status, 'pending');
  assert.equal(data.subtotal, kit.price * 2 + refill.price);
  assert.equal(data.shipping_fee, data.subtotal >= 300000 ? 0 : 15000);
  assert.equal(data.total, data.subtotal + data.shipping_fee);
  assert.equal(await stockOf(kit.slug), kitStock - 2);
  const { data: items } = await alice
    .from('order_items')
    .select('product_name, quantity, unit_price, line_total')
    .eq('order_id', data.id)
    .order('id');
  assert.equal(items.length, 2);
  assert.deepEqual(
    items.map((i) => i.quantity),
    [2, 1],
  );
});
await test('small orders pay the flat Rp15.000 shipping fee', async () => {
  const { data, error } = await alice.rpc('create_order', {
    items: [{ product_id: bySlug['refill-canopy'].id, quantity: 1 }],
    shipping: { ...shipping, payment_method: 'cod' },
  });
  assert.equal(error, null, error?.message);
  assert.equal(data.shipping_fee, 15000);
});
await test('out-of-stock order fails atomically', async () => {
  const slug = 'case-only';
  const original = await stockOf(slug);
  await admin.from('products').update({ stock: 2 }).eq('slug', slug);
  const refillStock = await stockOf('refill-afterglow');
  const { count: before } = await alice
    .from('orders')
    .select('id', { count: 'exact', head: true });
  const { error } = await alice.rpc('create_order', {
    items: [
      { product_id: bySlug['refill-afterglow'].id, quantity: 1 },
      { product_id: bySlug[slug].id, quantity: 3 },
    ],
    shipping,
  });
  assert.equal(error?.message, 'out_of_stock');
  assert.equal(error?.details, 'Case Only');
  const { count: after } = await alice
    .from('orders')
    .select('id', { count: 'exact', head: true });
  assert.equal(after, before, 'no partial order');
  assert.equal(await stockOf(slug), 2);
  assert.equal(
    await stockOf('refill-afterglow'),
    refillStock,
    'earlier line rolled back',
  );
  await admin.from('products').update({ stock: original }).eq('slug', slug);
});
await test('invalid shipping data is rejected', async () => {
  const { error } = await alice.rpc('create_order', {
    items: [{ product_id: bySlug['refill-canopy'].id, quantity: 1 }],
    shipping: { ...shipping, postal_code: '12' },
  });
  assert.equal(error?.code, '23514');
});
await test('customers only see their own orders', async () => {
  const { data } = await bob.from('orders').select('id');
  assert.equal(data.length, 0);
  const { data: items } = await bob
    .from('order_items')
    .select('id')
    .eq('order_id', aliceOrder.id);
  assert.equal(items.length, 0);
});
await test('customer cannot change order status directly', async () => {
  await alice
    .from('orders')
    .update({ status: 'completed' })
    .eq('id', aliceOrder.id);
  const { data } = await alice
    .from('orders')
    .select('status')
    .eq('id', aliceOrder.id)
    .single();
  assert.equal(data.status, 'pending');
});
await test('cancel_my_order cancels a pending order and restores stock', async () => {
  const stock = await stockOf('starter-kit-canopy');
  const other = await bob.rpc('cancel_my_order', {
    target_order_id: aliceOrder.id,
  });
  assert.equal(other.error?.message, 'order_not_cancellable');
  const { data, error } = await alice.rpc('cancel_my_order', {
    target_order_id: aliceOrder.id,
  });
  assert.equal(error, null, error?.message);
  assert.equal(data.status, 'cancelled');
  assert.equal(await stockOf('starter-kit-canopy'), stock + 2);
  const again = await alice.rpc('cancel_my_order', {
    target_order_id: aliceOrder.id,
  });
  assert.equal(again.error?.message, 'order_not_cancellable');
});
await test('admin sees every order with the customer profile', async () => {
  const { data, error } = await admin
    .from('orders')
    .select('id, order_number, profiles(full_name, email), order_items(id)');
  assert.equal(error, null, error?.message);
  assert.ok(data.length >= 2);
  assert.ok(data.some((o) => o.profiles?.email === aliceUser.email));
});
await test('admin moves an order through statuses; final states lock', async () => {
  const { data: order } = await alice.rpc('create_order', {
    items: [{ product_id: bySlug['refill-canopy'].id, quantity: 1 }],
    shipping,
  });
  for (const status of ['paid', 'processing', 'shipped', 'completed']) {
    const { error } = await admin
      .from('orders')
      .update({ status })
      .eq('id', order.id);
    assert.equal(error, null, `${status}: ${error?.message}`);
  }
  const locked = await admin
    .from('orders')
    .update({ status: 'cancelled' })
    .eq('id', order.id);
  assert.equal(locked.error?.message, 'order_locked');
});
await test('admin edits products; inactive items are hidden from shoppers', async () => {
  const slug = 'discovery-set';
  const { error } = await admin
    .from('products')
    .update({ price: 135000, is_active: false })
    .eq('slug', slug);
  assert.equal(error, null, error?.message);
  const guest = await anon.from('products').select('id').eq('slug', slug);
  assert.equal(guest.data.length, 0);
  const own = await admin
    .from('products')
    .select('price')
    .eq('slug', slug)
    .single();
  assert.equal(own.data.price, 135000);
  const blocked = await alice.rpc('create_order', {
    items: [{ product_id: bySlug[slug].id, quantity: 1 }],
    shipping,
  });
  assert.equal(blocked.error?.message, 'product_unavailable');
  await admin
    .from('products')
    .update({ price: 129000, is_active: true })
    .eq('slug', slug);
});
await test('admin adds a product', async () => {
  const slug = `test-${Date.now()}`;
  const { data, error } = await admin
    .from('products')
    .insert({
      slug,
      format: 'case_only',
      name: 'Test Case',
      price: 50000,
      stock: 3,
      is_active: false,
    })
    .select('id, slug')
    .single();
  assert.equal(error, null, error?.message);
  assert.equal(data.slug, slug);
});

console.log(results.join('\n'));
const failed = results.filter((r) => r.includes('FAIL')).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
if (failed) process.exit(1);
