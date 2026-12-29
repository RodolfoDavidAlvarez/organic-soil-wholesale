/**
 * Reusable Soil Seed & Water event catalog.
 * Future classes and nights can be added here by config. RSVP rows persist in
 * public.sp_event_registrations using each event's deterministic event_key.
 */

export const PLANT_BINGO_SESSIONS = Object.freeze([
  Object.freeze({
    key: 'session-1',
    name: 'Session 1',
    label: '2:00 PM – 5:00 PM',
    startsAt: '2027-01-23T14:00:00-07:00',
    endsAt: '2027-01-23T17:00:00-07:00',
    capacity: 50,
  }),
  Object.freeze({
    key: 'session-2',
    name: 'Session 2',
    label: '5:00 PM – 8:00 PM',
    startsAt: '2027-01-23T17:00:00-07:00',
    endsAt: '2027-01-23T20:00:00-07:00',
    capacity: 50,
  }),
]);

export const SSW_EVENT_CATALOG = Object.freeze({
  'maricopa-home-garden-show-2027': Object.freeze({
    key: 'maricopa-home-garden-show-2027',
    slug: 'maricopa-home-garden-show',
    name: 'Maricopa County Home & Garden Show',
    shortName: 'Home & Garden Show',
    kicker: 'Booth visit',
    startsAt: '2027-01-15T10:00:00-07:00',
    endsAt: '2027-01-17T17:00:00-07:00',
    whenLabel: 'Friday–Sunday, January 15–17, 2027',
    detail: 'Visit Soil Seed & Water in the outdoor covered Plant Pavilion. Sign up for a booth reminder and giveaway updates.',
    locationName: 'Arizona State Fairgrounds',
    locationAddress: 'Phoenix, AZ',
    tentative: false,
    defaultSelected: false,
    customerType: 'home-garden-show',
    href: '/events/maricopa-home-garden-show',
    signupLabel: 'Remind me to visit the booth',
  }),
  'plant-bingo-2027-01-23': Object.freeze({
    key: 'plant-bingo-2027-01-23',
    slug: 'plant-bingo',
    name: 'Plant Bingo Night',
    shortName: 'Plant Bingo Night',
    kicker: 'Featured night',
    startsAt: '2027-01-23T14:00:00-07:00',
    endsAt: '2027-01-23T20:00:00-07:00',
    whenLabel: 'Saturday, January 23, 2027 · 2:00–5:00 PM & 5:00–8:00 PM',
    detail: 'Free entry with RSVP at the Nurturing Nature storefront. Choose Session 1 or Session 2.',
    locationName: 'Nurturing Nature storefront',
    locationAddress: '4750 N Central Ave, Suite 100, Phoenix, AZ',
    tentative: false,
    defaultSelected: true,
    customerType: 'plant-bingo',
    href: '/plant-bingo',
    signupLabel: 'Reserve a Plant Bingo seat',
    sessions: PLANT_BINGO_SESSIONS,
  }),
  'spring-soil-garden-class-2027-02-06': Object.freeze({
    key: 'spring-soil-garden-class-2027-02-06',
    slug: 'garden-class-1',
    name: 'Garden Class #1: Soil Health & Spring Prep',
    shortName: 'Garden Class #1',
    kicker: 'Garden Class #1',
    startsAt: '2027-02-06T10:00:00-07:00',
    endsAt: null,
    whenLabel: 'Saturday, February 6, 2027',
    detail: 'Soil Health & Spring Prep with Master Gardener Elise.',
    locationName: 'Soil Seed & Water',
    locationAddress: '1634 N 19th Ave, Phoenix, AZ 85009',
    tentative: false,
    defaultSelected: false,
    customerType: 'garden-class',
    href: '/events/garden-class-1',
    signupLabel: 'Reserve a class seat',
  }),
  'valentines-plant-exchange-2027-02-13': Object.freeze({
    key: 'valentines-plant-exchange-2027-02-13',
    slug: 'valentines-plant-exchange',
    name: "Valentine's Community Plant Exchange",
    shortName: 'Plant Exchange',
    kicker: 'Community event',
    startsAt: '2027-02-13T10:00:00-07:00',
    endsAt: null,
    whenLabel: 'Saturday, February 13, 2027',
    detail: 'Bring a plant, take a plant, and spend a Saturday morning at the Soil Seed & Water yard.',
    locationName: 'Soil Seed & Water Yard',
    locationAddress: '1634 N 19th Ave, Phoenix, AZ 85009',
    tentative: false,
    defaultSelected: false,
    customerType: 'plant-exchange',
    href: '/events/valentines-plant-exchange',
    signupLabel: 'Save my exchange spot',
  }),
  'garden-class-2-2027-04-24': Object.freeze({
    key: 'garden-class-2-2027-04-24',
    slug: 'garden-class-2',
    name: 'Garden Class #2: Spring Desert Gardening',
    shortName: 'Garden Class #2',
    kicker: 'Garden Class',
    startsAt: '2027-04-24T10:00:00-07:00',
    endsAt: null,
    whenLabel: 'Saturday, April 24, 2027',
    detail: 'Spring Desert Gardening for Arizona yards, beds, and containers.',
    locationName: 'Soil Seed & Water',
    locationAddress: '1634 N 19th Ave, Phoenix, AZ 85009',
    tentative: false,
    defaultSelected: false,
    customerType: 'garden-class',
    href: '/events/garden-class-2',
    signupLabel: 'Reserve a class seat',
  }),
  'fall-planting-garden-class-2027-09-18': Object.freeze({
    key: 'fall-planting-garden-class-2027-09-18',
    slug: 'fall-garden-class',
    name: 'Fall Garden Class',
    shortName: 'Fall Garden Class',
    kicker: 'Garden Class',
    startsAt: '2027-09-18T10:00:00-07:00',
    endsAt: null,
    whenLabel: 'Saturday, September 18, 2027',
    detail: 'A Saturday fall garden class. Details will be confirmed closer to the date.',
    locationName: 'Soil Seed & Water',
    locationAddress: '1634 N 19th Ave, Phoenix, AZ 85009',
    tentative: true,
    defaultSelected: false,
    customerType: 'garden-class',
    href: '/events/fall-garden-class',
    signupLabel: 'Reserve a class seat',
  }),
  'garden-live-2027': Object.freeze({
    key: 'garden-live-2027',
    slug: 'garden-live',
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
    href: '/events/garden-live',
    signupLabel: 'Join Garden Live updates',
  }),
});

export const PLANT_BINGO_PAGE_EVENT_KEYS = Object.freeze([
  'plant-bingo-2027-01-23',
  'spring-soil-garden-class-2027-02-06',
  'garden-class-2-2027-04-24',
  'fall-planting-garden-class-2027-09-18',
  'garden-live-2027',
]);

export const EVENTS_HUB_KEYS = Object.freeze([
  'maricopa-home-garden-show-2027',
  'plant-bingo-2027-01-23',
  'spring-soil-garden-class-2027-02-06',
  'valentines-plant-exchange-2027-02-13',
  'garden-class-2-2027-04-24',
  'fall-planting-garden-class-2027-09-18',
]);

export const DEFAULT_PLANT_BINGO_RSVP_KEYS = Object.freeze(['plant-bingo-2027-01-23']);

export function getSswEvent(key) {
  return SSW_EVENT_CATALOG[String(key || '').trim()] || null;
}

export function getSswEventBySlug(slug) {
  const needle = String(slug || '').trim().toLowerCase();
  return Object.values(SSW_EVENT_CATALOG).find((event) => event.slug === needle) || null;
}

export function listSswEvents(keys = PLANT_BINGO_PAGE_EVENT_KEYS) {
  return keys.map((key) => getSswEvent(key)).filter(Boolean);
}

export function listEventsHub() {
  return listSswEvents(EVENTS_HUB_KEYS);
}

export function publicEventSummary(event) {
  if (!event) return null;
  return {
    key: event.key,
    slug: event.slug,
    name: event.name,
    whenLabel: event.whenLabel,
    tentative: Boolean(event.tentative),
    startsAt: event.startsAt,
    href: event.href,
    locationName: event.locationName,
    locationAddress: event.locationAddress,
    detail: event.detail,
    kicker: event.kicker,
    signupLabel: event.signupLabel,
  };
}

export function getPlantBingoSession(sessionKey) {
  return PLANT_BINGO_SESSIONS.find((session) => session.key === String(sessionKey || '').trim()) || null;
}

export function normalizePlantBingoSessionKey(value) {
  const key = String(value || '').trim().toLowerCase();
  if (key === 'session-1' || key === '1' || key === 'session1') return 'session-1';
  if (key === 'session-2' || key === '2' || key === 'session2') return 'session-2';
  return '';
}

export const PLANT_BINGO_PRIZE_PLANTS = Object.freeze([
  {
    id: 'golden-pothos',
    name: 'Golden Pothos',
    image: '/images/plant-bingo-prizes/golden-pothos.jpg',
    alt: 'Golden Pothos in a round glass planter on a cream studio backdrop',
    verifiedPhoto: true,
    width: 480,
    height: 640,
  },
  {
    id: 'snake-plant',
    name: 'Snake Plant',
    image: '/images/plant-bingo-prizes/snake-plant.jpg',
    alt: 'Snake Plant in a tall glass planter on a cream studio backdrop',
    verifiedPhoto: true,
    width: 480,
    height: 640,
  },
  {
    id: 'spider-plant',
    name: 'Spider Plant',
    image: '/images/plant-bingo-prizes/spider-plant.jpg',
    alt: 'Spider Plant in a dark urn planter on a cream studio backdrop',
    verifiedPhoto: true,
    width: 480,
    height: 640,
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
    image: '/images/plant-bingo-prizes/dark-alocasia.jpg',
    alt: 'Dark Alocasia in a dark planter on a cream studio backdrop',
    verifiedPhoto: true,
    width: 480,
    height: 640,
  },
  {
    id: 'pink-variegated-philodendron',
    name: 'Pink Variegated Philodendron',
    image: '/images/plant-bingo-prizes/pink-variegated-philodendron.jpg',
    alt: 'Pink Variegated Philodendron in a glass planter on a cream studio backdrop',
    verifiedPhoto: true,
    width: 480,
    height: 640,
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
    image: '/images/plant-bingo-prizes/polka-dot-begonia.jpg',
    alt: 'Polka Dot Begonia in a yellow planter on a cream studio backdrop',
    verifiedPhoto: true,
    width: 480,
    height: 640,
  },
  {
    id: 'variegated-monstera',
    name: 'Variegated Monstera',
    image: '/images/plant-bingo-prizes/variegated-monstera-main-prize.jpg',
    alt: 'Variegated Monstera main prize in a glass planter on a cream studio backdrop',
    verifiedPhoto: true,
    width: 600,
    height: 661,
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
