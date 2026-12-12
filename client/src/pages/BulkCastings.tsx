import LazyYouTube from "@/components/LazyYouTube";
import { useState } from "react";
import { useLocation } from "wouter";
import SEO from "@/components/layout/SEO";
import { PhotoGallery, GrowerVideo } from "@/components/GrowerMedia";
import { DeliveryQuoteWidget } from "@/components/DeliveryQuoteWidget";
import { useQuoteCart } from "@/contexts/QuoteCartContext";
import { stockForLine, useInventoryStock } from "@/hooks/useInventoryStock";
import { saveDeliveryDraft, type DeliveryDraft } from "@/lib/deliveryDraft";
import { trackEvent } from "@/lib/analytics";
import { resolveV5CartPricing } from "@shared/oswPricing.js";
import {
  CUSTOMER_SUPPORT_PHONE_DISPLAY,
  CUSTOMER_SUPPORT_PHONE_TEL,
} from "@/config/contact";

const options = [
  {
    label: "Bagged pallet",
    detail: "50 × 1 cu ft bags",
    format: "Pallet (50 x 1CF)",
  },
  { label: "Tote", detail: "2.2 cubic yards", format: "Tote" },
  { label: "Dump truck", detail: "6 tons", format: "Dump Truck (6 tons)" },
  { label: "Walking floor", detail: "24 tons", format: "Truckload (~24 tons)" },
].map((o) => ({
  ...o,
  price: resolveV5CartPricing({ productId: 1001, format: o.format }),
}));
const photo = "/images/operations/worm-facility-1200.webp";
export default function BulkCastings() {
  const [choice, setChoice] = useState(options[0]);
  const [draft, setDraft] = useState<Omit<DeliveryDraft, "updatedAt"> | null>(
    null,
  );
  const [zip, setZip] = useState("");
  const [rough, setRough] = useState(false);
  const [semi, setSemi] = useState(true);
  const [, navigate] = useLocation();
  const { items, addItem } = useQuoteCart();
  const { data: stock } = useInventoryStock([1001]);
  const { price, format } = choice;
  const inventory = price && stockForLine(stock, price);
  const inCart =
    items.find((item) => item.productId === 1001 && item.format === format)
      ?.quantity ?? 0;
  const canAdd = !inventory || inventory.available > inCart;
  function checkout() {
    if (!price || !draft?.quote || !canAdd) return;
    saveDeliveryDraft(draft);
    try {
      sessionStorage.setItem("osw-preferred-fulfillment", "delivery");
    } catch {}
    addItem({
      ...price,
      quantity: 1,
      mode: "pay",
      productSlug: "mikeys-worm-poop",
      imageUrl: photo,
    });
    trackEvent("Castings Checkout", { format });
    navigate("/checkout");
  }
  return (
    <>
      <SEO
        title="Bulk worm castings for Arizona growers"
        description="Compare pallets, 2.2 cubic yard totes and loose worm castings. Get ZIP-based pricing for Arizona delivery."
        canonical="https://www.organicsoilwholesale.com/bulk-worm-castings"
        ogImage={"https://www.organicsoilwholesale.com" + photo}
      />
      <section className="bg-[#f8f5ec] px-4 py-8 text-[#203c29] lg:py-12">
        <div className="mx-auto grid max-w-6xl items-center gap-7 lg:grid-cols-2 lg:gap-12">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.16em] text-[#885126]">
              Mikey’s Worm Poop · Arizona
            </p>
            <h1 className="my-4 text-4xl font-bold tracking-tight md:text-5xl">
              Bulk worm castings for growers and nurseries
            </h1>
            <p className="leading-7">
              Choose a pallet for individual bags, a tote for mixing on site, or
              loose loads for larger growing operations.
            </p>
            <div className="hidden lg:block">
              <PhotoGallery
                hero
                photos={[
                  {
                    src: photo,
                    alt: "The Soil Seed & Water worm production facility.",
                  },
                ]}
              />
            </div>
          </div>
          <div className="rounded-2xl border bg-white p-4 shadow-sm md:p-6">
            <h2 className="text-xl font-bold">Choose a format</h2>
            <p className="mt-2 text-sm">
              Material price for one unit. Delivery and tax are extra.
            </p>
            <div
              role="group"
              aria-label="Order format"
              className="my-4 grid grid-cols-2 gap-2"
            >
              {options.map((o) => (
                <button
                  type="button"
                  key={o.format}
                  aria-pressed={o === choice}
                  className="rounded-xl border p-3 text-left text-sm aria-pressed:border-[#264027] aria-pressed:bg-[#eef5e9]"
                  onClick={() => {
                    if (o === choice) return;
                    setChoice(o);
                    setDraft(null);
                    trackEvent("Castings Format", { format: o.format });
                  }}
                >
                  <strong className="block">{o.label}</strong>
                  {o.detail}
                  <span className="mt-1 block font-bold">
                    {o.price
                      ? "$" + o.price.unitPrice.toLocaleString("en-US")
                      : "Call for quote"}
                  </span>
                </button>
              ))}
            </div>
            {price && canAdd ? (
              <DeliveryQuoteWidget
                compact
                key={format}
                initialZip={zip}
                initialSemiAccess={semi}
                initialRoughAccess={rough}
                refreshOnMount
                items={[
                  {
                    sizeOption: price.format,
                    quantity: 1,
                    productName: price.productName,
                    unit: price.unit,
                  },
                ]}
                productSubtotal={price.unitPrice}
                onQuote={(quote, ctx) => {
                  setZip(ctx.zip);
                  setSemi(ctx.semiAccess);
                  setRough(ctx.roughAccess);
                  setDraft(
                    quote
                      ? {
                          ...ctx,
                          quote,
                          city: quote.breakdown.destinationCity,
                          state: quote.breakdown.destinationState,
                        }
                      : null,
                  );
                }}
                onGetPriceSuccess={() =>
                  trackEvent("Castings Quote", { format })
                }
              />
            ) : (
              <p className="rounded-lg bg-stone-100 p-3">
                Call with your ZIP and preferred date to confirm{" "}
                {choice.label.toLowerCase()} pricing and availability.
              </p>
            )}
            {draft?.quote && canAdd && price && (
              <>
                {items.length > 0 && (
                  <p className="mt-2 text-sm">
                    Checkout recalculates delivery for your full cart.
                  </p>
                )}
                <button
                  type="button"
                  className="mt-3 min-h-12 w-full rounded-lg bg-[#203c29] font-bold text-white"
                  onClick={checkout}
                >
                  Add one {choice.label.toLowerCase()} and check out
                </button>
              </>
            )}
            <a
              href={CUSTOMER_SUPPORT_PHONE_TEL}
              data-official-support-phone="true"
              className="mt-2 inline-flex min-h-11 items-center font-semibold underline"
              onClick={() => trackEvent("Castings Call", { format })}
            >
              Call for a quote · {CUSTOMER_SUPPORT_PHONE_DISPLAY}
            </a>
          </div>
        </div>
      </section>
      <section className="mx-auto grid max-w-4xl items-center gap-7 px-5 py-10 text-[#203c29] md:grid-cols-2">
        <div>
          <h2 className="text-3xl font-bold">
            From worm beds to finished castings
          </h2>
          <p className="my-4 leading-7">
            Red wigglers feed on prepared organic material in managed beds. We
            maintain moisture, harvest the castings and screen them for mixing
            into soil or applying around established plants.
          </p>
          <div className="mb-3 aspect-video overflow-hidden rounded-xl">
            <LazyYouTube id="UBs6anRv2IY" title="Worm Farming" />
          </div>
          <a
            href="https://youtu.be/UBs6anRv2IY"
            target="_blank"
            rel="noopener noreferrer"
            className="mb-4 inline-flex min-h-11 items-center text-sm underline"
          >
            Watch Worm Farming on YouTube ↗
          </a>
          <br />
          <a href="/products/mikeys-worm-poop" className="font-bold underline">
            Shop smaller bags and pickup options
          </a>
        </div>
        <GrowerVideo
          clip="castings"
          title="How red wigglers work in the beds"
          time="0:59"
        />
      </section>
    </>
  );
}
