/**
 * Soil mix and application-rate calculator.
 * Confirmed Mike McMahon rates are used where locked.
 * Open-conflict products keep the live catalog usage text instead of a hardcoded rate.
 */

export const PROJECT_TYPES = [
  { id: 'clay', label: 'Clay soil', audience: 'Landscapers and homeowners' },
  { id: 'silt', label: 'Silty soil', audience: 'Farms and landscapes' },
  { id: 'sand', label: 'Sandy / drought soil', audience: 'Desert landscapes' },
  { id: 'raised-bed', label: 'Raised bed', audience: 'Homeowners and growers' },
  { id: 'container', label: 'Containers', audience: 'Nurseries and homeowners' },
  { id: 'turf', label: 'Turf / lawn', audience: 'Landscapers and turf managers' },
  { id: 'trees', label: 'Trees and shrubs', audience: 'Landscapers and orchards' },
  { id: 'general-bed', label: 'General garden bed', audience: 'Homeowners' },
];

const CUP_LB = 0.5;
const COMPOST_LB_PER_CY = 1000;
const BAG_CF = 1;

function round(value, digits = 2) {
  const factor = 10 ** digits;
  return Math.round((Number(value) + Number.EPSILON) * factor) / factor;
}

function bagsFromCubicFeet(cubicFeet) {
  return Math.max(1, Math.ceil(cubicFeet / BAG_CF));
}

function quantityFromPounds(pounds) {
  const cubicYards = pounds / COMPOST_LB_PER_CY;
  return {
    pounds: round(pounds, 1),
    cubicYards: round(cubicYards, 2),
    tons: round(pounds / 2000, 2),
    bags: bagsFromCubicFeet(cubicYards * 27),
  };
}

export function calculateApplication({
  projectType,
  areaSqFt = 0,
  lengthFt = 0,
  widthFt = 0,
  depthIn = 0,
  containerGallons = 0,
  containerCount = 1,
  clayRate = 'typical',
  liveUsageBySlug = {},
} = {}) {
  const area = Number(areaSqFt) > 0 ? Number(areaSqFt) : Number(lengthFt) * Number(widthFt);
  const notes = [];

  if (projectType === 'clay') {
    const tonsPerAcre = clayRate === 'light' ? 5 : clayRate === 'heavy' ? 15 : 10;
    const pounds = (tonsPerAcre * 2000 * (area || 0)) / 43560;
    return {
      productName: 'Clay Cure',
      productSlug: 'clay-cure',
      rateLabel: `${tonsPerAcre} tons/acre (confirmed range 5–15 tons/acre, about 230–690 lb/1,000 sq ft)`,
      rateSource: 'confirmed',
      quantity: quantityFromPounds(pounds),
      cta: area >= 2000 ? 'quote' : 'order',
      notes: ['Verified Soil Seed & Water field rate: 5–15 tons per acre on clay soils.'],
    };
  }

  if (projectType === 'silt') {
    const cups = area || 0;
    const pounds = cups * CUP_LB;
    return {
      productName: 'Silky Silt Saver',
      productSlug: 'silky-silt-saver',
      rateLabel: '1 cup per square foot (confirmed)',
      rateSource: 'confirmed',
      quantity: quantityFromPounds(pounds),
      cta: area >= 2000 ? 'quote' : 'order',
      notes: ['Batch recipe totals 2,000 lb, with 1,490 lb dairy compost.'],
    };
  }

  if (projectType === 'sand') {
    const usage = liveUsageBySlug['desert-defender'] ||
      'Mix 1 part Desert Defender with 4 parts existing soil, or top-dress 1/2 inch.';
    const cubicFeet = (area || 0) * (0.5 / 12);
    return {
      productName: 'Desert Defender',
      productSlug: 'desert-defender',
      rateLabel: usage,
      rateSource: 'catalog',
      quantity: {
        pounds: round(cubicFeet * (COMPOST_LB_PER_CY / 27), 1),
        cubicYards: round(cubicFeet / 27, 2),
        tons: round((cubicFeet * (COMPOST_LB_PER_CY / 27)) / 2000, 2),
        bags: bagsFromCubicFeet(cubicFeet),
      },
      cta: 'quote',
      notes: ['Desert Defender currently-sold status is still an open confirmation item. Quantity assumes a 1/2 inch top-dress.'],
    };
  }

  if (projectType === 'raised-bed' || projectType === 'container') {
    let cubicFeet = 0;
    if (projectType === 'container') {
      cubicFeet = (Number(containerGallons) || 0) * (Number(containerCount) || 1) * 0.1337;
    } else {
      const depth = Number(depthIn) > 0 ? Number(depthIn) : 12;
      cubicFeet = (area || 0) * (depth / 12);
    }
    return {
      productName: projectType === 'container' ? 'PlantPal or Garden Craft' : 'Garden Craft',
      productSlug: projectType === 'container' ? 'plantpal' : 'garden-craft',
      rateLabel:
        projectType === 'container'
          ? 'Fill containers with the growing mix. PlantPal main use stays catalog-driven; Garden Craft is the flagship planter/container blend.'
          : 'Fill the raised bed with Garden Craft as the primary growing substrate.',
      rateSource: projectType === 'container' ? 'mixed' : 'confirmed',
      quantity: {
        pounds: round(cubicFeet * (COMPOST_LB_PER_CY / 27), 1),
        cubicYards: round(cubicFeet / 27, 2),
        tons: round((cubicFeet * (COMPOST_LB_PER_CY / 27)) / 2000, 2),
        bags: bagsFromCubicFeet(cubicFeet),
      },
      cta: cubicFeet >= 54 ? 'quote' : 'order',
      notes: ['Volume uses finished bed or container capacity. Confirm bag size at checkout or with the yard.'],
    };
  }

  if (projectType === 'turf') {
    const pounds = ((area || 0) / 1000) * 60;
    return {
      productName: 'Turf Daddy Blend',
      productSlug: 'turf-daddy-blend',
      rateLabel: '1/4–1/2 inch, about 60 lb per 1,000 sq ft (confirmed)',
      rateSource: 'confirmed',
      quantity: quantityFromPounds(pounds),
      cta: area >= 5000 ? 'quote' : 'order',
      notes: ['Use for overseed, after thatching, or after aerating.'],
    };
  }

  if (projectType === 'trees') {
    const holeDepth = Number(depthIn) > 0 ? Number(depthIn) : 18;
    const holeArea = area || 9;
    const holeCubicFeet = holeArea * (holeDepth / 12);
    const blendCubicFeet = holeCubicFeet / 4;
    return {
      productName: 'Artemis Root Boost',
      productSlug: 'artemis-root-boost-blend',
      rateLabel: 'Backfill 1 part Artemis with 3 parts native soil (1:2 if soil is degraded). Confirmed.',
      rateSource: 'confirmed',
      quantity: {
        pounds: round(blendCubicFeet * (COMPOST_LB_PER_CY / 27), 1),
        cubicYards: round(blendCubicFeet / 27, 2),
        tons: round((blendCubicFeet * (COMPOST_LB_PER_CY / 27)) / 2000, 2),
        bags: bagsFromCubicFeet(blendCubicFeet),
      },
      cta: 'quote',
      notes: ['Equal-parts backfill is retired. Enter the planting-hole area, or leave area blank to estimate one 3×3 ft hole.'],
    };
  }

  const usage = liveUsageBySlug['simons-gold'] ||
    'Use the current Simon\'s Gold directions published on the product page. The application rate is still an open confirmation item.';
  notes.push('Simon\'s Gold rate remains data-driven from the live catalog until Rodolfo confirms the current rate.');
  const depth = Number(depthIn) > 0 ? Number(depthIn) : 2;
  const cubicFeet = (area || 0) * (depth / 12);
  return {
    productName: "Simon's Gold",
    productSlug: 'simons-gold',
    rateLabel: usage,
    rateSource: 'catalog',
    quantity: {
      pounds: round(cubicFeet * (COMPOST_LB_PER_CY / 27), 1),
      cubicYards: round(cubicFeet / 27, 2),
      tons: round((cubicFeet * (COMPOST_LB_PER_CY / 27)) / 2000, 2),
      bags: bagsFromCubicFeet(cubicFeet),
    },
    cta: area >= 2000 ? 'quote' : 'order',
    notes,
  };
}
