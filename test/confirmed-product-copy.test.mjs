import test from "node:test";
import assert from "node:assert/strict";
import { applyConfirmedProductCopy } from "../shared/confirmedProductCopy.js";
import { calculateApplication } from "../shared/applicationCalculator.js";
import { calculateProductStudio, STUDIO_PRODUCTS, studioSlugFromCatalog } from "../shared/calculatorStudio.js";
import { getBlendScience, groupIngredientsByRole } from "../shared/soilScienceCatalog.js";
import { sanitizeStudioCopy } from "../shared/studioCopy.js";

test("locks Mike confirmed copy and retires outdated names", () => {
  const amazonian = applyConfirmedProductCopy({
    id: 1002,
    name: "Amazonian Dark Earth",
    ingredients: "Biochar",
    usage: "Mix 1 part with 4 parts soil",
    story: "Charged with Dan's Gold",
  });
  assert.match(amazonian.ingredients, /20% biochar/);
  assert.match(amazonian.usage, /top 6 inches/);
  assert.match(amazonian.story, /Simon's Gold/);

  const clay = applyConfirmedProductCopy({
    id: 1015,
    name: "Clay Cure",
    usage: "Apply at 1 cup per square foot. For larger areas, 5 pounds per 1,000 square feet.",
  });
  assert.match(clay.usage, /5–15 tons per acre/);
  assert.doesNotMatch(clay.usage, /1 cup per square foot/);

  const artemis = applyConfirmedProductCopy({
    id: 1005,
    usage: "mix equal parts Tree and Shrub Planting Amendment",
  });
  assert.match(artemis.usage, /1 part Artemis Root Boost with 3 parts native soil/);

  const desert = applyConfirmedProductCopy({
    id: 1013,
    usage: "Mix 1 part Dan's Drought Mix with 4 parts existing soil",
  });
  assert.match(desert.usage, /Desert Defender/);
  assert.doesNotMatch(desert.usage, /Dan's Drought Mix/);

  const garden = applyConfirmedProductCopy({
    id: 137,
    name: "Soil Craft",
    displayTitle: "Soil Craft",
  });
  assert.equal(garden.name, "Garden Craft");
  assert.match(garden.ingredients, /pre-composted wood fiber/);
});

test("leaves open-conflict Simon's Gold rate data-driven", () => {
  const gold = applyConfirmedProductCopy({
    id: 1000,
    name: "Simon's Gold",
    usage: "Mix equal parts Simon's Gold with existing soil or planting soil when planting.",
  });
  assert.equal(gold.usage, "Mix equal parts Simon's Gold with existing soil or planting soil when planting.");
});

test("calculator uses confirmed clay and silt rates", () => {
  const clay = calculateApplication({ projectType: "clay", areaSqFt: 1000, clayRate: "typical" });
  assert.equal(clay.productName, "Clay Cure");
  assert.match(clay.rateLabel, /5–15 tons\/acre/);
  assert.ok(clay.quantity.pounds > 400 && clay.quantity.pounds < 500);

  const silt = calculateApplication({ projectType: "silt", areaSqFt: 100 });
  assert.equal(silt.productName, "Silky Silt Saver");
  assert.match(silt.rateLabel, /1 cup per square foot/);
});

test("soil science groups Garden Craft by role", () => {
  const blend = getBlendScience("garden-craft");
  assert.ok(blend);
  const groups = groupIngredientsByRole(blend.ingredients);
  assert.equal(groups.length, 3);
  assert.ok(groups.some((group) => group.items.length > 0));
});

test("product studio keeps confirmed clay, silt, and Artemis rates", () => {
  const clay = calculateProductStudio({
    productSlug: "clay-cure",
    projectType: "garden-plot",
    lengthFt: 50,
    widthFt: 20,
    clayRate: "typical",
  });
  assert.equal(clay.product.name, "Clay Cure");
  assert.equal(clay.rateSource, "confirmed");
  assert.match(clay.rateLabel, /5–15 tons per acre/);
  assert.ok(clay.quantity.pounds > 400 && clay.quantity.pounds < 500);

  const silt = calculateProductStudio({
    productSlug: "silky-silt-saver",
    lengthFt: 10,
    widthFt: 10,
  });
  assert.equal(silt.quantity.cups, 100);
  assert.match(silt.rateLabel, /1 cup per square foot/);

  const artemis = calculateProductStudio({
    productSlug: "artemis-root-boost-blend",
    projectType: "trees",
    treeCount: 1,
    depthIn: 18,
  });
  assert.match(artemis.rateLabel, /1 part Artemis Root Boost with 3 parts native soil/);
});

test("product studio labels open rates as catalog guidance and sanitizes retired copy", () => {
  const gold = calculateProductStudio({
    productSlug: "simons-gold",
    liveUsageBySlug: {
      "simons-gold": "Mix equal parts Simon's Gold with existing soil or planting soil when planting.",
    },
  });
  assert.equal(gold.rateSource, "catalog");
  assert.equal(gold.rateBadge, "Catalog guidance");

  assert.equal(STUDIO_PRODUCTS.some((product) => product.slug === "garden-craft"), true);
  assert.equal(STUDIO_PRODUCTS.some((product) => /soil craft/i.test(product.name)), false);
  assert.doesNotMatch(sanitizeStudioCopy("worm castings and dairy manure"), /worm castings|manure/i);
  assert.match(sanitizeStudioCopy("Soil Craft"), /Garden Craft/);
  assert.equal(studioSlugFromCatalog({ slug: "dairy-compost-1000", name: "Dairy Compost" }), "simons-gold");
  assert.equal(studioSlugFromCatalog({ slug: "high-quality-vermicompost-1001", name: "High-quality vermicompost" }), "mikeys-worm-poop");
  assert.equal(studioSlugFromCatalog({ slug: "premium-organic-mulch-3001", name: "Premium Organic Mulch" }), "natures-blanket-premium");
  assert.equal(studioSlugFromCatalog({ slug: "tree-shrub-planting-amendment-1002", name: "Artemis Root Boost Blend" }), "artemis-root-boost-blend");
});
