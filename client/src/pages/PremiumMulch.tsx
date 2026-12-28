import { BulkOrderPanel } from "@/components/BulkOrderPanel";
import {
  QuickPriceLink,
  GrowerVideo,
  PhotoGallery,
  CustomerReview,
} from "@/components/GrowerMedia";
import SEO from "@/components/layout/SEO";
import { useState } from "react";
import {
  CUSTOMER_SUPPORT_PHONE_DISPLAY,
  CUSTOMER_SUPPORT_PHONE_TEL,
} from "@/config/contact";
const image = "/images/community/mulch-applied-800.webp";
const project = [
  {
    src: "/images/testimonials/database/pat-premium-nature-blanket-delivery-20c4ba70-07da-4986-99de-fc3745a0b72f.jpeg",
    alt: "The delivery truck on site in Yarnell, Arizona.",
  },
  {
    src: "/images/testimonials/database/pat-premium-nature-blanket-delivery-3bd4aaf4-1c85-4807-ba87-f5a06c2d3385.jpeg",
    alt: "Nature’s Blanket Premium unloaded at the Yarnell project.",
  },
];
const mulchPhotos = [
  {
    src: "/images/growers/citrus-planting.webp",
    alt: "A layer of brown mulch covers the soil around two young citrus trees.",
  },
  project[1],
  {
    src: "/images/growers/citrus-bed.jpg",
    fallbackSrc: "/images/growers/citrus-mulch.webp",
    alt: "Nature’s Blanket spread across the bed around young citrus trees.",
  },
  {
    src: image,
    alt: "Dark mulch covering the planting bed at Soil Seed & Water in Phoenix.",
  },
];
export default function PremiumMulch() {
  const [area, setArea] = useState("120");
  const [depth, setDepth] = useState(2);
  const squareFeet = Number(area);
  const valid =
    Number.isFinite(squareFeet) && squareFeet >= 1 && squareFeet <= 1000000;
  const cubicYards = (squareFeet * depth) / (12 * 27);
  return (
    <>
      <SEO
        title="Nature’s Blanket Premium Mulch for Arizona"
        description="Compare Arizona delivery for 25-bag pallets, 2.2 cubic yard totes, 6-ton dump trucks and 24-ton walking floors. Estimate coverage by area and depth."
        canonical="https://www.organicsoilwholesale.com/premium-mulch"
        ogImage={"https://www.organicsoilwholesale.com" + project[1].src}
      />
      <section className="bg-[#f8f5ec] px-4 py-6 text-[#203c29] md:px-6 lg:py-9">
        <div className="grower-intro">
          <div className="grower-intro-copy">
            <p className="text-xs font-bold uppercase tracking-[.16em] text-[#8a5126]">
              Nature’s Blanket Premium · Arizona
            </p>
            <h1 className="mb-3 mt-3 text-balance text-3xl font-bold leading-[1.06] tracking-tight md:text-4xl xl:text-[2.8rem]">
              Bulk mulch for Arizona gardens and orchards
            </h1>
            <p className="leading-7">
              Help soil retain moisture around trees and in planting beds. One
              cubic yard covers about 108 square feet at 3 inches deep before
              settling.
            </p>
            <QuickPriceLink />
            <PhotoGallery layout="hero" photos={mulchPhotos} />
          </div>
          <BulkOrderPanel productId={3000} imageUrl={image} />
          <details className="rounded-xl border border-stone-200 bg-white px-4 py-3 sm:px-5">
            <summary className="cursor-pointer text-lg font-bold">
              How much mulch do I need?
            </summary>
            <div className="grid items-end gap-x-4 sm:grid-cols-[1fr_1.4fr]">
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
                className="mt-4 rounded-lg bg-[#f1f5ed] p-3 sm:col-span-2"
              >
                {valid ? (
                  <>
                    <strong className="text-xl tabular-nums">
                      {cubicYards < 0.01
                        ? "Less than 0.01"
                        : cubicYards.toLocaleString("en-US", {
                            maximumFractionDigits: 2,
                          })}{" "}
                      {cubicYards === 1 ? "cubic yard" : "cubic yards"}
                    </strong>
                    <p className="mt-1 text-sm">
                      Estimated volume before settling.
                    </p>
                  </>
                ) : (
                  "Enter 1 to 1,000,000 square feet."
                )}
              </div>
            </div>
            <a
              className="inline-flex min-h-11 items-center font-bold underline"
              href="#bulk-order"
            >
              Choose your delivery size
            </a>
          </details>
        </div>
      </section>
      <section className="mx-auto grid max-w-6xl items-center gap-6 px-5 pt-10 text-[#203c29] lg:grid-cols-[.8fr_1.2fr]">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-[.16em] text-[#885126]">
            Yarnell, Arizona
          </p>
          <h2 className="text-3xl font-bold">
            What a bulk delivery looks like
          </h2>
          <p className="mt-3 leading-7">
            This load went straight to the project site. Choose a level
            unloading area with room for the truck to enter, unload and turn
            around.
          </p>
          <a
            href="#bulk-order"
            className="mt-3 inline-flex min-h-11 items-center font-semibold underline underline-offset-4"
          >
            Check delivery to your ZIP ↑
          </a>
        </div>
        <PhotoGallery layout="hero" photos={[project[0]]} />
      </section>
      <section className="mx-auto grid max-w-6xl items-center gap-6 px-5 pt-6 text-[#203c29] lg:grid-cols-[.8fr_1.2fr]">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-[#885126]">
            From a local nursery
          </p>
          <CustomerReview
            text="Just look at the richness of this aged mulch"
            source="Flower of the Gods Nursery · Facebook"
          />
        </div>
        <PhotoGallery
          layout="hero"
          photos={[
            {
              src: "/images/optimized/dark-mulck-truckload-delivery.jpg",
              alt: "Aged mulch delivered to Flower of the Gods Nursery.",
            },
          ]}
        />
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
          <div className="mb-5">
            <PhotoGallery
              layout="hero"
              photos={[
                {
                  src: "/images/bundles/natures-blanket-premium-texture-640.webp",
                  alt: "A handful of Nature’s Blanket Premium mulch.",
                },
              ]}
            />
          </div>
          <h2 className="text-3xl font-bold">What’s in the blend?</h2>
          <p className="mt-4 leading-7">
            The wood fiber covers the surface. Dairy compost and high-quality vermicompost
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
      <section className="mx-auto grid max-w-4xl items-center gap-5 px-5 pb-12 text-[#203c29] md:grid-cols-2">
        <CustomerReview
          text="Soil seed and water had everything I needed from soil to mulch, dairy compost, high-quality vermicompost and amendments for all types of plants."
          source="Sabrina Moses · Google review"
          screenshot="/images/growers/review-mulch.png"
        />
        <div>
          <h2 className="text-2xl font-bold">Shopping for more than mulch?</h2>
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
            <a
              href="#bulk-order"
              className="inline-flex min-h-12 items-center rounded-lg bg-[#203c29] px-5 font-bold text-white"
            >
              Price my mulch delivery
            </a>
            <a
              href="/bulk-dairy-compost"
              className="inline-flex min-h-11 items-center font-semibold underline"
            >
              Dairy compost
            </a>
            <a
              href="/bulk-worm-castings"
              className="inline-flex min-h-11 items-center font-semibold underline"
            >
              Mikey’s Worm Poop
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
