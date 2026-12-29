/**
 * Mike McMahon confirmed product copy (Dec 19, 2026 audit + Sonoran Planting Guide v9.2).
 * Confirmed items overlay live/fallback product records.
 * Open-conflict items stay data-driven from Supabase; this module only retires outdated names
 * and withdrawn phrases that Mike already asked to remove.
 */

const TEXT_FIELDS = [
  'name',
  'description',
  'ingredients',
  'usage',
  'recommendedUses',
  'recommended_uses',
  'story',
  'features',
  'productType',
  'product_type',
  'displayTitle',
  'display_title',
  'marketingTitle',
  'marketing_title',
  'seoKeywords',
  'seo_keywords',
  'marketingNote',
  'marketing_note',
];

const NAME_REPLACEMENTS = [
  [/Dan['’]s Gold(?: Dairy Compost)?/gi, "Simon's Gold"],
  [/Dans Gold/gi, "Simon's Gold"],
  [/Dan['’]s Drought Mix/gi, 'Desert Defender'],
  [/Dan['’]s Drought/gi, 'Desert Defender'],
  [/Soil Craft(?: Garden(?: & Planter)? Blend)?/gi, 'Garden Craft'],
  [/Flagship Premium Soil/gi, 'Garden Craft'],
  [/Mycorrhizal Root Stimulator/gi, 'Artemis Root Boost'],
  [/Trackaderma/gi, 'Trichoderma'],
];

const WITHDRAWN_PHRASE_REPLACEMENTS = [
  [/100%\s*biochar/gi, '20% biochar and 80% dairy compost'],
  [/2\s*:\s*1\s*compost\s*:\s*biochar/gi, '20% biochar and 80% dairy compost'],
];

export const CONFIRMED_PRODUCT_OVERLAYS = {
  1002: {
    match: ['amazonian dark earth', 'amazonian-dark-earth'],
    ingredients: '20% biochar, 80% dairy compost',
    usage:
      'Amazonian Dark Earth is 20% biochar blended with 80% dairy compost. Fold into the top 6 inches of soil, or top-dress directly. Water thoroughly after application.',
    recommendedUses: 'Organic matter, stable carbon, long-term soil building, compost-charged biochar',
    description:
      'Amazonian Dark Earth blends 20% biochar with 80% dairy compost so the biochar arrives already charged. Use it to add organic matter and stable carbon to beds, orchards, and fields.',
  },
  1015: {
    match: ['clay cure', 'clay-cure'],
    ingredients:
      'Per 2,000 lb batch: dairy compost 1,630 lb, high-quality vermicompost 120 lb, zeolite 100 lb, SK Microsource 100 lb, humic/fulvic acids 40 lb, biochar 10 lb',
    usage:
      'Apply Clay Cure at 5–15 tons per acre (about 230–690 lb per 1,000 sq ft). Work into clay soil, then water thoroughly. Do not use the withdrawn 1 cup per sq ft or 5 lb per 1,000 sq ft rates.',
    recommendedUses: 'Clay soil correction, drainage improvement, garden bed and field amendment',
  },
  102: {
    match: ['clay cure silt soil drought blend'],
    ingredients:
      'Per 2,000 lb batch: dairy compost 1,630 lb, high-quality vermicompost 120 lb, zeolite 100 lb, SK Microsource 100 lb, humic/fulvic acids 40 lb, biochar 10 lb',
    usage:
      'Apply Clay Cure at 5–15 tons per acre (about 230–690 lb per 1,000 sq ft). Work into clay soil, then water thoroughly.',
  },
  1014: {
    match: ['silky silt saver', 'silky-silt-saver'],
    ingredients:
      'Per 2,000 lb batch: dairy compost 1,490 lb, plus high-quality vermicompost, zeolite, SK Microsource, humic/fulvic acids, and biochar',
    usage:
      'Spread Silky Silt Saver evenly at 1 cup per square foot. Incorporate into the top 1/2 inch of soil or mix with compost, then water thoroughly.',
    recommendedUses: 'Silt soil correction, drought preparation, field amendment. 2,000 lb batch recipe.',
  },
  117: {
    match: ['silky silt saver silt soil drought blend'],
    ingredients:
      'Per 2,000 lb batch: dairy compost 1,490 lb, plus high-quality vermicompost, zeolite, SK Microsource, humic/fulvic acids, and biochar',
    usage:
      'Spread Silky Silt Saver evenly at 1 cup per square foot. Incorporate into the top 1/2 inch of soil or mix with compost, then water thoroughly.',
  },
  1005: {
    match: ['artemis root boost blend', 'artemis-root-boost-blend', 'artemis'],
    ingredients: '75% dairy compost, 25% SK Microsource volcanic tuff',
    usage:
      'When planting trees and shrubs, backfill 1 part Artemis Root Boost with 3 parts native soil (1:2 if the soil is degraded). Top-dress 1–2 inches and work into the top 2 inches. Water thoroughly after planting.',
    recommendedUses: 'Tree and shrub planting backfill at 1:3 with native soil, root-zone top-dressing',
  },
  99: {
    match: ['artemis root boost'],
    ingredients: '75% dairy compost, 25% SK Microsource volcanic tuff',
    usage:
      'When planting trees and shrubs, backfill 1 part Artemis Root Boost with 3 parts native soil (1:2 if the soil is degraded). Top-dress 1–2 inches and work into the top 2 inches. Water thoroughly after planting.',
  },
  2004: {
    match: ['flower flourish', 'flower-flourish'],
    ingredients:
      'Coco coir, dairy and chicken compost at 23%, perlite, vermiculite, zeolite, clear amino acid',
    description:
      'Flower Flourish is the interior flowering mix. Dairy and chicken compost is held at 23% so the recipe totals 100%. Use as a standalone potting mix for containers and hanging baskets.',
  },
  107: {
    match: ['flower flourish flowering plant potting mix'],
    ingredients:
      'Coco coir, dairy and chicken compost at 23%, perlite, vermiculite, zeolite, clear amino acid',
  },
  4000: {
    match: ['superbooster'],
    ingredients:
      "Simon's Gold dairy compost, pre-composted wood fiber, high-quality vermicompost, biochar, kelp meal, zeolite, Azomite, SK Microsource volcanic tuff, cyanobacteria, Bioblend (Trichoderma root shield), mycorrhizal endo package, micronutrient package (manganese, iron, magnesium, boron, zinc, calcium, molybdenum, cobalt, copper)",
  },
  121: {
    match: ['superbooster'],
    ingredients:
      "Simon's Gold dairy compost, pre-composted wood fiber, high-quality vermicompost, biochar, kelp meal, zeolite, Azomite, SK Microsource volcanic tuff, cyanobacteria, Bioblend (Trichoderma root shield), mycorrhizal endo package, micronutrient package (manganese, iron, magnesium, boron, zinc, calcium, molybdenum, cobalt, copper)",
  },
  136: {
    match: ['carbo charge', 'carbo-charge'],
    usage:
      'Carbo Charge is the fall application. Apply 1 cup per square foot in fall, work into the top 1/2 inch, and water in.',
    recommendedUses: 'Fall and dormant-season soil prep, root carbohydrate support',
  },
  1004: {
    match: ['turf daddy blend', 'turf-daddy-blend'],
    usage:
      'Broadcast Turf Daddy Blend over turf at 1/4–1/2 inch (about 60 lb per 1,000 sq ft) for overseed, after thatching, or after aerating. Water thoroughly after application.',
    recommendedUses: 'Turf overseed topdressing, post-aeration amendment, lawn renovation',
  },
  126: {
    match: ['cannabag'],
    ingredients: 'SuperBooster 11.1%, clean wood fiber 88.9%',
    usage:
      'CannaBag is a ready-to-use cannabis potting soil. Fill containers 12–18 inches deep and plant directly. Water thoroughly after planting.',
  },
  2001: {
    match: ['cannabag'],
    ingredients: 'SuperBooster 11.1%, clean wood fiber 88.9%',
    usage:
      'CannaBag is a ready-to-use cannabis potting soil. Fill containers 12–18 inches deep and plant directly. Water thoroughly after planting.',
  },
  137: {
    match: ['soil craft', 'soil-craft', 'garden craft', 'garden-craft'],
    name: 'Garden Craft',
    displayTitle: 'Garden Craft',
    display_title: 'Garden Craft',
    ingredients: 'SuperBooster, vermicompost, pre-composted wood fiber',
    usage:
      'Garden Craft is the flagship potting soil. Fill containers, raised planters, or pots and plant directly. Water thoroughly after planting.',
    description:
      'Garden Craft is the flagship Soil Seed & Water potting blend: SuperBooster, vermicompost, and pre-composted wood fiber for raised planters and containers.',
    recommendedUses: 'Raised planters, containers, primary growing substrate',
  },
  1013: {
    match: ['desert defender', 'desert-defender'],
    usage:
      'Mix 1 part Desert Defender with 4 parts existing soil for new plantings or garden beds. For established plants, top-dress with a 1/2 inch layer and gently work into the soil surface. Water thoroughly after application.',
  },
  130: {
    match: ['desert defender'],
    usage:
      'Mix 1 part Desert Defender with 4 parts existing soil for new plantings or garden beds. For established plants, top-dress with a 1/2 inch layer and gently work into the soil surface. Water thoroughly after application.',
  },
};

const OPEN_CONFLICT_IDS = new Set([
  1000, // Simon's Gold rate
  1001, // Mikey's Worm Poop rate
  4000, // SuperBooster rate (cyanobacteria locked above)
  1009, // Stoned Ape's Blend
  1003, // Tee Top formula
  111, // PlantPal name/formula/main use
  103, // Cultivator's Rose Blend
  114, // PropaGrow
  112, // PlugBoost
  134, // Nature's Blanket name/depth
  3000, // Nature's Blanket Premium name/depth
]);

function normalizeKey(value) {
  return String(value || '')
    .trim()
    .toLowerCase();
}

function replaceAllText(value) {
  if (typeof value !== 'string' || !value) return value;
  let next = value;
  for (const [pattern, replacement] of NAME_REPLACEMENTS) {
    next = next.replace(pattern, replacement);
  }
  for (const [pattern, replacement] of WITHDRAWN_PHRASE_REPLACEMENTS) {
    next = next.replace(pattern, replacement);
  }
  return next;
}

function findOverlay(product) {
  if (!product || typeof product !== 'object') return null;
  const id = Number(product.id);
  if (Number.isInteger(id) && CONFIRMED_PRODUCT_OVERLAYS[id]) {
    return CONFIRMED_PRODUCT_OVERLAYS[id];
  }
  const keys = [product.slug, product.name, product.displayTitle, product.display_title, product.productType, product.product_type]
    .map(normalizeKey)
    .filter(Boolean);
  for (const overlay of Object.values(CONFIRMED_PRODUCT_OVERLAYS)) {
    if (overlay.match?.some((token) => keys.includes(token))) return overlay;
  }
  return null;
}

export function sanitizeProductCopy(product) {
  if (!product || typeof product !== 'object') return product;
  const next = { ...product };
  for (const field of TEXT_FIELDS) {
    if (typeof next[field] === 'string') next[field] = replaceAllText(next[field]);
  }
  return next;
}

export function applyConfirmedProductCopy(product) {
  if (!product || typeof product !== 'object') return product;
  const sanitized = sanitizeProductCopy(product);
  const overlay = findOverlay(sanitized) || findOverlay(product);
  if (!overlay) return sanitized;

  const next = { ...sanitized };
  const assign = (camel, snake, value) => {
    if (value == null) return;
    next[camel] = value;
    if (snake) next[snake] = value;
  };

  assign('name', null, overlay.name);
  assign('displayTitle', 'display_title', overlay.displayTitle || overlay.display_title);
  assign('ingredients', null, overlay.ingredients);
  assign('usage', null, overlay.usage);
  assign('recommendedUses', 'recommended_uses', overlay.recommendedUses || overlay.recommended_uses);
  assign('description', null, overlay.description);

  return next;
}

export function isOpenConflictProduct(product) {
  const id = Number(product?.id);
  return OPEN_CONFLICT_IDS.has(id);
}

export const CONFIRMED_COPY_NOTES = {
  locked: [
    "Simon's Gold name",
    'Amazonian Dark Earth 20% biochar / 80% dairy compost',
    'Clay Cure 5–15 tons/acre',
    'Silky Silt Saver 2,000 lb batch and 1 cup/sq ft',
    'Artemis Root Boost 1:3 native soil',
    'Flower Flourish 23% dairy/chicken compost',
    'SuperBooster includes cyanobacteria',
    'Garden Craft flagship formula from Sonoran Planting Guide v9.2',
    'Carbo Charge fall timing',
    'Turf Daddy 1/4–1/2 inch',
    'CannaBag ready-to-use 12–18 in',
  ],
  openConflictStayDataDriven: [
    "Simon's Gold rate",
    "Mikey's Worm Poop rate",
    'SuperBooster rate and full ingredient amounts',
    "Stoned Ape's Blend formula and rate",
    'Tee Top Divot Repair formula',
    'PlantPal / PlantPal Plus name, formula, and main use',
    "Cultivator's Rose Blend extras and rate",
    'PropaGrow 6–8 in wording',
    'Carbo Charge ingredient list',
    'Mid-Summer Blend recipe and final name',
    'PlugBoost missing 0.45%',
    "Nature's Blanket official name and mix-in depth",
    'Desert Defender currently-sold status',
  ],
};
