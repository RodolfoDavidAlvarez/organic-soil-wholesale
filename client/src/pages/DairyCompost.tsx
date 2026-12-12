import { GrowerVideo, PhotoGallery } from "@/components/GrowerMedia";
import { useState } from "react";
import { useLocation } from "wouter";
import { ArrowRight, Phone } from "lucide-react";
import SEO from "@/components/layout/SEO";
import { DeliveryQuoteWidget } from "@/components/DeliveryQuoteWidget";
import { useQuoteCart } from "@/contexts/QuoteCartContext";
import {
  loadDeliveryDraft,
  saveDeliveryDraft,
  type DeliveryDraft,
} from "@/lib/deliveryDraft";
import { trackEvent } from "@/lib/analytics";
import {
  CUSTOMER_SUPPORT_PHONE_DISPLAY,
  CUSTOMER_SUPPORT_PHONE_TEL,
} from "@/config/contact";
import { resolveV5CartPricing } from "@shared/oswPricing.js";

const loads = [
  { tons: 24, label: "Walking floor", format: "Truckload (~24 tons)" },
  { tons: 6, label: "Dump truck", format: "Dump Truck (6 tons)" },
].map((load) => ({
  ...load,
  price: resolveV5CartPricing({ productId: 1000, format: load.format }),
}));
const money = (amount: number) =>
  amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  });
const title = "Bulk dairy compost for Arizona farms and orchards";
const description =
  "Compare 6-ton and 24-ton loads of Simon’s Gold dairy compost. Enter your ZIP for delivery pricing and the estimated cost per ton.";
const windrows = "/images/operations/compost-windrows-1200.webp";

export default function DairyCompost() {
  const [load, select] = useState(loads[0]);
  const [draft, update] = useState<Omit<DeliveryDraft, "updatedAt"> | null>(
    null,
  );
  const [saved, remember] = useState(
    () =>
      loadDeliveryDraft() ?? { zip: "", roughAccess: false, semiAccess: true },
  );
  const { addItem, items } = useQuoteCart();
  const [, navigate] = useLocation();
  const { tons, price } = load;
  const call = (
    <a
      className="inline-flex min-h-11 items-center gap-2 font-bold underline underline-offset-4"
      href={CUSTOMER_SUPPORT_PHONE_TEL}
      data-official-support-phone="true"
      onClick={() => trackEvent("Dairy Compost Call", { tons })}
    >
      <Phone size={16} />
      {CUSTOMER_SUPPORT_PHONE_DISPLAY}
    </a>
  );
  function checkout() {
    if (!draft?.quote || !price) return;
    saveDeliveryDraft(draft);
    try {
      sessionStorage.setItem("osw-preferred-fulfillment", "delivery");
    } catch {
      /* storage may be unavailable */
    }
    addItem({
      ...price,
      productSlug: "simons-gold",
      quantity: 1,
      mode: "pay",
      imageUrl: windrows,
    });
    trackEvent("Dairy Compost Checkout", {
      tons,
      existing_cart: items.length > 0,
    });
    navigate("/checkout");
  }
  return (
    <>
      <SEO
        title={title}
        description={description}
        canonical="https://www.organicsoilwholesale.com/bulk-dairy-compost"
        ogImage={"https://www.organicsoilwholesale.com" + windrows}
      />
      <section className="bg-[#f7f5ed] px-4 py-6 text-[#203c29] md:py-12">
        <div className="mx-auto grid max-w-6xl items-center gap-6 lg:grid-cols-[1.12fr_1fr] lg:gap-12">
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-[.16em] text-[#885126]">
              Simon’s Gold · Made in Arizona
            </p>
            <h1 className="text-3xl font-bold leading-tight tracking-tight md:text-5xl">
              {title}
            </h1>
            <p className="mt-4 max-w-xl leading-7 text-stone-700">
              Add organic matter to field soil and orchard rows with dairy
              manure composted in long, regularly turned windrows. Compare two
              truck sizes and see what one load costs delivered to your
              property.
            </p>
            <div className="hidden lg:block">
              <PhotoGallery
                hero
                photos={[
                  {
                    src: windrows,
                    alt: "Windrows at the Soil Seed & Water compost yard in Arizona.",
                  },
                ]}
              />
            </div>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm md:p-6">
            <h2 className="text-xl font-bold">Get your delivered price</h2>
            <p className="mt-1 text-sm text-stone-600">
              Choose one load. Material prices exclude delivery and tax.
            </p>
            <div
              role="group"
              aria-label="Truck size"
              className="my-4 grid grid-cols-2 gap-2"
            >
              {loads.map(
                (l) =>
                  l.price && (
                    <button
                      key={l.tons}
                      type="button"
                      aria-pressed={l === load}
                      onClick={() => {
                        if (l === load) return;
                        select(l);
                        update(null);
                        trackEvent("Dairy Compost Load Selected", {
                          tons: l.tons,
                        });
                      }}
                      className="rounded-xl border border-stone-300 p-3 text-left aria-pressed:border-[#264027] aria-pressed:bg-[#eef5e9] aria-pressed:ring-1 aria-pressed:ring-[#264027]"
                    >
                      <strong className="block text-lg">{l.tons} tons</strong>
                      <span className="block text-sm">{l.label}</span>
                      <strong className="mt-2 block">
                        {money(l.price.unitPrice / l.tons)}/ton
                      </strong>
                      <span className="text-sm">
                        {money(l.price.unitPrice)} per load
                      </span>
                    </button>
                  ),
              )}
            </div>
            {price && (
              <DeliveryQuoteWidget
                key={tons}
                compact
                productSubtotal={price.unitPrice}
                items={[
                  {
                    sizeOption: price.format,
                    quantity: 1,
                    unit: price.unit,
                    productName: price.productName,
                  },
                ]}
                refreshOnMount
                initialZip={saved.zip}
                initialRoughAccess={saved.roughAccess}
                initialSemiAccess={saved.semiAccess}
                onQuote={(quote, ctx) => {
                  remember(ctx);
                  update(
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
                  trackEvent("Dairy Compost Quote", { tons })
                }
              />
            )}
            {price && draft?.quote && (
              <div className="mt-3">
                {tons === 6 && (
                  <p className="font-bold">
                    {money(
                      (price.unitPrice + draft.quote.costCents / 100) / tons,
                    )}{" "}
                    per ton delivered before tax
                  </p>
                )}
                {!!items.length && (
                  <p className="my-2 text-sm">
                    Your cart already has items. Checkout will recalculate
                    delivery for the entire order.
                  </p>
                )}
                <button
                  onClick={checkout}
                  type="button"
                  className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#203c29] px-2 font-semibold text-white"
                >
                  Add load and check out <ArrowRight size={17} />
                </button>
              </div>
            )}
            <div className="mt-3 border-t pt-3 text-sm">
              Multiple loads or limited access? {call}
            </div>
          </div>
        </div>
      </section>
      <section className="mx-auto grid max-w-6xl items-center gap-8 px-5 py-10 text-[#203c29] md:grid-cols-2 md:py-16">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">
            What makes Simon’s Gold different
          </h2>
          <p className="my-4 leading-7 text-stone-700">
            At our Arizona yard, a windrow turner mixes the material from top to
            bottom. An underground line feeds an injector that adds water inside
            the row as it turns. We also add cyanobacteria to the water used on
            the windrows.
          </p>
          <a
            className="inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4"
            href="https://www.instagram.com/p/DfNkwK8mXY0/"
            target="_blank"
            rel="noopener noreferrer"
          >
            See the production photos on Instagram <ArrowRight size={16} />
          </a>
        </div>
        <GrowerVideo
          clip="dairy-reel"
          title="What makes our dairy compost different?"
          time="0:58"
        />
      </section>
      <section
        className="mx-auto max-w-6xl px-5 pb-10"
        aria-label="Four steps at our compost yard"
      >
        <PhotoGallery
          photos={[
            {
              src: "/images/growers/slide-03.jpg",
              alt: "A turner mixes the full depth of each row.",
            },
            {
              src: "/images/growers/slide-05.jpg",
              alt: "Long windrows let the crew mix and aerate the material.",
            },
            {
              src: "/images/growers/slide-07.jpg",
              alt: "An injector waters the row from inside as the turner moves.",
            },
            {
              src: "/images/growers/slide-08.jpg",
              alt: "Cyanobacteria are added to the water used on our windrows.",
            },
          ]}
        />
      </section>
      <section className="mx-auto max-w-6xl px-5 pb-12 text-[#203c29]">
        <h2 className="mb-5 text-2xl font-bold">
          Compost questions from growers
        </h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <GrowerVideo
            clip="buying"
            title="What to check before buying"
            time="0:55"
          />
          <GrowerVideo
            clip="ready"
            title="How to tell if compost is ready"
            time="0:44"
          />
          <GrowerVideo
            clip="amount"
            title="Can you use too much?"
            time="0:56"
          />
          <GrowerVideo
            clip="cure"
            title="Why compost needs to cure"
            time="0:24"
          />
        </div>
      </section>
      <section className="bg-[#eef2e9] px-5 py-10 text-[#203c29]">
        <div className="mx-auto max-w-4xl">
          <h2 className="text-2xl font-bold">Simon’s Gold specifications</h2>
          <p className="mt-3 leading-7">
            Composted dairy manure for amending existing soil. Available loose
            by truck, in 2.2 cubic yard totes, or in 9 lb and 1 cubic foot bags.
            Use as a soil amendment, not a standalone potting mix.
          </p>
          <h3 className="mt-5 text-lg font-bold">Before you spread</h3>
          <p className="mt-3 leading-7">
            Ask for the latest analysis of nutrients, soluble salts, heavy
            metals and the specific pathogens tested. Match the application rate
            to your soil test, irrigation water, drainage and crop sensitivity.
            A thin layer still adds salts, and watering alone may not remove
            them.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-x-6">
            {call}
            <a className="font-semibold underline" href="/products/simons-gold">
              Shop bags, pallets and pickup options
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
