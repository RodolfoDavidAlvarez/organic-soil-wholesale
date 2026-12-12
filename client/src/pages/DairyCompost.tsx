import { BulkOrderPanel } from "@/components/BulkOrderPanel";
import { SampleLink } from "@/components/SampleLink";
import {
  QuickPriceLink,
  GrowerVideo,
  PhotoGallery,
} from "@/components/GrowerMedia";
import SEO from "@/components/layout/SEO";
import { ArrowRight, Phone } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import {
  CUSTOMER_SUPPORT_PHONE_DISPLAY,
  CUSTOMER_SUPPORT_PHONE_TEL,
} from "@/config/contact";
const title = "Bulk dairy compost for Arizona farms and orchards";
const description =
  "Compare 6-ton and 24-ton loads of Simon’s Gold dairy compost. Enter your ZIP for delivery pricing and the estimated cost per ton.";
const windrows = "/images/operations/compost-windrows-1200.webp";

export default function DairyCompost() {
  const call = (
    <a
      className="inline-flex min-h-11 items-center gap-2 font-bold underline underline-offset-4"
      href={CUSTOMER_SUPPORT_PHONE_TEL}
      data-official-support-phone="true"
      onClick={() => trackEvent("Dairy Compost Call", { source: "analysis" })}
    >
      <Phone size={16} />
      {CUSTOMER_SUPPORT_PHONE_DISPLAY}
    </a>
  );
  return (
    <>
      <SEO
        title={title}
        description={description}
        canonical="https://www.organicsoilwholesale.com/bulk-dairy-compost"
        ogImage="https://www.organicsoilwholesale.com/images/growers/orchard-field.jpg"
      />
      <section className="bg-[#f8f5ec] px-4 py-6 text-[#203c29] md:px-6 lg:py-9">
        <div className="grower-intro">
          <div className="grower-intro-copy">
            <p className="text-xs font-bold uppercase tracking-[.16em] text-[#885126]">
              Simon’s Gold · Made in Arizona
            </p>
            <h1 className="mb-3 mt-3 text-balance text-3xl font-bold leading-[1.06] tracking-tight md:text-4xl xl:text-[2.8rem]">
              {title}
            </h1>
            <p className="max-w-xl leading-7 text-stone-700">
              Add organic matter to orchard rows or fields. Compare the
              delivered cost per ton for 6-ton and 24-ton loads.
            </p>
            <QuickPriceLink />
            <PhotoGallery
              layout="application"
              photos={[
                {
                  src: "/images/growers/compost-orchard.webp",
                  alt: "Dairy compost spread over soil between orchard rows.",
                  fallbackSrc: windrows,
                  fallbackAlt: "Dairy compost windrows in Arizona.",
                },
              ]}
            />
          </div>
          <BulkOrderPanel productId={1000} imageUrl={windrows} />
          <div className="grower-field">
            <GrowerVideo
              clip="orchard-field"
              title="Orchard and field spreading"
              time="0:16"
            />
            <a
              href="#process"
              className="group block text-center text-sm font-semibold hover:underline"
            >
              <div className="relative mb-2 aspect-video overflow-hidden rounded-2xl">
                <img
                  src="/images/growers/compost-operation.jpg"
                  alt=""
                  className="h-full w-full object-cover"
                />
                <span className="absolute bottom-2 right-2 rounded-full bg-black/70 p-2 text-white">
                  <ArrowRight className="rotate-90" size={16} aria-hidden />
                </span>
              </div>
              How we make Simon’s Gold
            </a>
          </div>
        </div>
      </section>
      <section
        id="orchard"
        aria-labelledby="orchard-heading"
        className="mx-auto max-w-6xl scroll-mt-24 px-5 pt-10 text-[#203c29] md:pt-16"
      >
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h2
              id="orchard-heading"
              className="text-3xl font-bold tracking-tight"
            >
              Better soil, row by row
            </h2>
            <p className="mt-3 leading-7 text-stone-700">
              Simon’s Gold adds organic matter to the soil beneath your trees
              and helps it hold moisture between irrigations. Want to feel the
              texture before you order a truckload?
            </p>
          </div>
          <SampleLink
            productId={1000}
            volume="Bulk / truckloads"
            source="dairy-field"
          />
        </div>
        <PhotoGallery
          layout="fieldPair"
          photos={[
            {
              src: "/images/growers/dairy-farm.webp",
              alt: "Green farm fields surrounding rows of dairy compost, seen from above.",
            },
            {
              src: "/images/bundles/simons-gold-texture-640.webp",
              fullSrc: "/images/optimized/compost-texture-look.jpg",
              alt: "A handful of Simon’s Gold dairy compost, up close.",
            },
          ]}
        />
      </section>
      <section
        id="process"
        className="mx-auto grid max-w-6xl scroll-mt-20 items-center gap-8 px-5 py-10 text-[#203c29] md:grid-cols-2 md:py-16"
      >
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
          <GrowerVideo
            clip="compost-operation"
            title="Inside the dairy compost operation"
            time="0:27"
          />
          <a
            className="mt-2 inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4"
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
          <a
            href="#bulk-order"
            className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-lg bg-[#203c29] px-5 font-bold text-white"
          >
            Compare delivered prices <ArrowRight size={17} aria-hidden />
          </a>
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
