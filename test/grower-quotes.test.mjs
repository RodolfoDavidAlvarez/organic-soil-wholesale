import test from "node:test";
import assert from "node:assert/strict";
import {resolveV5CartPricing} from "../shared/oswPricing.js";
import {arizonaDeliveryRate, ARIZONA_DELIVERY_VERSION} from "../shared/deliveryArizona.js";
import {bulkDeliveryPlan} from "../shared/deliveryPricing.js";
import {readFileSync} from "node:fs";

for (const [id, format, price, zip, freight] of [
  [1000, "Truckload (~24 tons)", 1080, "85009", 750],
  [1000, "Dump Truck (6 tons)", 330, "85009", 375],
  [1000, "Dump Truck (6 tons)", 330, "85339", 425],
  [1001, "Truckload (~24 tons)", 4800, "85009", 750],
]) {
  test("catalog price and freight " + [id,format,zip].join(" "), () => {
    const line=resolveV5CartPricing({productId:id,format});
    assert.equal(line.unitPrice,price);
    const {truck}=bulkDeliveryPlan([{...line,quantity:1}]);
    assert.equal(arizonaDeliveryRate({zip,state:"AZ",truck}).cents,freight*100);
  });
}

test("Arizona quotes are recognized by checkout and revalidated for the cart",()=>{
  const source=readFileSync("client/src/lib/deliveryDraft.ts","utf8");
  assert.ok(ARIZONA_DELIVERY_VERSION);
  assert.match(source,/pricingVersion !== ARIZONA_DELIVERY_VERSION/);
  assert.match(readFileSync("client/src/pages/Checkout.tsx","utf8"), /refreshOnMount=\{!editingDeliveryQuote\}/);
});
