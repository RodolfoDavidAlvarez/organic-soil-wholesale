/**
 * Reusable Soil Seed & Water event catalog.
 * Future classes and nights can be added here by config. RSVP rows persist in
 * public.sp_event_registrations using each event's deterministic event_key.
 */

export const SSW_EVENT_CATALOG = Object.freeze({
  'plant-bingo-2027-01-23': Object.freeze({
    key: 'plant-bingo-2027-01-23',
    name: 'Plant Bingo Night',
    shortName: 'Plant Bingo Night',
    kicker: 'Featured night',
    startsAt: '2027-01-23T17:00:00-07:00',
    endsAt: '2027-01-23T20:00:00-07:00',
    whenLabel: 'Saturday, January 23, 2027 · 5:00–8:00 PM',
    detail: 'Free entry with RSVP at the Nurturing Nature storefront.',
    locationName: 'Nurturing Nature storefront',
    locationAddress: '4750 N Central Ave, Suite 100, Phoenix, AZ',
    tentative: false,
    defaultSelected: true,
    customerType: 'plant-bingo',
  }),
  'spring-soil-garden-class-2027-02-06': Object.freeze({
    key: 'spring-soil-garden-class-2027-02-06',
    name: 'Spring Soil Garden Class',
    shortName: 'Spring Soil Garden Class',
    kicker: 'Garden Class #1',
    startsAt: '2027-02-06T10:00:00-07:00',
    endsAt: null,
    whenLabel: 'Saturday, February 6, 2027',
    detail: 'With Elise from 10th Garden Girls.',
    locationName: 'Soil Seed & Water',
    locationAddress: '',
    tentative: false,
    defaultSelected: false,
    customerType: 'garden-class',
  }),
  'garden-class-2-2027-04-24': Object.freeze({
    key: 'garden-class-2-2027-04-24',
    name: 'Garden Class #2',
    shortName: 'Garden Class #2',
    kicker: 'Garden Class',
    startsAt: '2027-04-24T10:00:00-07:00',
    endsAt: null,
    whenLabel: 'Saturday, April 24, 2027',
    detail: 'A Saturday garden class on the Soil Seed & Water 2027 calendar.',
    locationName: 'Soil Seed & Water',
    locationAddress: '',
    tentative: false,
    defaultSelected: false,
    customerType: 'garden-class',
  }),
  'fall-planting-garden-class-2027-09-18': Object.freeze({
    key: 'fall-planting-garden-class-2027-09-18',
    name: 'Fall Planting Garden Class',
    shortName: 'Fall Planting Garden Class',
    kicker: 'Garden Class',
    startsAt: '2027-09-18T10:00:00-07:00',
    endsAt: null,
    whenLabel: 'Saturday, September 18, 2027',
    detail: 'Date is tentative and will be confirmed closer to fall.',
    locationName: 'Soil Seed & Water',
    locationAddress: '',
    tentative: true,
    defaultSelected: false,
    customerType: 'garden-class',
  }),
  'garden-live-2027': Object.freeze({
    key: 'garden-live-2027',
    name: 'Garden Live',
    shortName: 'Garden Live',
    kicker: 'Monthly series',
    startsAt: '2027-01-12T18:30:00-07:00',
    endsAt: null,
    whenLabel: '2nd Tuesday of each month, 6:30 PM',
    detail: 'Jan 12, Feb 9, Mar 9, Apr 13, May 11, and Jun 8, 2027.',
    locationName: 'Soil Seed & Water',
    locationAddress: '',
    tentative: false,
    defaultSelected: false,
    customerType: 'garden-live',
  }),
});

export const PLANT_BINGO_PAGE_EVENT_KEYS = Object.freeze([
  'plant-bingo-2027-01-23',
  'spring-soil-garden-class-2027-02-06',
  'garden-class-2-2027-04-24',
  'fall-planting-garden-class-2027-09-18',
  'garden-live-2027',
]);

export const DEFAULT_PLANT_BINGO_RSVP_KEYS = Object.freeze(['plant-bingo-2027-01-23']);

export function getSswEvent(key) {
  return SSW_EVENT_CATALOG[String(key || '').trim()] || null;
}

export function listSswEvents(keys = PLANT_BINGO_PAGE_EVENT_KEYS) {
  return keys.map((key) => getSswEvent(key)).filter(Boolean);
}

export function publicEventSummary(event) {
  if (!event) return null;
  return {
    key: event.key,
    name: event.name,
    whenLabel: event.whenLabel,
    tentative: Boolean(event.tentative),
    startsAt: event.startsAt,
  };
}

export const PLANT_BINGO_FEATURED_PRIZES = Object.freeze([
  {
    id: 'semi-hydro-plants',
    kicker: '9 plant prizes',
    title: 'Lush plants in a semi-hydroponic setup',
    detail: 'Nine of the 11 rounds award a living plant already growing in a semi-hydroponic setup, ready to take home and keep thriving.',
    varieties: Object.freeze([]),
  },
  {
    id: 'sabrina',
    kicker: '1 round',
    title: 'Sabrina Kills Bugs',
    detail: 'One round awards Sabrina Kills Bugs for gardeners who want a clean, all-organic way to handle pests.',
    varieties: Object.freeze([]),
  },
  {
    id: 'mikeys-worm-poop',
    kicker: '1 round',
    title: "Mikey's Worm Poop",
    detail: "One round awards a bag of Mikey's Worm Poop — high-quality vermicompost.",
    varieties: Object.freeze([]),
  },
]);

export const PLANT_BINGO_VARIETY_NOTE =
  'The full curated plant variety list from Nurturing Nature is being announced soon.';

export function normalizeSelectedEventKeys(input = {}, {
  allowedKeys = PLANT_BINGO_PAGE_EVENT_KEYS,
  defaultKeys = DEFAULT_PLANT_BINGO_RSVP_KEYS,
} = {}) {
  const allowed = new Set(allowedKeys);
  const raw = Array.isArray(input.selectedEventKeys)
    ? input.selectedEventKeys
    : Array.isArray(input.eventKeys)
      ? input.eventKeys
      : null;

  if (String(input.kind || '').trim() === 'class-interest' && raw == null) {
    return ['spring-soil-garden-class-2027-02-06'];
  }

  const keys = [];
  const seen = new Set();
  const source = raw == null ? defaultKeys : raw;
  for (const value of source) {
    const key = String(value || '').trim();
    if (!allowed.has(key) || seen.has(key)) continue;
    seen.add(key);
    keys.push(key);
  }

  if (input.gardenClassInterest === true || input.gardenClassOptIn === true) {
    const springKey = 'spring-soil-garden-class-2027-02-06';
    if (allowed.has(springKey) && !seen.has(springKey)) {
      seen.add(springKey);
      keys.push(springKey);
    }
  }

  return keys;
}
