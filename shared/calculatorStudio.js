/**
 * Product-first application studio for /calculator.
 * Confirmed Mike McMahon rates stay locked.
 * Open-conflict products keep live catalog directions and are labeled catalog guidance.
 */

import { sanitizeStudioCopy } from "./studioCopy.js";

const CUP_LB = 0.5;
const COMPOST_LB_PER_CY = 1000;

export const STUDIO_CATEGORIES = [
  { id: "all", label: "All products" },
  { id: "composts", label: "Composts & Biology" },
  { id: "blends", label: "Soil Blends" },
  { id: "mulches", label: "Mulches" },
  { id: "amendments", label: "Specialty Amendments" },
];

export const STUDIO_PROJECTS = [
  { id: "raised-bed", label: "Raised Bed", icon: "bed" },
  { id: "garden-plot", label: "Garden Plot", icon: "plot" },
  { id: "lawn", label: "Lawn / Turf", icon: "lawn" },
  { id: "trees", label: "Trees & Shrubs", icon: "tree" },
  { id: "pots", label: "Pots & Containers", icon: "pot" },
];

export const STUDIO_SOILS = [
  { id: "clay", label: "Clay" },
  { id: "silt", label: "Silt" },
  { id: "sand", label: "Sand" },
  { id: "general", label: "General" },
];

function round(value, digits = 2) {
  const factor = 10 ** digits;
  return Math.round((Number(value) + Number.EPSILON) * factor) / factor;
}

function bagsFromCubicFeet(cubicFeet, bagCf) {
  if (!(cubicFeet > 0)) return 0;
  return Math.max(1, Math.ceil(cubicFeet / bagCf));
}

function quantityFromCubicFeet(cubicFeet, bagCf, poundsPerCf = COMPOST_LB_PER_CY / 27) {
  const pounds = cubicFeet * poundsPerCf;
  return {
    pounds: round(pounds, 1),
    cubicYards: round(cubicFeet / 27, 2),
    tons: round(pounds / 2000, 2),
    bags: bagsFromCubicFeet(cubicFeet, bagCf),
    cups: 0,
    cubicFeet: round(cubicFeet, 2),
  };
}

function quantityFromPounds(pounds, bagCf) {
  const cubicYards = pounds / COMPOST_LB_PER_CY;
  return {
    pounds: round(pounds, 1),
    cubicYards: round(cubicYards, 2),
    tons: round(pounds / 2000, 2),
    bags: bagsFromCubicFeet(cubicYards * 27, bagCf),
    cups: 0,
    cubicFeet: round(cubicYards * 27, 2),
  };
}

function quantityFromCups(cups, bagCf) {
  const pounds = cups * CUP_LB;
  const next = quantityFromPounds(pounds, bagCf);
  next.cups = Math.ceil(cups);
  return next;
}

const STEPS = {
  compost: [
    { title: "Depth", body: "Spread the catalog top-dress depth, or mix into the planting zone as the live product page directs." },
    { title: "Mixing ratio", body: "Keep the published catalog directions. Do not invent a new field rate." },
    { title: "Timing & watering", body: "Apply, then water thoroughly so the compost settles into the root zone." },
    { title: "Arizona tip", body: "In desert heat, water the same day and keep the surface from baking dry." },
  ],
  fill: [
    { title: "Depth", body: "Fill the bed or container to the planting depth you set on the slider." },
    { title: "Mixing ratio", body: "Use as a complete growing mix. No native-soil blend is required for a filled planter." },
    { title: "Timing & watering", body: "Plant, then water until the mix settles and drains freely." },
    { title: "Arizona tip", body: "Containers dry fast in Phoenix sun. Check moisture daily in summer." },
  ],
  mulch: [
    { title: "Depth", body: "Spread the mulch layer shown on the diagram. Catalog guidance is typically 2–3 inches." },
    { title: "Mixing ratio", body: "Keep mulch on the surface. Pull it a few inches back from trunks and stems." },
    { title: "Timing & watering", body: "Water the soil first, then mulch, then water again to settle the fiber." },
    { title: "Arizona tip", body: "Mulch is the desert moisture lock. Refresh thin spots before peak summer." },
  ],
  clay: [
    { title: "Depth", body: "Work Clay Cure into the clay soil. Do not leave it sitting as a dry crust." },
    { title: "Mixing ratio", body: "Stay inside the confirmed 5–15 tons per acre range. Withdrawn cup and pound rates are not used." },
    { title: "Timing & watering", body: "Apply, then water thoroughly so the blend settles into the clay." },
    { title: "Arizona tip", body: "Clay bakes hard in desert heat. Water the same day and keep the surface from crusting." },
  ],
  cups: [
    { title: "Depth", body: "Spread evenly, then incorporate into the top 1/2 inch or mix with compost." },
    { title: "Mixing ratio", body: "Use the confirmed 1 cup per square foot rate." },
    { title: "Timing & watering", body: "Water thoroughly after application." },
    { title: "Arizona tip", body: "Apply in the cooler morning, then water before the desert sun dries the surface." },
  ],
  turf: [
    { title: "Depth", body: "Broadcast at 1/4–1/2 inch, about 60 lb per 1,000 sq ft." },
    { title: "Mixing ratio", body: "Use after aerating, thatching, or overseeding. Do not bury the turf crown." },
    { title: "Timing & watering", body: "Water thoroughly after application." },
    { title: "Arizona tip", body: "Water early so the top-dress stays in the aeration holes through the heat of the day." },
  ],
};

function product(entry) {
  return {
    bagCf: 1,
    orderable: true,
    quotePreferred: false,
    defaultProject: "garden-plot",
    defaultSoil: "general",
    defaultDepthIn: 2,
    defaultLengthFt: 8,
    defaultWidthFt: 4,
    defaultPotCount: 4,
    defaultPotGallons: 5,
    defaultTreeCount: 2,
    pillars: { nutrients: 3, structure: 3, biology: 3 },
    steps: STEPS.compost,
    ...entry,
  };
}

export const STUDIO_PRODUCTS = [
  product({
    slug: "simons-gold",
    name: "Simon's Gold",
    category: "composts",
    categoryLabel: "Composts & Biology",
    image: "/images/optimized/compost-texture-look.jpg",
    bagImage: "/images/optimized/simons-gold-lifestyle.jpg",
    href: "/products/simons-gold",
    whatItDoes: "Dairy compost that feeds beds, trees, and planted areas with slow-release organic matter.",
    pillars: { nutrients: 5, structure: 4, biology: 4 },
    calcMode: "catalog-depth",
    rateSource: "catalog",
    fallbackUsage: "Mix equal parts Simon's Gold with existing soil or planting soil when planting. Top dress plants, windrows, and trees with 1–2 inches of Simon's Gold.",
    defaultDepthIn: 2,
    orderable: true,
  }),
  product({
    slug: "mikeys-worm-poop",
    name: "Mikey's Worm Poop",
    category: "composts",
    categoryLabel: "Composts & Biology",
    image: "/images/optimized/worm-castting-product-texture.jpg",
    bagImage: "/images/optimized/mikeys-worm-poop-lifestyle.jpg",
    href: "/products/mikeys-worm-poop",
    whatItDoes: "High-quality vermicompost that feeds the root zone, holds moisture, and inoculates soil biology.",
    pillars: { nutrients: 4, structure: 3, biology: 5 },
    calcMode: "catalog-depth",
    rateSource: "catalog",
    fallbackUsage: "Follow the current Mikey's Worm Poop directions on the live product page. The published bag rate is still catalog guidance.",
    defaultDepthIn: 1,
  }),
  product({
    slug: "superbooster",
    name: "SuperBooster",
    category: "composts",
    categoryLabel: "Composts & Biology",
    image: "/images/optimized/concentrated-organic-amendment-fertilizer-product-look.jpg",
    bagImage: "/images/optimized/superbooster-lifestyle.jpg",
    href: "/products/superbooster",
    whatItDoes: "Concentrated amendment with dairy compost, pre-composted wood fiber, high-quality vermicompost, and confirmed cyanobacteria. Not a standalone potting soil.",
    pillars: { nutrients: 5, structure: 4, biology: 5 },
    calcMode: "catalog-depth",
    rateSource: "catalog",
    fallbackUsage: "Use the current SuperBooster directions on the live product page. The application rate remains catalog guidance.",
    defaultDepthIn: 0.5,
    quotePreferred: true,
  }),
  product({
    slug: "stoned-apes-blend",
    name: "Stoned Ape's Blend",
    category: "composts",
    categoryLabel: "Composts & Biology",
    image: "/images/optimized/stoned-apes-blend-lifestyle.jpg",
    bagImage: "/images/optimized/stoned-ape10lbs.jpg",
    href: "/products/stoned-apes-blend",
    whatItDoes: "Mycorrhizal top-dress. Formula amounts stay catalog-driven while the current recipe is confirmed.",
    pillars: { nutrients: 3, structure: 3, biology: 5 },
    calcMode: "catalog-depth",
    rateSource: "catalog",
    fallbackUsage: "Mix into the planting hole or root zone as the live catalog directs. Formula amounts remain catalog guidance.",
    defaultProject: "trees",
    defaultDepthIn: 1,
    quotePreferred: true,
  }),
  product({
    slug: "amazonian-dark-earth",
    name: "Amazonian Dark Earth",
    category: "composts",
    categoryLabel: "Composts & Biology",
    image: "/images/optimized/biochar-product-texture-look.jpg",
    bagImage: "/images/optimized/amazonian-dark-earth-lifestyle.jpg",
    href: "/products/amazonian-dark-earth",
    whatItDoes: "20% biochar blended with 80% dairy compost so the biochar arrives already charged.",
    pillars: { nutrients: 4, structure: 5, biology: 3 },
    calcMode: "confirmed-depth",
    rateSource: "confirmed",
    confirmedUsage: "Amazonian Dark Earth is 20% biochar blended with 80% dairy compost. Fold into the top 6 inches of soil, or top-dress directly. Water thoroughly after application.",
    defaultDepthIn: 1,
    mixDepthIn: 6,
  }),
  product({
    slug: "garden-craft",
    name: "Garden Craft",
    category: "blends",
    categoryLabel: "Soil Blends",
    image: "/images/optimized/default-potting-soil-texture.jpg",
    bagImage: "/images/garden-craft/garden-craft-1-5-cu-ft-label-v2.webp",
    href: "/products/garden-craft-blend",
    whatItDoes: "Flagship growing substrate: SuperBooster, high-quality vermicompost, and pre-composted wood fiber for raised planters and containers.",
    pillars: { nutrients: 4, structure: 5, biology: 5 },
    calcMode: "fill",
    rateSource: "confirmed",
    confirmedUsage: "Garden Craft is the flagship potting soil. Fill containers, raised planters, or pots and plant directly. Water thoroughly after planting.",
    bagCf: 1.5,
    defaultProject: "raised-bed",
    defaultDepthIn: 12,
    steps: STEPS.fill,
  }),
  product({
    slug: "plantpal",
    name: "PlantPal Plus",
    category: "blends",
    categoryLabel: "Soil Blends",
    image: "/images/optimized/default-potting-soil-texture.jpg",
    bagImage: "/images/optimized/plantpal-lifestyle.jpg",
    href: "/products/plantpal",
    whatItDoes: "All-stage nursery mix for seed starts, containers, and patio planters. Main use stays catalog-driven.",
    pillars: { nutrients: 4, structure: 4, biology: 4 },
    calcMode: "fill",
    rateSource: "catalog",
    fallbackUsage: "Fill pots and containers with PlantPal Plus and water in well. Main use stays catalog guidance.",
    bagCf: 1.5,
    defaultProject: "pots",
    defaultDepthIn: 10,
    steps: STEPS.fill,
  }),
  product({
    slug: "clay-cure",
    name: "Clay Cure",
    category: "blends",
    categoryLabel: "Soil Blends",
    image: "/product-illustrations/ssw-030-small.webp",
    bagImage: "/product-illustrations/ssw-030-small.webp",
    href: "/products/clay-cure",
    whatItDoes: "Drought compost for clay soils. Confirmed rate: 5–15 tons per acre.",
    pillars: { nutrients: 4, structure: 5, biology: 4 },
    calcMode: "clay-acre",
    rateSource: "confirmed",
    confirmedUsage: "Apply Clay Cure at 5–15 tons per acre (about 230–690 lb per 1,000 sq ft). Work into clay soil, then water thoroughly.",
    defaultSoil: "clay",
    defaultDepthIn: 1,
    quotePreferred: true,
    orderable: false,
    steps: STEPS.clay,
  }),
  product({
    slug: "silky-silt-saver",
    name: "Silky Silt Saver",
    category: "blends",
    categoryLabel: "Soil Blends",
    image: "/product-illustrations/ssw-029-small.webp",
    bagImage: "/product-illustrations/ssw-029-small.webp",
    href: "/products/silky-silt-saver",
    whatItDoes: "Drought compost for silty soils. Confirmed rate: 1 cup per square foot.",
    pillars: { nutrients: 4, structure: 4, biology: 4 },
    calcMode: "cups",
    rateSource: "confirmed",
    confirmedUsage: "Spread Silky Silt Saver evenly at 1 cup per square foot. Incorporate into the top 1/2 inch of soil or mix with compost, then water thoroughly.",
    defaultSoil: "silt",
    defaultDepthIn: 0.5,
    quotePreferred: true,
    orderable: false,
    steps: STEPS.cups,
  }),
  product({
    slug: "desert-defender",
    name: "Desert Defender",
    category: "blends",
    categoryLabel: "Soil Blends",
    image: "/images/optimized/compost-texture-look.jpg",
    bagImage: "/images/optimized/desert-defender-lifestyle.jpg",
    href: "/products/desert-defender",
    whatItDoes: "Drought compost for sandy soils. Mix 1 part Desert Defender with 4 parts existing soil, or top-dress 1/2 inch.",
    pillars: { nutrients: 4, structure: 4, biology: 4 },
    calcMode: "mix-ratio",
    rateSource: "confirmed",
    confirmedUsage: "Mix 1 part Desert Defender with 4 parts existing soil for new plantings or garden beds. For established plants, top-dress with a 1/2 inch layer and gently work into the soil surface. Water thoroughly after application.",
    defaultSoil: "sand",
    defaultDepthIn: 0.5,
    mixPartsProduct: 1,
    mixPartsNative: 4,
    quotePreferred: true,
  }),
  product({
    slug: "artemis-root-boost-blend",
    name: "Artemis Root Boost",
    category: "blends",
    categoryLabel: "Soil Blends",
    image: "/images/optimized/compost-texture-look.jpg",
    bagImage: "/images/optimized/artemis-root-boost-blend-lifestyle.jpg",
    href: "/products/artemis-root-boost-blend",
    whatItDoes: "Tree and shrub planting blend. Backfill 1 part Artemis Root Boost with 3 parts native soil.",
    pillars: { nutrients: 4, structure: 3, biology: 3 },
    calcMode: "tree-backfill",
    rateSource: "confirmed",
    confirmedUsage: "When planting trees and shrubs, backfill 1 part Artemis Root Boost with 3 parts native soil (1:2 if the soil is degraded). Top-dress 1–2 inches and work into the top 2 inches. Water thoroughly after planting.",
    defaultProject: "trees",
    defaultDepthIn: 18,
    mixPartsProduct: 1,
    mixPartsNative: 3,
    quotePreferred: true,
  }),
  product({
    slug: "oasis-blend",
    name: "Oasis Blend",
    category: "blends",
    categoryLabel: "Soil Blends",
    image: "/images/optimized/compost-texture-look.jpg",
    bagImage: "/images/optimized/oasis-blend-lifestyle.jpg",
    href: "/products/oasis-blend",
    whatItDoes: "Palm and date planting food, used at planting and as a top-dress.",
    pillars: { nutrients: 5, structure: 3, biology: 4 },
    calcMode: "catalog-depth",
    rateSource: "catalog",
    fallbackUsage: "Use the current Oasis Blend directions on the live product page.",
    defaultProject: "trees",
    defaultDepthIn: 2,
    quotePreferred: true,
  }),
  product({
    slug: "bacchus-blend",
    name: "Bacchus Blend",
    category: "blends",
    categoryLabel: "Soil Blends",
    image: "/images/optimized/compost-texture-look.jpg",
    bagImage: "/images/optimized/bacchus-blend-lifestyle.jpg",
    href: "/products/bacchus-blend",
    whatItDoes: "Vineyard blend for grapes, at planting and as a top-dress.",
    pillars: { nutrients: 5, structure: 3, biology: 4 },
    calcMode: "catalog-depth",
    rateSource: "catalog",
    fallbackUsage: "Use the current Bacchus Blend directions on the live product page.",
    defaultProject: "garden-plot",
    defaultDepthIn: 2,
    quotePreferred: true,
  }),
  product({
    slug: "seriokais-secret-blend",
    name: "Seriokai's Secret Blend",
    category: "blends",
    categoryLabel: "Soil Blends",
    image: "/images/optimized/compost-texture-look.jpg",
    bagImage: "/images/optimized/seriokais-secret-blend-lifestyle.jpg",
    href: "/products/seriokais-secret-blend",
    whatItDoes: "Avocado and citrus plant food, at planting and as a top-dress.",
    pillars: { nutrients: 5, structure: 3, biology: 4 },
    calcMode: "catalog-depth",
    rateSource: "catalog",
    fallbackUsage: "Use the current Seriokai's Secret Blend directions on the live product page.",
    defaultProject: "trees",
    defaultDepthIn: 2,
    quotePreferred: true,
  }),
  product({
    slug: "pomona-blend",
    name: "Pomona Blend",
    category: "blends",
    categoryLabel: "Soil Blends",
    image: "/images/optimized/compost-texture-look.jpg",
    bagImage: "/images/optimized/pomona-blend-lifestyle.jpg",
    href: "/products/pomona-blend",
    whatItDoes: "Pome and stone fruit plant food, at planting and as a top-dress.",
    pillars: { nutrients: 5, structure: 3, biology: 4 },
    calcMode: "catalog-depth",
    rateSource: "catalog",
    fallbackUsage: "Use the current Pomona Blend directions on the live product page.",
    defaultProject: "trees",
    defaultDepthIn: 2,
    quotePreferred: true,
  }),
  product({
    slug: "succulent-success",
    name: "Succulent Success",
    category: "blends",
    categoryLabel: "Soil Blends",
    image: "/images/optimized/default-potting-soil-texture.jpg",
    bagImage: "/product-illustrations/ssw-031-small.webp",
    href: "/products/succulent-success",
    whatItDoes: "Interior blend for succulents, cacti, and other low-water container plants.",
    pillars: { nutrients: 3, structure: 5, biology: 3 },
    calcMode: "fill",
    rateSource: "catalog",
    fallbackUsage: "Fill containers with Succulent Success and plant directly. Water sparingly.",
    defaultProject: "pots",
    defaultDepthIn: 6,
    steps: STEPS.fill,
    orderable: false,
    quotePreferred: true,
  }),
  product({
    slug: "tropic-treasure",
    name: "Tropic Treasure",
    category: "blends",
    categoryLabel: "Soil Blends",
    image: "/images/optimized/default-potting-soil-texture.jpg",
    bagImage: "/product-illustrations/ssw-032-small.webp",
    href: "/products/tropic-treasure",
    whatItDoes: "Interior blend for tropical and indoor plants.",
    pillars: { nutrients: 4, structure: 4, biology: 3 },
    calcMode: "fill",
    rateSource: "catalog",
    fallbackUsage: "Fill containers with Tropic Treasure and plant directly. Keep evenly moist.",
    defaultProject: "pots",
    defaultDepthIn: 8,
    steps: STEPS.fill,
    orderable: false,
    quotePreferred: true,
  }),
  product({
    slug: "flower-flourish",
    name: "Flower Flourish",
    category: "blends",
    categoryLabel: "Soil Blends",
    image: "/images/optimized/default-potting-soil-texture.jpg",
    bagImage: "/product-illustrations/ssw-033-small.webp",
    href: "/products/flower-flourish",
    whatItDoes: "Interior flowering mix. Dairy and chicken compost is held at 23%.",
    pillars: { nutrients: 4, structure: 4, biology: 3 },
    calcMode: "fill",
    rateSource: "confirmed",
    confirmedUsage: "Flower Flourish is the interior flowering mix. Dairy and chicken compost is held at 23%. Use as a standalone potting mix for containers and hanging baskets.",
    defaultProject: "pots",
    defaultDepthIn: 8,
    steps: STEPS.fill,
    orderable: false,
    quotePreferred: true,
  }),
  product({
    slug: "plugboost",
    name: "PlugBoost",
    category: "blends",
    categoryLabel: "Soil Blends",
    image: "/images/optimized/default-potting-soil-texture.jpg",
    bagImage: "/images/optimized/plugboost-lifestyle.jpg",
    href: "/products/plugboost",
    whatItDoes: "Seedling and plug starter mix. Tray depth stays catalog-driven.",
    pillars: { nutrients: 3, structure: 5, biology: 3 },
    calcMode: "fill",
    rateSource: "catalog",
    fallbackUsage: "Fill seed trays or pots with PlugBoost. Keep moist until seedlings are ready to transplant.",
    defaultProject: "pots",
    defaultDepthIn: 3,
    defaultPotGallons: 1,
    steps: STEPS.fill,
    quotePreferred: true,
  }),
  product({
    slug: "propagrow",
    name: "PropaGrow",
    category: "blends",
    categoryLabel: "Soil Blends",
    image: "/images/optimized/default-potting-soil-texture.jpg",
    bagImage: "/images/optimized/propagrow-lifestyle.jpg",
    href: "/products/propagrow",
    whatItDoes: "Propagation and rooting mix. Tray wording stays catalog-driven.",
    pillars: { nutrients: 3, structure: 5, biology: 3 },
    calcMode: "fill",
    rateSource: "catalog",
    fallbackUsage: "Fill propagation trays with PropaGrow. Keep moist until roots develop, then transplant.",
    defaultProject: "pots",
    defaultDepthIn: 3,
    defaultPotGallons: 1,
    steps: STEPS.fill,
    quotePreferred: true,
  }),
  product({
    slug: "cannabag",
    name: "CannaBag",
    category: "blends",
    categoryLabel: "Soil Blends",
    image: "/images/optimized/default-potting-soil-texture.jpg",
    bagImage: "/images/optimized/cannabag10lbs.jpg",
    href: "/products/cannabag",
    whatItDoes: "Ready-to-use cannabis potting soil. Fill containers 12–18 inches deep and plant directly.",
    pillars: { nutrients: 4, structure: 5, biology: 4 },
    calcMode: "fill",
    rateSource: "confirmed",
    confirmedUsage: "CannaBag is a ready-to-use cannabis potting soil. Fill containers 12–18 inches deep and plant directly. Water thoroughly after planting.",
    defaultProject: "pots",
    defaultDepthIn: 15,
    defaultPotGallons: 15,
    steps: STEPS.fill,
    orderable: false,
    quotePreferred: true,
  }),
  product({
    slug: "turf-daddy-blend",
    name: "Turf Daddy Blend",
    category: "blends",
    categoryLabel: "Soil Blends",
    image: "/images/optimized/compost-texture-look.jpg",
    bagImage: "/images/optimized/turf-daddy-blend-lifestyle.jpg",
    href: "/products/turf-daddy-blend",
    whatItDoes: "Turf overseed and transition top-dress at 1/4–1/2 inch.",
    pillars: { nutrients: 4, structure: 3, biology: 4 },
    calcMode: "turf",
    rateSource: "confirmed",
    confirmedUsage: "Broadcast Turf Daddy Blend over turf at 1/4–1/2 inch (about 60 lb per 1,000 sq ft) for overseed, after thatching, or after aerating. Water thoroughly after application.",
    defaultProject: "lawn",
    defaultDepthIn: 0.5,
    defaultLengthFt: 20,
    defaultWidthFt: 10,
    steps: STEPS.turf,
  }),
  product({
    slug: "tee-top-divot-repair-blend",
    name: "Tee Top Divot Repair Blend",
    category: "blends",
    categoryLabel: "Soil Blends",
    image: "/images/optimized/compost-texture-look.jpg",
    bagImage: "/images/optimized/tee-top-divot-repair-blend-lifestyle.jpg",
    href: "/products/tee-top-divot-repair-blend",
    whatItDoes: "Golf course divot repair mix. Formula stays catalog-driven.",
    pillars: { nutrients: 3, structure: 4, biology: 3 },
    calcMode: "catalog-depth",
    rateSource: "catalog",
    fallbackUsage: "Fill divots level with the blend, press firmly, and water. Use the live catalog directions.",
    defaultProject: "lawn",
    defaultDepthIn: 1,
    quotePreferred: true,
  }),
  product({
    slug: "cultivators-rose-blend",
    name: "Cultivator's Rose Blend",
    category: "blends",
    categoryLabel: "Soil Blends",
    image: "/images/optimized/compost-texture-look.jpg",
    bagImage: "/images/optimized/cultivators-rose-blend-lifestyle.jpg",
    href: "/products/cultivators-rose-blend",
    whatItDoes: "Organic rose plant food. Extras and rate stay catalog-driven.",
    pillars: { nutrients: 5, structure: 3, biology: 3 },
    calcMode: "catalog-depth",
    rateSource: "catalog",
    fallbackUsage: "Use the current Cultivator's Rose Blend directions on the live product page.",
    defaultProject: "garden-plot",
    defaultDepthIn: 0.5,
    quotePreferred: true,
  }),
  product({
    slug: "natures-blanket",
    name: "Nature's Blanket",
    category: "mulches",
    categoryLabel: "Mulches",
    image: "/images/optimized/mulch-texture-hand.jpg",
    bagImage: "/images/optimized/natures-blanket-lifestyle.jpg",
    href: "/products/natures-blanket",
    whatItDoes: "Wood-fiber mulch with dairy compost. Official name and mix-in depth stay catalog-driven.",
    pillars: { nutrients: 3, structure: 5, biology: 3 },
    calcMode: "mulch",
    rateSource: "catalog",
    fallbackUsage: "Apply Nature's Blanket as a surface mulch. Keep it off trunks and stems. Depth stays catalog guidance.",
    bagCf: 2,
    defaultDepthIn: 3,
    steps: STEPS.mulch,
  }),
  product({
    slug: "natures-blanket-premium",
    name: "Nature's Blanket Premium",
    category: "mulches",
    categoryLabel: "Mulches",
    image: "/images/optimized/mulch-texture-hand.jpg",
    bagImage: "/images/optimized/natures-blanket-premium-lifestyle.jpg",
    href: "/products/natures-blanket-premium",
    whatItDoes: "Premium dark mulch with pre-composted wood fiber, dairy compost, and high-quality vermicompost.",
    pillars: { nutrients: 4, structure: 5, biology: 4 },
    calcMode: "mulch",
    rateSource: "catalog",
    fallbackUsage: "Apply Nature's Blanket Premium as a surface mulch. Keep it off trunks and stems. Depth stays catalog guidance.",
    bagCf: 2,
    defaultDepthIn: 3,
    steps: STEPS.mulch,
  }),
  product({
    slug: "zeolite",
    name: "Zeolite",
    category: "amendments",
    categoryLabel: "Specialty Amendments",
    image: "/images/optimized/compost-texture-look.jpg",
    bagImage: "/images/optimized/zeolite-lifestyle.jpg",
    href: "/products/zeolite",
    whatItDoes: "Porous mineral that raises water holding, infiltration, and nutrient holding in the root zone.",
    pillars: { nutrients: 3, structure: 5, biology: 1 },
    calcMode: "catalog-depth",
    rateSource: "catalog",
    fallbackUsage: "Blend zeolite into soil as the live catalog directs.",
    defaultDepthIn: 1,
    quotePreferred: true,
  }),
  product({
    slug: "skmicrosource",
    name: "SK Microsource",
    category: "amendments",
    categoryLabel: "Specialty Amendments",
    image: "/images/optimized/skm-product-texture-look.jpg",
    bagImage: "/images/optimized/skmicrosource-lifestyle.jpg",
    href: "/products/skmicrosource",
    whatItDoes: "Volcanic tuff that supplies sulfur and potassium and helps iron and zinc stay available in desert soils.",
    pillars: { nutrients: 5, structure: 2, biology: 1 },
    calcMode: "catalog-depth",
    rateSource: "catalog",
    fallbackUsage: "Use the current SK Microsource directions on the live product page.",
    defaultDepthIn: 0.25,
    quotePreferred: true,
  }),
  product({
    slug: "carbo-charge",
    name: "Carbo Charge",
    category: "amendments",
    categoryLabel: "Specialty Amendments",
    image: "/images/optimized/biochar-product-texture-look.jpg",
    bagImage: "/product-illustrations/ssw-013-small.webp",
    href: "/products/carbo-charge",
    whatItDoes: "Fall biochar application. Apply 1 cup per square foot in fall, work into the top 1/2 inch, and water in.",
    pillars: { nutrients: 2, structure: 5, biology: 3 },
    calcMode: "cups",
    rateSource: "confirmed",
    confirmedUsage: "Carbo Charge is the fall application. Apply 1 cup per square foot in fall, work into the top 1/2 inch, and water in.",
    defaultDepthIn: 0.5,
    quotePreferred: true,
    orderable: false,
    steps: STEPS.cups,
  }),
  product({
    slug: "sabrina-kills-bugs",
    name: "Sabrina Kills Bugs",
    category: "amendments",
    categoryLabel: "Specialty Amendments",
    image: "/images/products/sabrina-kills-bugs.png",
    bagImage: "/images/products/sabrina-kills-bugs.png",
    href: "/products/sabrina-kills-bugs",
    whatItDoes: "Ready-to-use plant-based spray for garden pests. This bottle is not a soil amendment.",
    pillars: { nutrients: 1, structure: 1, biology: 2 },
    calcMode: "spray",
    rateSource: "catalog",
    fallbackUsage: "Use Sabrina Kills Bugs as a ready-to-use spray. Follow the bottle directions. It is not mixed into soil.",
    defaultProject: "garden-plot",
    orderable: true,
    steps: [
      { title: "Coverage", body: "Spray foliage and listed garden surfaces. This product is not a soil volume amendment." },
      { title: "Mixing ratio", body: "Ready to use. Do not dilute unless the bottle directs it." },
      { title: "Timing & watering", body: "Apply in cooler morning or evening hours, then let the spray dry." },
      { title: "Arizona tip", body: "Avoid midday desert heat so the spray does not flash-dry on leaves." },
    ],
  }),
];

const PRODUCT_BY_SLUG = Object.fromEntries(STUDIO_PRODUCTS.map((item) => [item.slug, item]));

const SLUG_ALIASES = {
  "garden-craft-blend": "garden-craft",
  "soil-craft": "garden-craft",
  "plantpal-plus": "plantpal",
  "dairy-compost": "simons-gold",
  "dairy-compost-1000": "simons-gold",
  "worm-castings": "mikeys-worm-poop",
  "high-quality-vermicompost": "mikeys-worm-poop",
  "high-quality-vermicompost-1001": "mikeys-worm-poop",
  "natures-blanket-premium-mulch": "natures-blanket-premium",
  "organic-mulch": "natures-blanket",
  "organic-mulch-3000": "natures-blanket",
  "premium-organic-mulch": "natures-blanket-premium",
  "premium-organic-mulch-3001": "natures-blanket-premium",
  artemis: "artemis-root-boost-blend",
  "artemis-root-boost": "artemis-root-boost-blend",
  "sk-microsource": "skmicrosource",
  skmicrosource: "skmicrosource",
};

const NAME_ALIASES = {
  "dairy compost": "simons-gold",
  "simon's gold": "simons-gold",
  "high-quality vermicompost": "mikeys-worm-poop",
  "mikey's worm poop": "mikeys-worm-poop",
  "organic mulch": "natures-blanket",
  "nature's blanket": "natures-blanket",
  "premium organic mulch": "natures-blanket-premium",
  "nature's blanket premium": "natures-blanket-premium",
  "artemis root boost blend": "artemis-root-boost-blend",
  "artemis root boost": "artemis-root-boost-blend",
  skmicrosource: "skmicrosource",
  "sk microsource": "skmicrosource",
  plantpal: "plantpal",
  "plantpal plus": "plantpal",
};

function normalizeStudioKey(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function studioSlugFromCatalog(item = {}) {
  const slugKey = normalizeStudioKey(item.slug);
  const strippedSlug = slugKey.replace(/-\d+$/, "");
  const nameKey = String(item.name || "")
    .trim()
    .toLowerCase();
  const nameSlug = normalizeStudioKey(item.name);
  return (
    PRODUCT_BY_SLUG[slugKey]?.slug ||
    SLUG_ALIASES[slugKey] ||
    PRODUCT_BY_SLUG[strippedSlug]?.slug ||
    SLUG_ALIASES[strippedSlug] ||
    NAME_ALIASES[nameKey] ||
    PRODUCT_BY_SLUG[nameSlug]?.slug ||
    SLUG_ALIASES[nameSlug] ||
    STUDIO_PRODUCTS.find((product) => product.name.toLowerCase() === nameKey)?.slug ||
    ""
  );
}

export function resolveStudioProduct(slugOrName) {
  const raw = normalizeStudioKey(slugOrName);
  const slug = SLUG_ALIASES[raw] || raw;
  return (
    PRODUCT_BY_SLUG[slug] ||
    STUDIO_PRODUCTS.find((item) => item.name.toLowerCase() === String(slugOrName || "").trim().toLowerCase()) ||
    STUDIO_PRODUCTS[0]
  );
}

export function listStudioProducts(category = "all") {
  if (!category || category === "all") return STUDIO_PRODUCTS;
  return STUDIO_PRODUCTS.filter((item) => item.category === category);
}

function areaFromInput({ lengthFt, widthFt, areaSqFt }) {
  const length = Number(lengthFt) || 0;
  const width = Number(widthFt) || 0;
  if (length > 0 && width > 0) return length * width;
  return Number(areaSqFt) || 0;
}

function rateLabelFor(product, liveUsageBySlug) {
  if (product.rateSource === "confirmed" && product.confirmedUsage) {
    return { label: product.confirmedUsage, source: "confirmed", badge: "Confirmed rate" };
  }
  const live = sanitizeStudioCopy(liveUsageBySlug?.[product.slug] || "");
  const fallback = sanitizeStudioCopy(product.fallbackUsage || "Use the current directions on the live product page.");
  return {
    label: live || fallback,
    source: "catalog",
    badge: "Catalog guidance",
  };
}

export function calculateProductStudio({
  productSlug,
  projectType,
  soilType = "general",
  lengthFt = 8,
  widthFt = 4,
  areaSqFt = 0,
  depthIn = 2,
  potCount = 4,
  potGallons = 5,
  treeCount = 2,
  clayRate = "typical",
  liveUsageBySlug = {},
} = {}) {
  const selected = resolveStudioProduct(productSlug);
  const project = projectType || selected.defaultProject;
  const area = areaFromInput({ lengthFt, widthFt, areaSqFt });
  const depth = Number(depthIn) > 0 ? Number(depthIn) : selected.defaultDepthIn;
  const rate = rateLabelFor(selected, liveUsageBySlug);
  const notes = [];
  let quantity = quantityFromCubicFeet(0, selected.bagCf);
  let diagram = {
    mode: selected.calcMode,
    nativeInches: 8,
    amendmentInches: depth,
    mulchInches: 0,
    mixLabel: "",
    soilType,
  };
  let primaryLabel = "Estimated bags";
  let primaryValue = 0;
  let primaryUnit = "bags";

  if (selected.calcMode === "spray") {
    notes.push("Sabrina Kills Bugs is a ready-to-use spray, so this studio skips soil volume.");
    primaryLabel = "Ready-to-use bottle";
    primaryValue = 1;
    primaryUnit = "32 oz spray";
    diagram.amendmentInches = 0;
  } else if (selected.calcMode === "clay-acre") {
    const tonsPerAcre = clayRate === "light" ? 5 : clayRate === "heavy" ? 15 : 10;
    const pounds = (tonsPerAcre * 2000 * (area || 0)) / 43560;
    quantity = quantityFromPounds(pounds, selected.bagCf);
    notes.push("Withdrawn rates of 1 cup/sq ft and 5 lb/1,000 sq ft are not used.");
    primaryLabel = "Clay Cure needed";
    primaryValue = quantity.pounds;
    primaryUnit = "lb";
    diagram.amendmentInches = 2;
    diagram.nativeInches = 6;
    diagram.mixLabel = `${tonsPerAcre} tons/acre · worked in`;
  } else if (selected.calcMode === "cups") {
    const cups = area || 0;
    quantity = quantityFromCups(cups, selected.bagCf);
    primaryLabel = "Cups needed";
    primaryValue = quantity.cups;
    primaryUnit = "cups";
    diagram.amendmentInches = 0.5;
    diagram.mixLabel = "1 cup / sq ft";
  } else if (selected.calcMode === "turf") {
    const pounds = ((area || 0) / 1000) * 60;
    quantity = quantityFromPounds(pounds, selected.bagCf);
    primaryLabel = "Turf Daddy needed";
    primaryValue = quantity.pounds;
    primaryUnit = "lb";
    diagram.amendmentInches = 0.5;
    diagram.mixLabel = "1/4–1/2 inch";
  } else if (selected.calcMode === "tree-backfill" || project === "trees") {
    const holes = Math.max(1, Number(treeCount) || 1);
    const holeSqFt = 9;
    const holeDepth = selected.calcMode === "tree-backfill" ? (depth || 18) : Math.max(depth, 12);
    const holeCubicFeet = holes * holeSqFt * (holeDepth / 12);
    const productShare = selected.calcMode === "tree-backfill" ? 1 / 4 : 1 / 2;
    const blendCubicFeet = holeCubicFeet * productShare;
    quantity = quantityFromCubicFeet(blendCubicFeet, selected.bagCf);
    primaryLabel = "Bags needed";
    primaryValue = quantity.bags;
    primaryUnit = "bags";
    diagram.nativeInches = holeDepth * (1 - productShare);
    diagram.amendmentInches = holeDepth * productShare;
    diagram.mixLabel = selected.calcMode === "tree-backfill" ? "1:3 native soil" : "Catalog mix";
    if (selected.calcMode === "tree-backfill") {
      notes.push("Equal-parts backfill is retired. Artemis uses 1 part blend to 3 parts native soil.");
    } else {
      notes.push("Tree quantity uses a 3×3 ft planting hole per tree and the live catalog directions.");
    }
  } else if (selected.calcMode === "fill" || project === "pots" || project === "raised-bed") {
    let cubicFeet = 0;
    if (project === "pots") {
      cubicFeet = (Number(potGallons) || 0) * (Number(potCount) || 1) * 0.1337;
      diagram.nativeInches = 0;
      diagram.amendmentInches = Math.max(4, Math.round((Number(potGallons) || 5) * 0.8));
      diagram.mixLabel = "Fill container";
    } else {
      const fillDepth = project === "raised-bed" ? (depth || 12) : depth;
      cubicFeet = (area || 0) * (fillDepth / 12);
      diagram.nativeInches = selected.calcMode === "fill" ? 0 : 6;
      diagram.amendmentInches = fillDepth;
      diagram.mixLabel = selected.calcMode === "fill" ? "Fill to depth" : "Work into bed";
    }
    quantity = quantityFromCubicFeet(cubicFeet, selected.bagCf);
    primaryLabel = quantity.cubicYards >= 1 ? "Cubic yards" : "Bags needed";
    primaryValue = quantity.cubicYards >= 1 ? quantity.cubicYards : quantity.bags;
    primaryUnit = quantity.cubicYards >= 1 ? "cu yd" : "bags";
    notes.push("Volume uses finished bed or container capacity. Confirm bag size on the product page.");
  } else if (selected.calcMode === "mulch") {
    const cubicFeet = (area || 0) * ((depth || 3) / 12);
    quantity = quantityFromCubicFeet(cubicFeet, selected.bagCf, 30);
    primaryLabel = quantity.cubicYards >= 1 ? "Cubic yards" : "Bags needed";
    primaryValue = quantity.cubicYards >= 1 ? quantity.cubicYards : quantity.bags;
    primaryUnit = quantity.cubicYards >= 1 ? "cu yd" : "bags";
    diagram.amendmentInches = 0;
    diagram.mulchInches = depth || 3;
    diagram.mixLabel = `${depth || 3} in mulch`;
    notes.push("Mulch depth is catalog guidance. Keep the layer off trunks and stems.");
  } else if (selected.calcMode === "mix-ratio") {
    const cubicFeet = (area || 0) * ((depth || 0.5) / 12);
    quantity = quantityFromCubicFeet(cubicFeet, selected.bagCf);
    primaryLabel = "Bags needed";
    primaryValue = quantity.bags;
    primaryUnit = "bags";
    diagram.amendmentInches = depth || 0.5;
    diagram.mixLabel = "1:4 native soil";
    notes.push("Desert Defender currently-sold status is still an open confirmation item.");
  } else {
    const cubicFeet = (area || 0) * ((depth || 2) / 12);
    quantity = quantityFromCubicFeet(cubicFeet, selected.bagCf);
    if (selected.calcMode === "confirmed-depth") {
      primaryLabel = "Bags needed";
      primaryValue = quantity.bags;
      primaryUnit = "bags";
      diagram.mixLabel = "Fold into top 6 in";
      diagram.nativeInches = 6;
    } else {
      primaryLabel = quantity.cups > 0 ? "Cups needed" : "Bags needed";
      primaryValue = quantity.bags;
      primaryUnit = "bags";
      diagram.mixLabel = "Catalog depth";
      notes.push("This quantity follows the live catalog directions and the depth you set. It is catalog guidance.");
    }
  }

  if (soilType === "clay" && selected.slug !== "clay-cure") {
    notes.push("Clay soils often pair with Clay Cure at the confirmed 5–15 tons/acre range.");
  }
  if (soilType === "sand" && selected.slug !== "desert-defender") {
    notes.push("Sandy desert soils often pair with Desert Defender.");
  }
  if (soilType === "silt" && selected.slug !== "silky-silt-saver") {
    notes.push("Silty soils often pair with Silky Silt Saver at 1 cup per square foot.");
  }

  const largeJob = quantity.cubicYards >= 2 || area >= 2000 || selected.quotePreferred;
  return {
    product: selected,
    projectType: project,
    soilType,
    areaSqFt: round(area, 1),
    rateLabel: rate.label,
    rateSource: rate.source,
    rateBadge: rate.badge,
    quantity,
    primaryLabel,
    primaryValue,
    primaryUnit,
    diagram,
    notes,
    steps: selected.steps,
    cta: selected.orderable && !largeJob ? "order" : "quote",
    href: selected.href,
  };
}
