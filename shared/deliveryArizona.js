import { isPromoBundleProductId } from './promoBundles.js';
import { ARIZONA_DELIVERY_V2 } from './deliveryArizonaV2.js';
import { FLATBED_CAPACITY, cartFlatbedSpots, isFlatbedFormat } from './flatbedSpots.js';
import { bulkDeliveryPlan, calculateDeliveryCharge } from './deliveryPricing.js';

// The V2 rates are unchanged. Invalidate saved quotes from the earlier load rules.
export const ARIZONA_DELIVERY_VERSION = 'az-delivery-v2-r2';
export const ARIZONA_TRUCK_TYPES = ['lift_gate', 'dump_truck', 'flatbed_moffett', 'walking_floor'];

const minima = { lift_gate: 120, dump_truck: 375, flatbed_moffett: 750, walking_floor: 750 };
const ratesByZip = new Map(ARIZONA_DELIVERY_V2.flatMap(([zips, area, rates]) =>
  zips.map((zip) => [zip, { area, rates }])));

export function deliveryTableRow(zip, state) {
  return ratesByZip.get(zip) ?? (state === 'AZ' && zip.startsWith('857') ? ratesByZip.get('857xx') : null);
}

export function arizonaDeliveryRate({ zip, state, truck, truckRate, oneWayHours, unloadHours, roughAccess = false }) {
  const column = ARIZONA_TRUCK_TYPES.indexOf(truck);
  if (column === -1) throw new Error('Unsupported truck type.');
  const row = deliveryTableRow(zip, state);
  const number = row?.rates[column];
  if (number === 'Pickup' || number === 'Call') {
    return { source: 'manual', area: row.area, cents: null, reason: number === 'Pickup'
      ? 'This truck is pickup-only for this ZIP. Contact us to arrange delivery.'
      : 'Contact us to quote delivery to this ZIP.' };
  }
  if (typeof number === 'number') {
    return { source: 'table', area: row.area, cents: Math.round(number * (roughAccess ? 120 : 100)) };
  }
  if (state !== 'AZ') throw new Error('Enter a valid Arizona delivery ZIP.');
  if (!Number.isFinite(oneWayHours) || oneWayHours < 0 || !Number.isFinite(Number(truckRate?.hourly_rate)) || Number(truckRate.hourly_rate) <= 0) {
    throw new Error('Delivery distance is unavailable. Contact us for an estimate.');
  }
  const calculated = calculateDeliveryCharge({
    truckRate: { ...truckRate, min_fee: Math.max(minima[truck], Number(truckRate.min_fee) || 0) },
    oneWayHours, unloadHours, roughAccess,
  });
  return { source: 'estimated', area: null, cents: Math.ceil(calculated.costCents / 2500) * 2500 };
}

const formatOf = (item) => String(item.sizeOption || item.format || '').trim();
const toteFormat = /^(?:2\.2\s*(?:cy|cu(?:bic)?\s*y(?:d|ards?))\s+)?(?:tote|super\s*sack)(?:\s*\([^()]*\))?$/i;
function individualPackage(item) {
  const format = formatOf(item);
  // One unit of a whole flatbed is still a truckload, not a pallet.
  if (/truck|flatbed|pallets|totes|sacks|\d+\s*pallet/i.test(format)) return null;
  if (toteFormat.test(format)) return 'tote';
  return /^pallet(?:\s*\([^()]*\)| of .+)?$/i.test(format) ? 'pallet' : null;
}

// A single packaged unit or a standalone promotional bundle, across products.
export function isSingleLiftGateLoad(items) {
  if (items.length !== 1 || Number(items[0].quantity) !== 1) return false;
  const item = items[0];
  const id = Number(item.productId ?? item.product_id);
  return isPromoBundleProductId(id) || individualPackage(item) !== null;
}

// Delivery Price Table V2, page 2. The truck-only lookup still quotes the
// standard full flatbed. Only apply this exception to an actual two-tote cart.
export function deliveryLoadCents({ items, zip, truck, loadCount, rateCents, roughAccess }) {
  if (truck === 'flatbed_moffett' && loadCount === 1 && deliveryTableRow(zip)?.area === 'Prescott' &&
      items.length > 0 && items.every(item => individualPackage(item) === 'tote' && [1, 2].includes(Number(item.quantity))) &&
      items.reduce((total, item) => total + Number(item.quantity), 0) === 2) {
    return roughAccess ? 48000 : 40000;
  }
  return rateCents * loadCount;
}

export function customerDeliveryLoads(items) {
  if (isSingleLiftGateLoad(items)) {
    return [{ truck: 'lift_gate', loadCount: 1 }];
  }
  const isBulk = (item) => {
    const format = item.sizeOption || item.format || '';
    return !isFlatbedFormat(format) && /bulk|truckload|dump truck|cubic yard|cu yd|^2-cy$/i.test(format);
  };
  const bulkItems = items.filter(isBulk);
  const packagedItems = items.filter((item) => !isBulk(item));
  const loads = [];
  // Don't promote a dedicated six-ton dump to a walking floor when the
  // customer also orders a separate full truck. Group identical truck types.
  const isDump = item => /dump truck/i.test(formatOf(item));
  for (const group of [bulkItems.filter(isDump), bulkItems.filter(item => !isDump(item))]) {
    if (!group.length) continue;
    const plan = bulkDeliveryPlan(group);
    const existing = loads.find(load => load.truck === plan.truck);
    if (existing) existing.loadCount += plan.loadCount;
    else loads.push(plan);
  }
  if (packagedItems.length > 0) {
    loads.push({
      truck: 'flatbed_moffett',
      loadCount: Math.max(1, Math.ceil(cartFlatbedSpots(packagedItems) / FLATBED_CAPACITY)),
    });
  }
  return loads;
}
