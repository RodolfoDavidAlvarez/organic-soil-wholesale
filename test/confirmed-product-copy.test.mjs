import test from "node:test";
import assert from "node:assert/strict";
import { applyConfirmedProductCopy } from "../shared/confirmedProductCopy.js";
import { calculateApplication } from "../shared/applicationCalculator.js";
import { getBlendScience, groupIngredientsByRole } from "../shared/soilScienceCatalog.js";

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
