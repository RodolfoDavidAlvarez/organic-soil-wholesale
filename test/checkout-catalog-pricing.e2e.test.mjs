// End-to-end check of the PRODUCTION checkout handler (api/index.js) for
// catalog products outside the V5 core table. Supabase and Stripe are
// in-memory fakes: nothing touches a real database, card, or Stripe account.
//
//   node --test --experimental-test-module-mocks test/checkout-catalog-pricing.e2e.test.mjs
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { slotStartMs } from '../shared/pickupSchedule.js';

// Tue Dec 8 2026 8 AM Phoenix, after Black Friday, so sale pricing stays out of these totals.
mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-08T08:00:00-07:00') });
const SLOT = new Date(slotStartMs('2026-12-09', 10)).toISOString();

const PRODUCT_ROWS = [
  {
    id: 4000,
    name: 'SuperBooster',
    display_title: 'SuperBooster',
    is_catalog_enabled: true,
    is_pay_and_pickup_enabled: true,
    product_status: 'active',
    requires_quote: false,
    is_hidden: false,
    size_price_options: [
      { size: '9lb Bag', price: '$12.48', msrp: '$24.95', unit: 'per bag' },
      { size: 'Pallet (144 x 9lb)', price: '$1,796.40', unit: 'per pallet' },
      { size: '1CF Bag', price: '$34.95', msrp: '$69.90', unit: 'per bag' },
      { size: 'Tote', price: '$2,581.80', unit: 'per tote' },
    ],
  },
  {
    id: 103,
    name: "Cultivator's Rose Blend",
    display_title: "Cultivator's Rose Blend",
    is_catalog_enabled: true,
    is_pay_and_pickup_enabled: false,
    product_status: 'active',
    size_price_options: [{ size: '1CF Bag', price: '$77.50', msrp: '$155.00' }],
  },
];

const inserted = [];
const productQueries = [];
const stripeCalls = { sessions: [], coupons: [] };
let productsError = null;

function builder(table) {
  const state = { table, op: 'select', payload: null, ids: null };
  const result = () => {
    if (state.op === 'insert' && table === 'orders') {
      const row = Array.isArray(state.payload) ? state.payload[0] : state.payload;
      return { data: { id: 9101, confirmation_code: 'TESTCODE', ...row }, error: null };
    }
    if (table === 'products' && state.op === 'select' && state.ids) {
      productQueries.push(state.ids);
      if (productsError) return { data: null, error: productsError };
      return { data: PRODUCT_ROWS.filter((r) => state.ids.includes(r.id)), error: null };
    }
    return { data: state.single ? null : [], error: null };
  };
  const api = new Proxy({}, {
    get(_, prop) {
      if (prop === 'then') return (resolve, reject) => Promise.resolve(result()).then(resolve, reject);
      if (prop === 'insert') return (payload) => { state.op = 'insert'; state.payload = payload; inserted.push({ table, payload }); return api; };
      if (prop === 'update' || prop === 'upsert' || prop === 'delete') return () => { state.op = prop; return api; };
      if (prop === 'single' || prop === 'maybeSingle') return () => { state.single = true; return api; };
      if (prop === 'in') return (column, values) => { if (column === 'id') state.ids = values; return api; };
      return () => api;
    },
  });
  return api;
}

mock.module('@supabase/supabase-js', {
  namedExports: {
    createClient: () => ({
      from: (table) => builder(table),
      rpc: async () => ({ data: null, error: null }),
      storage: { from: () => ({ upload: async () => ({}), getPublicUrl: () => ({ data: {} }) }) },
    }),
  },
});

class FakeStripe {
  static createFetchHttpClient() { return {}; }
  constructor() {
    this.checkout = { sessions: { create: async (params) => { stripeCalls.sessions.push(params); return { id: 'cs_test_fake', url: 'https://checkout.stripe.test/fake' }; } } };
    this.coupons = {
      create: async (params) => { stripeCalls.coupons.push(params); return { id: `coupon_${stripeCalls.coupons.length}` }; },
      del: async () => ({}),
    };
  }
}
mock.module('stripe', { defaultExport: FakeStripe });

process.env.STRIPE_SECRET_KEY = 'sk_test_fake_not_real';
process.env.SUPABASE_URL = 'http://supabase.invalid';
process.env.SUPABASE_SERVICE_ROLE_KEY = 'fake';
process.env.JWT_SECRET = 'fake';

const { default: handler } = await import('../api/index.js');

const CONGRESS = { locationId: 2, pickupLocation: 'Congress Plant', pickupMode: 'schedule', pickupTime: SLOT };

async function checkout(items, extra = {}) {
  inserted.length = 0;
  productQueries.length = 0;
  stripeCalls.sessions.length = 0;
  stripeCalls.coupons.length = 0;
  const res = await callApi('/api/checkout/create-session', {
    items,
    customerInfo: { name: 'Fixture Buyer', phone: '6235550100' },
    fulfillmentType: 'pickup',
    ...CONGRESS,
    ...extra,
  });
  const order = inserted.find((entry) => entry.table === 'orders')?.payload;
  const session = stripeCalls.sessions[0];
  return { res, order, session };
}

async function callApi(url, body) {
  const res = {
    statusCode: 200, headers: {}, body: null,
    setHeader(k, v) { this.headers[k] = v; return this; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
    send(body) { this.body = body; return this; },
    end() { return this; },
  };
  await handler({
    method: 'POST', url, headers: { origin: 'http://localhost:5173', host: 'localhost' },
    query: {}, body,
  }, res);
  return res;
}

const cartLine = (productId, name, sizeOption, quantity, price) => ({ productId, name, sizeOption, quantity, price });

test('tampered SuperBooster price is charged at the V8 price in Stripe and the order', async () => {
  const warn = mock.method(console, 'warn', () => {});
  try {
    const { res, order, session } = await checkout([cartLine(4000, 'SuperBooster', '1CF Bag', 2, 0.01)]);
    assert.equal(res.statusCode, 200, JSON.stringify(res.body));
    assert.equal(session.line_items[0].price_data.unit_amount, 3495);
    assert.equal(session.line_items[0].quantity, 2);
    assert.equal(order.total, 6990);
    assert.equal(order.order_items[0].price, 34.95);
    assert.deepEqual(productQueries, [[4000]]);
    assert.ok(warn.mock.calls.some((call) => /client 0\.01 -> server 34\.95/.test(String(call.arguments[0]))));
  } finally {
    warn.mock.restore();
  }
});

test('SuperBooster product page labels charge V8 prices (pallet and super sack)', async () => {
  const { res, session } = await checkout([
    cartLine(4000, 'SuperBooster', 'Pallet of 9 lb Bags', 1, 1),
    cartLine(4000, 'SuperBooster', 'Super Sack (~2,000 lb)', 1, 1),
    cartLine(4000, 'SuperBooster', '9 lb Bag', 3, 1),
  ]);
  assert.equal(res.statusCode, 200, JSON.stringify(res.body));
  assert.deepEqual(session.line_items.map((l) => l.price_data.unit_amount), [287424, 129090, 2495]);
});

test('unknown product and unknown size are rejected before any order or Stripe call', async () => {
  for (const item of [cartLine(999001, 'Mystery Mix', '1CF Bag', 1, 1), cartLine(4000, 'SuperBooster', 'Bulk Pickup', 1, 1)]) {
    const { res, order, session } = await checkout([item]);
    assert.equal(res.statusCode, 400);
    assert.match(res.body.error, /not available for online checkout/);
    assert.equal(order, undefined, 'no order row');
    assert.equal(session, undefined, 'no Stripe session');
  }
});

test('a product that is not pay-and-pickup enabled is rejected', async () => {
  const { res, session } = await checkout([cartLine(103, "Cultivator's Rose Blend", '1CF Bag', 1, 1)]);
  assert.equal(res.statusCode, 400);
  assert.match(res.body.error, /Cultivator's Rose Blend is not available for online checkout/);
  assert.equal(session, undefined);
});

test('a failed catalog lookup returns 503 and creates nothing', async () => {
  productsError = { message: 'connection reset' };
  const error = mock.method(console, 'error', () => {});
  try {
    const { res, order, session } = await checkout([cartLine(4000, 'SuperBooster', '1CF Bag', 1, 34.95)]);
    assert.equal(res.statusCode, 503);
    assert.equal(order, undefined);
    assert.equal(session, undefined);
  } finally {
    productsError = null;
    error.mock.restore();
  }
});

test('core products keep the V5 path and never query products', async () => {
  const { res, session } = await checkout([
    cartLine(1001, "Mikey's Worm Poop", '9lb Bag', 2, 0.01),
    cartLine(1000, "Simon's Gold", 'Tote', 1, 1),
  ]);
  assert.equal(res.statusCode, 200, JSON.stringify(res.body));
  assert.deepEqual(session.line_items.map((l) => l.price_data.unit_amount), [1810, 14900]);
  assert.deepEqual(productQueries, []);
});

test('promo bundle keeps its sale price and never queries products', async () => {
  const { res, session } = await checkout(
    [cartLine(4100, 'Garden Refresh', 'whatever', 1, 1)],
    { locationId: 1, pickupLocation: 'Phoenix yard', pickupMode: 'schedule', pickupTime: SLOT },
  );
  assert.equal(res.statusCode, 200, JSON.stringify(res.body));
  assert.equal(session.line_items[0].price_data.unit_amount, 9900);
  assert.deepEqual(productQueries, []);
});

test('storefront and staff use the same V2 rate and checkout requires review of a stale delivery price', async () => {
  const items = [cartLine(4000, 'SuperBooster', '1CF Bag', 2, 34.95)];
  const zip = '85009';
  const visible = await callApi('/api/quote/trucking', { items, zip });
  const staff = await callApi('/api/quote/trucking/loads', { zip, trucks: ['flatbed_moffett', 'walking_floor'] });
  assert.equal(visible.statusCode, 200, JSON.stringify(visible.body));
  assert.equal(staff.statusCode, 200, JSON.stringify(staff.body));
  assert.equal(visible.body.costCents, 75000);
  assert.equal(staff.body.quotes.flatbed_moffett.cents, 75000);
  assert.equal(staff.body.quotes.walking_floor.cents, 75000);
  const { res, session, order } = await checkout(items, {
    fulfillmentType: 'delivery',
    deliveryAddress: { zip, street: '100 Test Street', city: 'Phoenix', state: 'AZ' },
    deliveryQuote: { costCents: 25000, pricingVersion: '2026-10-15' },
  });
  assert.equal(res.statusCode, 409, JSON.stringify(res.body));
  assert.equal(res.body.repricedDelivery.costCents, 75000);
  assert.equal(session, undefined);
  assert.equal(order, undefined);
  const accepted = await checkout(items, {
    fulfillmentType: 'delivery',
    deliveryAddress: { zip, street: '100 Test Street', city: 'Phoenix', state: 'AZ' },
    deliveryQuote: visible.body,
  });
  assert.equal(accepted.res.statusCode, 200, JSON.stringify(accepted.res.body));
  assert.equal(accepted.session.line_items.at(-1).price_data.unit_amount, 75000);
});

test('one garden bundle uses the ZIP lift gate rate through Stripe checkout', async () => {
  const zip = '85339';
  for (const [id, name, bags, price] of [[4100, 'Garden Refresh', 10, 99], [4101, 'Garden Refresh Plus', 16, 149], [4102, 'Big Garden Setup', 40, 399]]) {
    const items = [cartLine(id, name, `${bags}-bag Phoenix pickup bundle`, 1, price)];
    const quote = await callApi('/api/quote/trucking', { items, zip });
    assert.equal(quote.body.truck, 'lift_gate');
    assert.equal(quote.body.costCents, 15000);
    const accepted = await checkout(items, {
      fulfillmentType: 'delivery',
      deliveryAddress: { zip, street: '100 Test Street', city: 'Laveen', state: 'AZ' },
      deliveryQuote: quote.body,
    });
    assert.equal(accepted.res.statusCode, 200, JSON.stringify(accepted.res.body));
    assert.equal(accepted.session.line_items.at(-1).price_data.unit_amount, 15000);
    assert.equal(accepted.order.total, (price + 150) * 100);
  }
});

test('bundle pricing follows ZIP and preserves larger or mixed packaged loads', async () => {
  const line = cartLine(4102, 'Big Garden Setup', '40-bag Phoenix pickup bundle', 1, 399);
  const quote = (items) => callApi('/api/quote/trucking', { items, zip: '85009' });
  assert.equal((await quote([line])).body.costCents, 12000);
  assert.equal((await quote([{ ...line, quantity: 2 }])).body.truck, 'flatbed_moffett');
  assert.equal((await quote([line, cartLine(4000, 'SuperBooster', '1CF Bag', 1, 34.95)])).body.truck, 'flatbed_moffett');
});

test('grower ZIP quotes use the same material and freight at checkout', async () => {
  const zip = '85009';
  const deliveryAddress = { zip, street: '100 Test Street', city: 'Phoenix', state: 'AZ' };
  let singlePallet;
  for (const [id, format, quantity, unitPrice, truck, freight] of [
    [1001, 'Pallet (50 x 1CF)', 1, 1918, 'lift_gate', 120],
    [1001, 'Pallet (50 x 1CF)', 2, 1918, 'flatbed_moffett', 750],
    [1001, 'Tote', 1, 399, 'lift_gate', 120],
    [1001, 'Dump Truck (6 tons)', 1, 1464, 'dump_truck', 375],
    [1001, 'Truckload (~24 tons)', 1, 4800, 'walking_floor', 750],
    [3000, 'Pallet (25 x 2CF)', 1, 219.80, 'lift_gate', 120],
    [3000, 'Tote', 1, 137.50, 'lift_gate', 120],
    [3000, 'Dump Truck (6 tons)', 1, 438, 'dump_truck', 375],
    [3000, 'Truckload (~60 cu yd)', 1, 1440, 'walking_floor', 750],
  ]) {
    const name = id === 1001 ? "Mikey's Worm Poop" : "Nature's Blanket Premium";
    const items = [cartLine(id, name, format, quantity, unitPrice)];
    const quote = await callApi('/api/quote/trucking', { items, zip });
    assert.equal(quote.body.truck, truck, JSON.stringify(quote.body));
    assert.equal(quote.body.costCents, freight * 100);
    if (truck === 'lift_gate') singlePallet = quote.body;
    if (quantity === 2) {
      const stale = await checkout(items, { fulfillmentType: 'delivery', deliveryAddress, deliveryQuote: singlePallet });
      assert.equal(stale.res.statusCode, 409);
      assert.equal(stale.session, undefined);
      assert.equal(stale.order, undefined);
    }
    const accepted = await checkout(items, { fulfillmentType:'delivery', deliveryAddress, deliveryQuote: quote.body });
    assert.equal(accepted.res.statusCode, 200, JSON.stringify(accepted.res.body));
    assert.equal(accepted.session.line_items.at(-1).price_data.unit_amount, freight * 100);
    assert.equal(accepted.order.total, Math.round((unitPrice * quantity + freight) * 100));
  }
});

test('85339 rates match checkout for each vehicle, extra loads, mixed trucks and rough access', async () => {
  const dump = cartLine(1001, "Mikey's Worm Poop", 'Dump Truck (6 tons)', 1, 1464);
  const walking = cartLine(1000, "Simon's Gold", 'Truckload (~24 tons)', 1, 1080);
  const tote = cartLine(1000, "Simon's Gold", 'Tote', 1, 149);
  const pallet = cartLine(3000, "Nature's Blanket Premium", 'Pallet (25 x 2CF)', 1, 219.8);
  const zip = '85339';
  for (const [items, trucks, freight, roughAccess = false] of [
    [[dump], ['dump_truck'], 425],
    [[{ ...dump, quantity: 2 }], ['dump_truck'], 850],
    [[walking], ['walking_floor'], 750],
    [[dump, walking], ['dump_truck', 'walking_floor'], 1175],
    [[dump, walking, pallet, tote], ['dump_truck', 'walking_floor', 'flatbed_moffett'], 1925],
    [[dump], ['dump_truck'], 510, true],
    [[pallet], ['lift_gate'], 150],
    [[tote], ['lift_gate'], 150],
    [[tote, pallet], ['flatbed_moffett'], 750],
    [[{ ...tote, quantity: 2 }], ['flatbed_moffett'], 750],
    [[cartLine(4000, 'SuperBooster', 'Tote', 1, 1290.90)], ['lift_gate'], 150],
  ]) {
    const { body, statusCode } = await callApi('/api/quote/trucking', { items, zip, roughAccess });
    assert.equal(statusCode, 200, JSON.stringify(body));
    assert.deepEqual(body.loads.map(load => load.truck), trucks);
    assert.equal(body.costCents, freight * 100);
    const result = await checkout(items, {
      fulfillmentType: 'delivery', deliveryQuote: body,
      deliveryAddress: { zip, roughAccess, street: '100 Test Street', city: 'Laveen', state: 'AZ' },
    });
    assert.equal(result.res.statusCode, 200, JSON.stringify(result.res.body));
    assert.equal(result.session.line_items.at(-1).price_data.unit_amount, body.costCents);
    const products = items.reduce((n, item) => n + Math.round(item.price * 100) * item.quantity, 0);
    assert.equal(result.order.total, products + body.costCents);
  }
});
