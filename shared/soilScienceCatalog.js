/**
 * Ingredient science from Mike McMahon, Sonoran Planting Guide v9.2,
 * "Why Every Ingredient Is in the Mix" (pp. 127–152).
 * Roles: Nutrients, Physical Structure, Biology.
 */

export const INGREDIENT_ROLES = [
  {
    id: 'nutrients',
    label: 'Nutrients',
    summary: 'Supplies elements plants need, or makes those elements more available to roots.',
  },
  {
    id: 'structure',
    label: 'Physical Structure',
    summary: 'Builds the air space, water holding, and crumbly structure that roots grow into.',
  },
  {
    id: 'biology',
    label: 'Biology',
    summary: 'Brings living organisms into the root zone, feeds organisms already there, or stimulates the plant and its root community.',
  },
];

const dairy = {
  name: "Simon's Gold dairy compost",
  primary: 'nutrients',
  secondary: ['structure', 'biology'],
  benefits:
    'Supplies nitrogen, phosphorus, potassium, calcium, magnesium, and micronutrients that microbes release gradually. Organic matter improves aeration, infiltration, and water holding, and feeds soil bacteria, fungi, and invertebrates.',
};

const vermicompost = {
  name: 'Vermicompost',
  primary: 'biology',
  secondary: ['nutrients', 'structure'],
  benefits:
    'Carries beneficial microbes, including nitrogen-fixing and phosphorus-solubilizing organisms, plus plant hormones and humic substances. Nutrients are readily available, and the porous material supports water holding and aggregate stability.',
};

const zeolite = {
  name: 'Zeolite',
  primary: 'structure',
  secondary: ['nutrients'],
  benefits:
    'A porous aluminosilicate that raises water holding, infiltration, and cation exchange. It holds ammonium and potassium and releases them slowly, which reduces leaching.',
};

const skm = {
  name: 'SK Microsource volcanic tuff',
  primary: 'nutrients',
  secondary: [],
  benefits:
    'Supplies sulfur for amino acids and proteins, and potassium for sugar transport and cold hardiness. Helps make iron and zinc more available in alkaline desert soils.',
};

const biochar = {
  name: 'Biochar',
  primary: 'structure',
  secondary: ['nutrients', 'biology'],
  benefits:
    'Stable, porous carbon that raises aeration, porosity, and water-holding capacity, lowers nitrogen leaching, and provides pore space that shelters soil microbes.',
};

const humic = {
  name: 'Humic and fulvic acids',
  primary: 'nutrients',
  secondary: ['structure', 'biology'],
  benefits:
    'Fulvic acids improve nutrient mobility and stress tolerance. Humic acids stimulate root growth, soil aggregation, and microbial activity.',
};

const woodFiber = {
  name: 'Pre-composted wood fiber',
  primary: 'structure',
  secondary: ['nutrients', 'biology'],
  benefits:
    'About 80% 3/4-inch pieces and 20% larger 1 to 1.5-inch pieces. Composting before blending reduces nitrogen drawdown, carries more nutrients and microbes than raw wood, and continues to feed soil fungi as the remaining wood breaks down.',
};

const superBooster = {
  name: 'SuperBooster',
  primary: 'nutrients',
  secondary: ['biology', 'structure'],
  benefits:
    'The full SuperBooster blend: dairy compost and kelp for nutrition; vermicompost, cyanobacteria, Bioblend, and mycorrhizae for biology; biochar and zeolite for structure and nutrient holding.',
};

export const BLEND_SCIENCE = [
  {
    slug: 'seriokais-secret-blend',
    name: "Seriokai's Secret Blend",
    use: 'Avocados and citrus, at planting and as a top-dress.',
    ingredients: [
      dairy,
      vermicompost,
      { name: 'Zinc sulfate', primary: 'nutrients', secondary: [], benefits: 'Zinc controls auxin synthesis and is active in many enzyme reactions. The sulfate form also supplies sulfur.' },
      { name: 'Potassium sulfate', primary: 'nutrients', secondary: [], benefits: 'Potassium drives photosynthesis, protein synthesis, sugar movement, water use, and cold hardiness.' },
    ],
  },
  {
    slug: 'pomona-blend',
    name: 'Pomona Blend',
    use: 'Pome and stone fruits, at planting and as a top-dress.',
    ingredients: [
      dairy,
      vermicompost,
      { name: 'Magnesium sulfate', primary: 'nutrients', secondary: [], benefits: 'Magnesium sits at the center of chlorophyll and activates many growth enzymes.' },
      { name: 'Zinc sulfate', primary: 'nutrients', secondary: [], benefits: 'Zinc controls auxin synthesis and supports enzyme reactions.' },
    ],
  },
  {
    slug: 'oasis-blend',
    name: 'Oasis Blend',
    use: 'Palms and dates, at planting and as a top-dress.',
    ingredients: [
      dairy,
      vermicompost,
      { name: 'Magnesium sulfate', primary: 'nutrients', secondary: [], benefits: 'Magnesium is part of the chlorophyll molecule and is commonly short in palm nutrition programs.' },
    ],
  },
  {
    slug: 'bacchus-blend',
    name: 'Bacchus Blend',
    use: 'Vineyards and grapes, at planting and as a top-dress.',
    ingredients: [
      dairy,
      vermicompost,
      { name: 'Zinc sulfate', primary: 'nutrients', secondary: [], benefits: 'Zinc supports auxin synthesis in vine growth.' },
      { name: 'Iron sulfate', primary: 'nutrients', secondary: [], benefits: 'Iron is required for chlorophyll synthesis and electron transfer. Alkaline soils often limit iron availability.' },
    ],
  },
  {
    slug: 'artemis-root-boost-blend',
    name: 'Artemis Root Boost',
    use: 'Ornamental trees and shrubs, figs, and pomegranates. Backfill 1:3 with native soil.',
    ingredients: [dairy, skm],
  },
  {
    slug: 'stoned-apes-blend',
    name: "Stoned Ape's Blend",
    use: 'Mycorrhizal top-dress. Formula amounts remain catalog-driven while the current recipe is confirmed.',
    ingredients: [
      dairy,
      vermicompost,
      { name: 'Mycorrhizal endo/ecto package', primary: 'biology', secondary: ['nutrients', 'structure'], benefits: 'Endo mycorrhizae extend roots for phosphorus, nitrogen, and water. Ecto mycorrhizae sheath root tips of many trees.' },
    ],
  },
  {
    slug: 'clay-cure',
    name: 'Clay Cure',
    use: 'Drought compost for clay soils. Confirmed rate: 5–15 tons/acre.',
    ingredients: [dairy, vermicompost, zeolite, skm, humic, biochar],
  },
  {
    slug: 'desert-defender',
    name: 'Desert Defender',
    use: 'Drought compost for sandy soils.',
    ingredients: [dairy, vermicompost, zeolite, skm, humic, biochar],
  },
  {
    slug: 'silky-silt-saver',
    name: 'Silky Silt Saver',
    use: 'Drought compost for silty soils. Confirmed rate: 1 cup per square foot.',
    ingredients: [dairy, vermicompost, zeolite, skm, humic, biochar],
  },
  {
    slug: 'succulent-success',
    name: 'Succulent Success',
    use: 'Interior blend for succulents, cacti, and other low-water container plants.',
    ingredients: [
      { name: 'Coco coir', primary: 'structure', secondary: [], benefits: 'Holds water and air and rewets easily, giving container roots a moist but open root zone.' },
      { name: 'Perlite', primary: 'structure', secondary: [], benefits: 'Creates long-lasting air-filled pores for drainage and oxygen.' },
      { name: 'Pumice (cinder sand)', primary: 'structure', secondary: ['nutrients'], benefits: 'Improves aeration and drainage while holding some water in fine pores.' },
      { name: 'Composted dairy and chicken compost', primary: 'nutrients', secondary: ['structure', 'biology'], benefits: 'Dairy compost supplies a broad slow-release base; poultry compost adds concentrated nutrients and calcium.' },
      zeolite,
      skm,
      { name: 'Clear amino acid', primary: 'biology', secondary: [], benefits: 'An amino-acid biostimulant that influences root-zone microbes, stress tolerance, and micronutrient uptake.' },
    ],
  },
  {
    slug: 'tropic-treasure',
    name: 'Tropic Treasure',
    use: 'Interior blend for tropical and indoor plants.',
    ingredients: [
      { name: 'Coco coir', primary: 'structure', secondary: [], benefits: 'Holds water and air and rewets easily.' },
      { name: 'Composted dairy and chicken compost', primary: 'nutrients', secondary: ['structure', 'biology'], benefits: 'Nutrient and biology base for indoor tropical plants.' },
      { name: 'Perlite', primary: 'structure', secondary: [], benefits: 'Adds air space and drainage.' },
      { name: 'Vermiculite', primary: 'structure', secondary: ['nutrients'], benefits: 'Holds more water and nutrients than perlite.' },
      zeolite,
      { name: 'Clear amino acid', primary: 'biology', secondary: [], benefits: 'Biostimulant for root-zone microbes and stress tolerance.' },
    ],
  },
  {
    slug: 'flower-flourish',
    name: 'Flower Flourish',
    use: 'Interior flowering mix. Dairy and chicken compost confirmed at 23%.',
    ingredients: [
      { name: 'Coco coir', primary: 'structure', secondary: [], benefits: 'Holds water and air in containers and hanging baskets.' },
      { name: 'Composted dairy and chicken compost (23%)', primary: 'nutrients', secondary: ['structure', 'biology'], benefits: 'Held at 23% so the recipe totals 100% while still feeding blooms.' },
      { name: 'Perlite', primary: 'structure', secondary: [], benefits: 'Keeps the mix open for roots.' },
      { name: 'Vermiculite', primary: 'structure', secondary: ['nutrients'], benefits: 'Holds water and nutrients for flowering plants.' },
      zeolite,
      { name: 'Clear amino acid', primary: 'biology', secondary: [], benefits: 'Supports stress tolerance and micronutrient uptake during bloom.' },
    ],
  },
  {
    slug: 'garden-craft',
    name: 'Garden Craft',
    use: 'Flagship growing substrate for raised planters and containers.',
    ingredients: [superBooster, vermicompost, woodFiber],
  },
  {
    slug: 'cannabag',
    name: 'CannaBag',
    use: 'Ready-to-use cannabis potting soil, 12–18 inches deep.',
    ingredients: [superBooster, woodFiber],
  },
  {
    slug: 'amazonian-dark-earth',
    name: 'Amazonian Dark Earth',
    use: 'Biochar blended with dairy compost. Fold into the top 6 inches or top-dress.',
    ingredients: [biochar, dairy],
  },
  {
    slug: 'superbooster',
    name: 'SuperBooster',
    use: 'Concentrated amendment for existing beds. Includes cyanobacteria. Not a standalone potting soil.',
    ingredients: [
      dairy,
      woodFiber,
      vermicompost,
      biochar,
      { name: 'Kelp meal', primary: 'biology', secondary: ['nutrients'], benefits: 'Adds trace nutrients and biostimulant compounds that support root and shoot growth.' },
      zeolite,
      { name: 'Azomite', primary: 'nutrients', secondary: [], benefits: 'A mined mineral source of trace elements.' },
      skm,
      { name: 'Cyanobacteria', primary: 'biology', secondary: ['nutrients'], benefits: 'Confirmed SuperBooster biology. Supports nitrogen cycling and living soil function.' },
      { name: 'Bioblend root shield', primary: 'biology', secondary: [], benefits: 'Root-protective biological inoculant.' },
      { name: 'Mycorrhizal endo package', primary: 'biology', secondary: ['nutrients', 'structure'], benefits: 'Extends the root system for phosphorus, nitrogen, and water.' },
      { name: 'Micronutrient package', primary: 'nutrients', secondary: [], benefits: 'Manganese, iron, magnesium, boron, zinc, calcium, molybdenum, cobalt, and copper for enzymes, chlorophyll, and cell walls.' },
    ],
  },
  {
    slug: 'turf-daddy-blend',
    name: 'Turf Daddy Blend',
    use: 'Turf overseed and transition top-dress at 1/4–1/2 inch.',
    ingredients: [dairy, zeolite, vermicompost],
  },
  {
    slug: 'natures-blanket-premium',
    name: "Nature's Blanket Premium",
    use: 'Composted wood-fiber mulch with dairy compost and high-quality vermicompost.',
    ingredients: [woodFiber, dairy, vermicompost],
  },
  {
    slug: 'plantpal',
    name: 'PlantPal',
    use: 'Catalog usage stays data-driven. Confirmed extra use: can also be used as a turf top-dress.',
    ingredients: [dairy, vermicompost, woodFiber, superBooster],
  },
  {
    slug: 'simons-gold',
    name: "Simon's Gold",
    use: 'Dairy compost for beds, trees, and planted areas. Application rate stays catalog guidance.',
    ingredients: [dairy],
  },
  {
    slug: 'mikeys-worm-poop',
    name: "Mikey's Worm Poop",
    use: 'High-quality vermicompost for the root zone. Application rate stays catalog guidance.',
    ingredients: [vermicompost],
  },
  {
    slug: 'natures-blanket',
    name: "Nature's Blanket",
    use: 'Wood-fiber mulch with dairy compost. Official name and mix-in depth stay catalog guidance.',
    ingredients: [woodFiber, dairy],
  },
  {
    slug: 'zeolite',
    name: 'Zeolite',
    use: 'Mineral conditioner for water holding and nutrient holding.',
    ingredients: [zeolite],
  },
  {
    slug: 'skmicrosource',
    name: 'SK Microsource',
    use: 'Volcanic tuff for sulfur and potassium nutrition in desert soils.',
    ingredients: [skm],
  },
  {
    slug: 'carbo-charge',
    name: 'Carbo Charge',
    use: 'Fall application: 1 cup per square foot, work into the top 1/2 inch, and water in.',
    ingredients: [biochar],
  },
  {
    slug: 'tee-top-divot-repair-blend',
    name: 'Tee Top Divot Repair Blend',
    use: 'Golf course divot repair mix. Formula stays catalog-driven.',
    ingredients: [dairy, zeolite],
  },
  {
    slug: 'cultivators-rose-blend',
    name: "Cultivator's Rose Blend",
    use: 'Organic rose plant food. Extras and rate stay catalog-driven.',
    ingredients: [dairy, vermicompost],
  },
  {
    slug: 'plugboost',
    name: 'PlugBoost',
    use: 'Seedling and plug starter mix. Tray depth stays catalog-driven.',
    ingredients: [
      { name: 'Fine growing media', primary: 'structure', secondary: [], benefits: 'A fine, open mix that holds moisture around small seedlings without packing.' },
      dairy,
    ],
  },
  {
    slug: 'propagrow',
    name: 'PropaGrow',
    use: 'Propagation and rooting mix. Tray wording stays catalog-driven.',
    ingredients: [
      { name: 'Open propagation media', primary: 'structure', secondary: [], benefits: 'Keeps air around cuttings while the mix stays evenly moist.' },
      dairy,
    ],
  },
];

export const WOOD_FIBER_COMPARISON = [
  {
    material: 'Peat or coco coir',
    processing: 'Used mainly as a bulking base',
    contribution: 'Holds water and air; supplies few nutrients.',
  },
  {
    material: 'Raw wood fiber',
    processing: 'Shredded or ground, without prior composting',
    contribution: 'Creates air space; low in nutrients and can tie up nitrogen as microbes begin to break it down.',
  },
  {
    material: "Soil Seed & Water pre-composted wood fiber and Nature's Blanket",
    processing: 'Composting begins before the fiber is blended or bagged as mulch',
    contribution:
      'Creates air space and drainage; carries more nutrients and microorganisms than raw wood fiber, and is more stable with less nitrogen drawdown.',
  },
];

export const CONVENTIONAL_VS_SSW = [
  {
    role: 'Nutrients',
    conventional: 'Peat is low in nutrients. Coir is rich in potassium and low in nitrogen, calcium, and magnesium.',
    ssw: 'Compost, vermicompost, SK Microsource volcanic tuff, pre-composted wood fiber, and crop-specific minerals.',
  },
  {
    role: 'Physical structure',
    conventional: 'The main function of peat and coir.',
    ssw: 'Designed with pre-composted wood fiber, zeolite, biochar, perlite, vermiculite, or coir.',
  },
  {
    role: 'Biology',
    conventional: 'Lower microbial biomass in peat than in compost; peat and coir break down slowly.',
    ssw: 'Vermicompost, compost, and microorganisms plus slow-release carbon from pre-composted wood fiber, and in selected blends mycorrhizae and other inoculants.',
  },
];

export function getBlendScience(slugOrName) {
  const key = String(slugOrName || '')
    .trim()
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-');
  return (
    BLEND_SCIENCE.find((blend) => blend.slug === key) ||
    BLEND_SCIENCE.find((blend) => blend.name.toLowerCase() === String(slugOrName || '').trim().toLowerCase()) ||
    null
  );
}

export function groupIngredientsByRole(ingredients = []) {
  return INGREDIENT_ROLES.map((role) => ({
    ...role,
    items: ingredients.filter((item) => item.primary === role.id),
  }));
}
