import assert from 'node:assert/strict';
import test from 'node:test';
import {
  errorKey,
  safeRedirect,
  shippingFor,
  validateCheckout,
  type CheckoutFields,
} from '../src/lib/commerce.ts';

const valid: CheckoutFields = {
  recipient_name: 'Test Customer',
  phone: '0812 3456 7890',
  address: 'Jl. Contoh No. 1',
  city: 'Balikpapan',
  postal_code: '76114',
  notes: '',
  payment_method: 'bank_transfer',
};

test('valid checkout details pass', () => {
  assert.deepEqual(validateCheckout(valid), {});
});

test('checkout rules mirror the orders CHECK constraints', () => {
  const errors = validateCheckout({
    ...valid,
    recipient_name: ' A ',
    phone: 'call me',
    address: 'Jl.',
    city: '',
    postal_code: '7611',
    notes: 'x'.repeat(301),
  });
  assert.deepEqual(Object.keys(errors).sort(), [
    'address',
    'city',
    'notes',
    'phone',
    'postal_code',
    'recipient_name',
  ]);
});

test('shipping estimate matches create_order', () => {
  assert.equal(shippingFor(0), 0);
  assert.equal(shippingFor(79000), 15000);
  assert.equal(shippingFor(299999), 15000);
  assert.equal(shippingFor(300000), 0);
});

test('redirects stay on this site', () => {
  assert.equal(safeRedirect('/cart', '/account'), '/cart');
  assert.equal(safeRedirect('//evil.example', '/account'), '/account');
  assert.equal(safeRedirect('https://evil.example', '/account'), '/account');
  assert.equal(safeRedirect(null, '/account'), '/account');
});

test('database errors map to friendly copy keys', () => {
  assert.equal(
    errorKey({ message: 'out_of_stock', code: 'P0001' }),
    'out_of_stock',
  );
  assert.equal(
    errorKey({ message: 'new row violates check', code: '23514' }),
    'check',
  );
  assert.equal(
    errorKey({ message: 'duplicate key', code: '23505' }),
    'duplicate',
  );
  assert.equal(
    errorKey({ message: 'permission denied', code: '42501' }),
    'permission',
  );
  assert.equal(errorKey(null), 'generic');
});
