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

export const PLANT_BINGO_PRIZE_PLANTS = Object.freeze([
  {
    id: 'golden-pothos',
    name: 'Golden Pothos',
    image: '/assets/plant-bingo/prizes/01-golden-pothos.webp',
    alt: 'Golden Pothos growing in a semi-hydroponic glass planter',
  },
  {
    id: 'snake-plant',
    name: 'Snake Plant',
    image: '/assets/plant-bingo/prizes/02-snake-plant.webp',
    alt: 'Snake Plant growing in a semi-hydroponic glass planter',
  },
  {
    id: 'spider-plant',
    name: 'Spider Plant',
    image: '/assets/plant-bingo/prizes/03-spider-plant.webp',
    alt: 'Spider Plant growing in a semi-hydroponic glass planter',
  },
  {
    id: 'variegated-philodendron',
    name: 'Variegated Philodendron',
    image: '/assets/plant-bingo/prizes/04-variegated-philodendron.webp',
    alt: 'Variegated Philodendron growing in a semi-hydroponic glass planter',
  },
  {
    id: 'dark-alocasia',
    name: 'Dark Alocasia',
    image: '/assets/plant-bingo/prizes/05-dark-alocasia.webp',
    alt: 'Dark Alocasia growing in a semi-hydroponic glass planter',
  },
  {
    id: 'pink-variegated-philodendron',
    name: 'Pink Variegated Philodendron',
    image: '/assets/plant-bingo/prizes/06-pink-variegated-philodendron.webp',
    alt: 'Pink Variegated Philodendron growing in a semi-hydroponic glass planter',
  },
  {
    id: 'pink-cyclamen',
    name: 'Pink Cyclamen',
    image: '/assets/plant-bingo/prizes/07-pink-cyclamen.webp',
    alt: 'Pink Cyclamen blooming in a semi-hydroponic planter',
  },
  {
    id: 'polka-dot-begonia',
    name: 'Polka Dot Begonia',
    image: '/assets/plant-bingo/prizes/08-polka-dot-begonia.webp',
    alt: 'Polka Dot Begonia growing in a semi-hydroponic planter',
  },
  {
    id: 'variegated-monstera',
    name: 'Variegated Monstera',
    image: '/assets/plant-bingo/prizes/09-variegated-monstera.webp',
    alt: 'Variegated Monstera growing in a semi-hydroponic glass planter',
  },
]);

export const PLANT_BINGO_FEATURED_PRIZES = Object.freeze([
  {
    id: 'semi-hydro-plants',
    kicker: '9 plant prizes',
    title: 'Lush plants in a semi-hydroponic setup',
    detail: 'Nine of the 11 rounds award a living plant already growing in a semi-hydroponic setup, ready to take home and keep thriving.',
    varieties: Object.freeze(PLANT_BINGO_PRIZE_PLANTS.map((plant) => plant.name)),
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
  "All 9 plant prizes are living plants in a semi-hydroponic setup: 9 rounds of plant prizes, 1 round of Sabrina Kills Bugs, and 1 round of Mikey's Worm Poop — high-quality vermicompost.";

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
