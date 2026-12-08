import test from 'node:test';
import assert from 'node:assert/strict';
import { applyDeliveryPriceMinimums, bulkDeliveryPlan, calculateDeliveryCharge, deliveryQuantity } from '../shared/deliveryPricing.js';
const defaults = {
  walking_floor: { min_fee: 400, hourly_rate: 165, capacity_label: 'legacy' },
  hot_shot: { min_fee: 175, hourly_rate: 95 },
  flatbed_moffett: { min_fee: 400, hourly_rate: 150 },
};
const rates = applyDeliveryPriceMinimums(defaults, { walking_floor: { min_fee: 250 } });
const bulk = (quantity, unit = 'per ton', productName = "Simon's Gold") => [{ sizeOption: 'Bulk Pickup', quantity, unit, productName }];

test('old stored settings cannot override approved customer price minimums', () => {
  assert.equal(rates.walking_floor.min_fee, 750);
  assert.equal(rates.walking_floor.hourly_rate, 165);
  assert.equal(rates.dump_truck.min_fee, 375);
  assert.equal(rates.hot_shot.min_fee, 175);
  assert.equal(applyDeliveryPriceMinimums(defaults, { walking_floor: { min_fee: 900 } }).walking_floor.min_fee, 900);
});
test('small bulk uses dump truck; large and multiple loads retain sufficient capacity', () => {
  assert.deepEqual(bulkDeliveryPlan(bulk(6)), { truck: 'dump_truck', loadCount: 1 });
  assert.deepEqual(bulkDeliveryPlan(bulk(24)), { truck: 'walking_floor', loadCount: 1 });
  assert.deepEqual(bulkDeliveryPlan(bulk(25)), { truck: 'walking_floor', loadCount: 2 });
  assert.deepEqual(bulkDeliveryPlan(bulk(15, 'per cu yd', 'PlantPal')), { truck: 'dump_truck', loadCount: 1 });
  assert.equal(bulkDeliveryPlan(bulk(16, 'per cu yd', 'PlantPal')).truck, 'walking_floor');
  assert.equal(bulkDeliveryPlan(bulk(15, 'per cu yd', "Simon's Gold")).truck, 'walking_floor');
  assert.deepEqual(bulkDeliveryPlan(bulk(61, 'per cu yd', 'PlantPal')), { truck: 'walking_floor', loadCount: 2 });
});
test('packaged truckloads are counted as full loads, not as a few yards or tons', () => {
  for (const sizeOption of ['Truckload (~60 cu yd)', 'Truckload (~24 tons)', 'Truckload']) {
    assert.deepEqual(bulkDeliveryPlan([{ sizeOption, quantity: 2, unit: 'per truckload', productName: 'PlantPal' }]), { truck: 'walking_floor', loadCount: 2 });
  }
});
test('do not assume different bulk materials fit one small dump truck', () => {
  assert.deepEqual(bulkDeliveryPlan([...bulk(3), ...bulk(3, 'per ton', "Mikey's Worm Poop")]), { truck: 'walking_floor', loadCount: 2 });
});
test('fees preserve long-distance pricing, extra loads and access surcharge', () => {
  assert.equal(calculateDeliveryCharge({ truckRate: rates.walking_floor, oneWayHours: 0.5 }).costCents, 75000);
  assert.equal(calculateDeliveryCharge({ truckRate: rates.dump_truck, oneWayHours: 0.5 }).costCents, 37500);
  assert.equal(calculateDeliveryCharge({ truckRate: rates.walking_floor, oneWayHours: 0.5, loadCount: 2 }).costCents, 150000);
  assert.equal(calculateDeliveryCharge({ truckRate: rates.walking_floor, oneWayHours: 0.5, roughAccess: true }).costCents, 90000);
  assert.equal(calculateDeliveryCharge({ truckRate: rates.walking_floor, oneWayHours: 5 }).costCents, 173250);
});
test('per-unit delivered rates use actual ordered units and never invent cross-material density', () => {
  assert.deepEqual(deliveryQuantity([{ sizeOption: 'Truckload (~60 cu yd)', quantity: 2, unit: 'per truckload' }]), { amount: 120, unit: 'cu yd' });
  assert.deepEqual(deliveryQuantity(bulk(6)), { amount: 6, unit: 'ton' });
  assert.equal(deliveryQuantity([{ sizeOption: 'Pallet', quantity: 2 }]), null);
  assert.equal(deliveryQuantity([{ sizeOption: 'Truckload', quantity: 1 }]), null);
});

test('checkout requests a fresh review when delivery changes before payment', async () => {
  const { deliveryPriceChanged } = await import('../shared/deliveryPricing.js');
  assert.equal(deliveryPriceChanged({ costCents: 25000 }, { costCents: 75000 }), true);
  assert.equal(deliveryPriceChanged({ costCents: 75000 }, { costCents: 75000 }), false);
  assert.equal(deliveryPriceChanged(null, { costCents: 75000 }), true);
});

test('V2 ZIP rates preserve truck differences, exceptions, and valid Arizona distance estimates', async () => {
  const { arizonaDeliveryRate, customerDeliveryLoads } = await import('../shared/deliveryArizona.js');
  const rate = (zip, truck, extra = {}) => arizonaDeliveryRate({
    zip, truck, state: 'AZ', truckRate: { min_fee: 400, hourly_rate: 150 },
    oneWayHours: 3, unloadHours: 0.5, ...extra,
  });
  assert.equal(rate('85009', 'flatbed_moffett').cents, 75000);
  assert.equal(rate('85009', 'walking_floor').cents, 75000);
  assert.equal(rate('85128', 'flatbed_moffett').cents, 92500);
  assert.equal(rate('85128', 'walking_floor').cents, 95000);
  assert.equal(rate('85701', 'walking_floor').cents, 125000);
  assert.equal(rate('85739', 'walking_floor').cents, 130000);
  assert.equal(rate('86301', 'flatbed_moffett').cents, 75000);
  assert.equal(rate('85332', 'flatbed_moffett').cents, null);
  assert.equal(rate('85624', 'lift_gate').source, 'manual');
  assert.equal(rate('85009', 'flatbed_moffett', { roughAccess: true }).cents, 90000);
  assert.deepEqual(rate('86045', 'flatbed_moffett'), { source: 'estimated', area: null, cents: 97500 });
  assert.throws(() => rate('90210', 'walking_floor', { state: 'CA' }), /Arizona/);
  assert.deepEqual(customerDeliveryLoads([
    { sizeOption: 'Truckload (24 tons)', quantity: 2 },
    { sizeOption: 'Pallet', quantity: 23 },
  ]), [{ truck: 'walking_floor', loadCount: 2 }, { truck: 'flatbed_moffett', loadCount: 2 }]);
  assert.deepEqual(customerDeliveryLoads([{ sizeOption: 'Dump Truck (6 tons)', quantity: 2 }]), [
    { truck: 'dump_truck', loadCount: 2 },
  ]);
});
