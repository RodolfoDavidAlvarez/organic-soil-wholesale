import test from "node:test";
import assert from "node:assert/strict";
import {
  resolveV5CartPricing,
  V5_PRODUCT_PRICING,
  V8_CATALOG_PRICES,
} from "../shared/oswPricing.js";
import {
  arizonaDeliveryRate,
  ARIZONA_DELIVERY_VERSION,
} from "../shared/deliveryArizona.js";
import { bulkDeliveryPlan } from "../shared/deliveryPricing.js";
import { readFileSync } from "node:fs";

for (const [id, format, price, zip, freight] of [
  [1000, "Truckload (~24 tons)", 1080, "85009", 750],
  [1000, "Dump Truck (6 tons)", 330, "85009", 375],
  [1000, "Dump Truck (6 tons)", 330, "85339", 425],
  [1001, "Truckload (~24 tons)", 4800, "85009", 750],
]) {
  test("catalog price and freight " + [id, format, zip].join(" "), () => {
    const line = resolveV5CartPricing({ productId: id, format });
    assert.equal(line.unitPrice, price);
    const { truck } = bulkDeliveryPlan([{ ...line, quantity: 1 }]);
    assert.equal(
      arizonaDeliveryRate({ zip, state: "AZ", truck }).cents,
      freight * 100,
    );
  });
}

test("Arizona quotes are recognized by checkout and revalidated for the cart", () => {
  const source = readFileSync("client/src/lib/deliveryDraft.ts", "utf8");
  assert.ok(ARIZONA_DELIVERY_VERSION);
  assert.match(source, /pricingVersion !== ARIZONA_DELIVERY_VERSION/);
  assert.match(
    readFileSync("client/src/pages/Checkout.tsx", "utf8"),
    /refreshOnMount=\{!editingDeliveryQuote\}/,
  );
});

import { growerFormats } from "../shared/growerFormats.js";
import { customerDeliveryLoads } from "../shared/deliveryArizona.js";
import { deliveryQuantity } from "../shared/deliveryPricing.js";
import { existsSync } from "node:fs";

test("all bulk selectors have catalog sizes, visible photos and current prices", () => {
  for (const [id, prices] of [
    [1000, [1080, 330]],
    [1001, [1918, 399, 1464, 4800]],
    [3000, [219.8, 137.5, 438, 1440]],
  ]) {
    const choices = growerFormats(id);
    assert.deepEqual(
      choices.map((c) => c.price.unitPrice),
      prices,
    );
    for (const c of choices) assert.ok(existsSync("client/public" + c.image));
    assert.deepEqual(
      deliveryQuantity([
        {
          format: choices.find((c) => c.label === "Dump truck").format,
          quantity: 1,
        },
      ]),
      { amount: 6, unit: "ton" },
    );
  }
});
test("every standalone pallet and tote uses liftgate across both catalogs", () => {
  const sizes = [
    ...Object.entries(V5_PRODUCT_PRICING).flatMap(([id, { options }]) =>
      options.map(({ label }) => [id, label]),
    ),
    ...Object.entries(V8_CATALOG_PRICES).flatMap(([id, prices]) =>
      Object.keys(prices).map((format) => [id, format]),
    ),
    ["1000", "Super Sack"],
    ["1001", "2.2 CY Tote (Supersack)"],
    ["3000", "Pallet of 2 cu ft Bags"],
  ].filter(([, format]) => /^(pallet|tote|super sack|2.2 cy)/i.test(format));
  assert.ok(sizes.length > 15);
  for (const [productId, sizeOption] of sizes) {
    const item = { productId, sizeOption, quantity: 1 };
    assert.equal(
      customerDeliveryLoads([item])[0].truck,
      "lift_gate",
      productId + " " + sizeOption,
    );
    assert.equal(
      customerDeliveryLoads([{ ...item, quantity: 2 }])[0].truck,
      "flatbed_moffett",
    );
  }
});

test("a whole flatbed, extra items or multiple packages never get a single liftgate price", () => {
  const line = { productId: 1001, format: "Pallet (50 x 1CF)", quantity: 1 };
  const plan = (items) =>
    customerDeliveryLoads(items).map((load) => load.truck);
  assert.deepEqual(plan([line]), ["lift_gate"]);
  assert.deepEqual(plan([{ ...line, format: "Pallet (144 x 9lb)" }]), [
    "lift_gate",
  ]);
  for (const change of [
    { quantity: 2 },
    { format: "Tote", quantity: 2 },
    { format: "Truckload (22 pallets)" },
    { format: "Flatbed (22 pallets)" },
    { format: "Pallet (22 pallets)" },
    { format: "1CF Bag" },
  ]) {
    assert.deepEqual(plan([{ ...line, ...change }]), ["flatbed_moffett"]);
  }
  assert.deepEqual(plan([line, { ...line, format: "1CF Bag" }]), [
    "flatbed_moffett",
  ]);
  assert.deepEqual(plan([line, { ...line, format: "Dump Truck (6 tons)" }]), [
    "dump_truck",
    "flatbed_moffett",
  ]);
});
