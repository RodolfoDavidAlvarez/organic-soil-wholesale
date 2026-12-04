import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CheckoutPricingError,
  normalizeCatalogProductRow,
  priceCatalogCheckoutItems,
  resolveCatalogFormatPricing,
} from '../shared/catalogCheckoutPricing.js';
import { normalizeV5CheckoutItems, V8_CATALOG_PRICES } from '../shared/oswPricing.js';

// Same shape as the live products rows (string dollars, msrp on bag sizes).
const specialtyOptions = [
  { size: '9lb Bag', price: '$7.35', msrp: '$20.58', unit: 'per bag' },
  { size: 'Pallet (144 x 9lb)', price: '$1,058.40', unit: 'per pallet' },
  { size: '1CF Bag', price: '$12.45', msrp: '$24.90', unit: 'per bag' },
  { size: 'Tote', price: '$459.00', unit: 'per tote' },
];
const row = (id, name, overrides = {}) => ({
  id,
  name,
  display_title: name,
  is_catalog_enabled: true,
  is_pay_and_pickup_enabled: true,
  product_status: 'active',
  requires_quote: false,
  is_hidden: false,
  size_price_options: specialtyOptions,
  ...overrides,
});
const ROWS = [
  row(4000, 'SuperBooster', {
    size_price_options: [
      { size: '9lb Bag', price: '$12.48', msrp: '$24.95', unit: 'per bag' },
      { size: 'Pallet (144 x 9lb)', price: '$1,796.40', unit: 'per pallet' },
      { size: '1CF Bag', price: '$34.95', msrp: '$69.90', unit: 'per bag' },
      { size: 'Tote', price: '$2,581.80', unit: 'per tote' },
    ],
  }),
  row(103, "Cultivator's Rose Blend", { is_pay_and_pickup_enabled: false }),
  row(1002, 'Amazonian Dark Earth'),
  row(1003, 'Tee Top Divot Repair Blend'),
  row(1005, 'Artemis Root Boost Blend', { product_status: 'archived' }),
  row(1006, 'Bacchus Blend', { is_hidden: true }),
  row(1007, "Seriokai's Secret Blend", { requires_quote: true }),
  row(1008, 'Pomona Blend', { is_catalog_enabled: false }),
  row(1010, 'Oasis Blend', {
    size_price_options: [{ size: '1CF Bag', price: 24.9, isActive: false }, { size: 'Tote', price: 459 }],
  }),
];

function fakeLoader(rows = ROWS) {
  const calls = [];
  const loadProducts = async (ids) => {
    calls.push(ids);
    return rows.filter((r) => ids.includes(r.id));
  };
  return { loadProducts, calls };
}

const line = (productId, name, sizeOption, quantity = 1, price = 0.01) => ({
  productId, name, productName: name, sizeOption, format: sizeOption, quantity, price, unitPrice: price,
});

async function price(items, rows) {
  const warnings = [];
  const loader = fakeLoader(rows);
  const priced = await priceCatalogCheckoutItems(normalizeV5CheckoutItems(items), {
    loadProducts: loader.loadProducts,
    warn: (message) => warnings.push(message),
  });
  return { priced, warnings, calls: loader.calls };
}

async function rejects(items, pattern, status = 400) {
  await assert.rejects(price(items), (error) => {
    assert.ok(error instanceof CheckoutPricingError);
    assert.equal(error.status, status);
    assert.match(error.message, pattern);
    return true;
  });
}

test('tampered SuperBooster price is replaced with the V8 price and logged', async () => {
  const { priced, warnings } = await price([line(4000, 'SuperBooster', '1CF Bag', 3, 0.01)]);
  assert.equal(priced[0].price, 34.95);
  assert.equal(priced[0].unitPrice, 34.95);
  assert.equal(priced[0].listUnitPrice, 34.95);
  assert.equal(priced[0].discountPercent, 0);
  assert.equal(priced[0].quantity, 3);
  assert.equal(priced[0].sizeOption, '1CF Bag');
  assert.equal(Math.round(priced[0].price * 100), 3495, 'Stripe unit_amount');
  assert.equal(warnings.length, 1);
  assert.match(warnings[0], /SuperBooster 1CF Bag .*client 0\.01 -> server 34\.95/);
});

test('every V8 format of SuperBooster and the specialty blends matches V8_CATALOG_PRICES', async () => {
  for (const id of [4000, 1002]) {
    const name = ROWS.find((r) => r.id === id).name;
    for (const [format, expected] of Object.entries(V8_CATALOG_PRICES[id])) {
      const { priced } = await price([line(id, name, format, 1, 999999)]);
      assert.equal(priced[0].price, expected, `${id} ${format}`);
    }
  }
});

test('product page cart labels resolve to the same server prices', async () => {
  const cases = [
    ['9 lb Bag', 24.95, '9lb Bag'],
    ['40 lb Bag (1 cu ft)', 34.95, '1CF Bag'],
    ['Super Sack (~2,000 lb)', 1290.9, 'Tote'],
    ['Pallet of 9 lb Bags', 2874.24, 'Pallet (144 x 9lb)'],
    ['Pallet of 1CF Bags', 1398, 'Pallet (50 x 1CF)'],
  ];
  for (const [label, expected, format] of cases) {
    const { priced } = await price([line(4000, 'SuperBooster', label)]);
    assert.equal(priced[0].price, expected, label);
    assert.equal(priced[0].format, format, label);
  }
  const { priced } = await price([line(4000, 'SuperBooster', 'Pallet of 1CF Bags')]);
  assert.equal(priced[0].listUnitPrice, 1747.5);
  assert.equal(priced[0].discountPercent, 20);
  assert.equal(priced[0].unitsPerPallet, 50);
  assert.equal(priced[0].unit, 'per pallet');
});

test('a correct client price is accepted without a warning', async () => {
  const { priced, warnings } = await price([line(4000, 'SuperBooster', '1CF Bag', 1, 34.95)]);
  assert.equal(priced[0].price, 34.95);
  assert.deepEqual(warnings, []);
});

test('blends not on V8 charge the msrp the product page shows, not the half-price row', async () => {
  const { priced } = await price([line(1003, 'Tee Top Divot Repair Blend', '1CF Bag')]);
  assert.equal(priced[0].price, 24.9);
  const pallet = await price([line(1003, 'Tee Top Divot Repair Blend', 'Pallet of 9 lb Bags')]);
  assert.equal(pallet.priced[0].price, 2370.82);
});

test('client name and discount fields cannot change a catalog line', async () => {
  const tampered = { ...line(4000, 'Free Soil', 'Tote', 1, 1), listUnitPrice: 99999, savingsPerUnit: 99998, discountPercent: 99, unitsPerPallet: 1, unit: 'per pallet' };
  const { priced } = await price([tampered]);
  assert.equal(priced[0].name, 'SuperBooster');
  assert.equal(priced[0].price, 1290.9);
  assert.equal(priced[0].listUnitPrice, 1290.9);
  assert.equal(priced[0].savingsPerUnit, 0);
  assert.equal(priced[0].discountPercent, 0);
  assert.equal(priced[0].unitsPerPallet, null);
  assert.equal(priced[0].unit, 'per tote');
});

test('unknown product, unknown size, and bad product ids are rejected', async () => {
  await rejects([line(999001, 'Mystery Mix', '1CF Bag')], /Mystery Mix is not available for online checkout/);
  await rejects([line(4000, 'SuperBooster', 'Truckload (24 tons)')], /SuperBooster \(Truckload \(24 tons\)\) is not available/);
  await rejects([line(4000, 'SuperBooster', '')], /SuperBooster \(no size\) is not available/);
  await rejects([line(4000, 'SuperBooster', 'Pallet of Totes')], /is not available/);
  await rejects([line('abc', 'Mystery Mix', '1CF Bag')], /not available for online checkout/);
  await rejects([line(-4, 'Mystery Mix', '1CF Bag')], /not available for online checkout/);
});

test('hidden, archived, quote-only, catalog-off and not pay-and-pickup products are rejected', async () => {
  for (const [id, name] of [[103, "Cultivator's Rose Blend"], [1005, 'Artemis'], [1006, 'Bacchus'], [1007, 'Seriokai'], [1008, 'Pomona']]) {
    await rejects([line(id, name, '1CF Bag')], /not available for online checkout/);
  }
});

test('inactive sizes are rejected, including pallets built from them', async () => {
  await rejects([line(1010, 'Oasis Blend', '1CF Bag')], /Oasis Blend \(1CF Bag\) is not available/);
  await rejects([line(1010, 'Oasis Blend', 'Pallet of 1CF Bags')], /is not available/);
  const { priced } = await price([line(1010, 'Oasis Blend', 'Tote')]);
  assert.equal(priced[0].price, 459);
});

test('catalog quantities must be whole numbers of at least 1', async () => {
  for (const quantity of [0, -2, 1.5, 'abc']) {
    await rejects([line(4000, 'SuperBooster', '1CF Bag', quantity)], /whole-number quantity/);
  }
});

test('a failed price lookup blocks checkout with a 503', async () => {
  await assert.rejects(
    priceCatalogCheckoutItems([line(4000, 'SuperBooster', '1CF Bag')], {
      loadProducts: async () => { throw new Error('connection reset'); },
      warn: () => {},
    }),
    (error) => error instanceof CheckoutPricingError && error.status === 503,
  );
});

test('core products and promo bundles are unchanged and never hit the database', async () => {
  const items = [
    line(111, 'Stage Potting Mix', 'Pallet of 1.5 cu ft Bags', 2, 1),
    line(1001, "Mikey's Worm Poop", '9lb Bag', 1, 0.01),
    line(1000, "Simon's Gold", 'Tote', 1, 1),
    line(3000, "Nature's Blanket Premium", 'Pallet of 2CF Bags', 1, 9999),
    line(1034, 'Sabrina Kills Bugs', '32 oz Bottle', 1, 0.5),
    line(4100, 'Garden Refresh', 'whatever', 1, 1),
    line(4102, 'Big Garden Setup', 'tote leftover', 1, 459),
  ];
  const expected = normalizeV5CheckoutItems(items);
  const { priced, calls, warnings } = await price(items);
  assert.deepEqual(priced, expected);
  assert.deepEqual(calls, [], 'no products lookup');
  assert.deepEqual(warnings, []);
  assert.deepEqual(priced.map((item) => item.price), [263.76, 18.1, 149, 219.8, 18.99, 99, 399]);
});

test('mixed cart: only catalog lines are repriced, with one lookup', async () => {
  const { priced, calls } = await price([
    line(4100, 'Garden Refresh', '10 bags', 1, 1),
    line(4000, 'SuperBooster', '9lb Bag', 2, 1),
    line(1001, "Mikey's Worm Poop", '1CF Bag', 1, 1),
    line(4000, 'SuperBooster', 'Tote', 1, 1),
  ]);
  assert.deepEqual(priced.map((item) => item.price), [99, 24.95, 47.95, 1290.9]);
  assert.deepEqual(calls, [[4000]]);
});

test('the public products normalizer applies V8 to raw DB rows', () => {
  const product = normalizeCatalogProductRow(ROWS[0]);
  assert.equal(resolveCatalogFormatPricing(product, '1CF Bag').unitPrice, 34.95);
  assert.equal(resolveCatalogFormatPricing(product, 'Tote').unitPrice, 1290.9);
  assert.equal(resolveCatalogFormatPricing(product, 'Bulk Pickup'), null);
});
