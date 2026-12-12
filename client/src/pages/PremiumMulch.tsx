import { GrowerVideo, PhotoGallery } from "@/components/GrowerMedia";
import { useState } from "react";
import { useLocation } from "wouter";
import SEO from "@/components/layout/SEO";
import { useQuoteCart } from "@/contexts/QuoteCartContext";
import { useInventoryStock, stockForLine } from "@/hooks/useInventoryStock";
import { resolveV5CartPricing } from "@shared/oswPricing.js";
import { trackEvent } from "@/lib/analytics";
import {
  CUSTOMER_SUPPORT_PHONE_DISPLAY,
  CUSTOMER_SUPPORT_PHONE_TEL,
} from "@/config/contact";

const bag = resolveV5CartPricing({ productId: 3000, format: "2CF Bag" });
const pallet = resolveV5CartPricing({
  productId: 3000,
  format: "Pallet (25 x 2CF)",
});
const image = "/images/optimized/natures-blanket-premium-lifestyle.jpg";
const product = "/products/natures-blanket-premium";
const usd = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD" });

export default function PremiumMulch() {
  const [area, setArea] = useState("120");
  const [depth, setDepth] = useState(2);
  const { items, addItem } = useQuoteCart();
  const [, navigate] = useLocation();
  const { data: stock } = useInventoryStock([3000]);
  const quantity = Math.ceil((Number(area) * depth) / 24);
  const available = bag && stockForLine(stock, bag);
  const inCart = items
    .filter((i) => i.productId === 3000 && i.format === bag?.format)
    .reduce((n, i) => n + i.quantity, 0);
  const valid =
    Number.isSafeInteger(quantity) && quantity > 0 && Number(area) <= 1000000;
  const bulk =
    quantity >= 25 ||
    Boolean(bag && pallet && quantity * bag.unitPrice >= pallet.unitPrice);
  const orderable =
    valid && !bulk && (!available || quantity + inCart <= available.available);
  function buy() {
    if (!bag || !orderable) return;
    addItem({
      ...bag,
      productSlug: "natures-blanket-premium",
      imageUrl: image,
      quantity,
      mode: "pay",
    });
    trackEvent("Mulch Calculator Checkout", { quantity, depth });
    navigate("/checkout");
  }
  return (
    <>
      <SEO
        title="Nature’s Blanket Premium Mulch for Arizona"
        description="Estimate bags and cost for Arizona beds, trees and landscape projects. Compare pickup, pallet and delivery options."
        canonical="https://www.organicsoilwholesale.com/premium-mulch"
        ogImage={"https://www.organicsoilwholesale.com" + image}
      />
      <section className="bg-[#f8f5ec] px-4 py-7 text-[#203c29] md:py-12">
        <div className="mx-auto grid max-w-6xl items-center gap-7 lg:grid-cols-2 lg:gap-12">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-[#8a5126]">
              Nature’s Blanket Premium · Arizona
            </p>
            <h1 className="my-4 text-4xl font-bold tracking-tight md:text-5xl">
              Mulch for garden beds, trees and landscapes
            </h1>
            <p className="leading-7">
              Cover exposed soil with wood fiber enriched with dairy compost and
              worm castings. A surface layer helps slow moisture loss and
              suppress weeds.
            </p>
            <PhotoGallery
              hero
              photos={[
                {
                  src: image,
                  alt: "Nature’s Blanket Premium landscape mulch.",
                },
              ]}
            />
          </div>
          <div className="rounded-2xl border bg-white p-5 shadow-sm md:p-7">
            <h2 className="text-2xl font-bold">How much mulch do I need?</h2>
            <label className="mt-5 block font-semibold">
              Area in square feet
              <input
                className="mt-2 block h-12 w-full rounded-lg border px-3"
                type="number"
                inputMode="numeric"
                min="1"
                max="1000000"
                value={area}
                onChange={(e) => setArea(e.target.value)}
              />
            </label>
            <fieldset className="mt-4">
              <legend className="font-semibold">Planned depth</legend>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {[1, 2, 3].map((n) => (
                  <button
                    type="button"
                    key={n}
                    aria-pressed={depth === n}
                    onClick={() => setDepth(n)}
                    className="min-h-12 rounded-lg border aria-pressed:border-[#203c29] aria-pressed:bg-[#eef5e9]"
                  >
                    {n} {n === 1 ? "inch" : "inches"}
                  </button>
                ))}
              </div>
            </fieldset>
            <div
              aria-live="polite"
              className="my-4 rounded-lg bg-[#f1f5ed] p-4"
            >
              {valid && bag ? (
                <>
                  <p className="text-xl font-bold">
                    {quantity.toLocaleString()}{" "}
                    {quantity === 1 ? "bag" : "bags"} ·{" "}
                    {usd(quantity * bag.unitPrice)}
                  </p>
                  <p className="mt-1 text-sm">
                    2 cu ft each at {usd(bag.unitPrice)}. Before tax and
                    delivery.
                  </p>
                  {bulk && (
                    <p className="mt-2 text-sm">
                      About {((Number(area) * depth) / 324).toFixed(1)} cubic
                      yards.{" "}
                      {pallet && (
                        <>
                          Compare a 25-bag pallet at {usd(pallet.unitPrice)} or
                          choose bulk.
                        </>
                      )}
                    </p>
                  )}
                  {!bulk && !orderable && (
                    <p>Check available sizes for this quantity.</p>
                  )}
                </>
              ) : (
                "Enter an area from 1 to 1,000,000 square feet."
              )}
            </div>
            {orderable && bag && (
              <button
                className="min-h-12 w-full rounded-lg bg-[#203c29] font-bold text-white"
                onClick={buy}
              >
                Add {quantity} {quantity === 1 ? "bag" : "bags"} and check out
              </button>
            )}
            <a
              href={product}
              onClick={() => trackEvent("Mulch Formats Clicked", { depth })}
              className="mt-2 flex min-h-11 items-center justify-center text-center font-semibold underline"
            >
              Compare bags, pallets and bulk delivery
            </a>
          </div>
        </div>
      </section>
      <section className="mx-auto grid max-w-6xl items-center gap-8 px-5 py-12 text-[#203c29] lg:grid-cols-2">
        <div className="grid grid-cols-2 gap-3">
          <GrowerVideo clip="mulch" title="Why use mulch?" time="0:47" />
          <GrowerVideo
            clip="citrus"
            title="Mike’s Arizona citrus tips"
            time="1:27"
          />
        </div>
        <div>
          <h2 className="text-3xl font-bold">What’s in the blend?</h2>
          <p className="mt-4 leading-7">
            The wood fiber covers the surface. Dairy compost and worm castings
            add organic matter. Each 2 cu ft bag covers about 12 square feet at
            2 inches deep, before settling.
          </p>
          <h3 className="mt-6 text-xl font-bold">Winter use in Arizona</h3>
          <p className="mt-2 leading-7">
            Spread on the surface and leave space around trunks and stems.
            Choose depth for your crop and location. Mulch helps manage soil
            moisture, but it does not protect exposed leaves from frost.
          </p>
          <a
            className="my-3 inline-flex min-h-11 items-center font-bold underline"
            href={CUSTOMER_SUPPORT_PHONE_TEL}
            data-official-support-phone="true"
          >
            Plan a large delivery · {CUSTOMER_SUPPORT_PHONE_DISPLAY}
          </a>
        </div>
      </section>
    </>
  );
}
