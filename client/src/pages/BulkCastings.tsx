import { BulkOrderPanel } from "@/components/BulkOrderPanel";
import {
  QuickPriceLink,
  GrowerVideo,
  CustomerReview,
} from "@/components/GrowerMedia";
import SEO from "@/components/layout/SEO";
import LazyYouTube from "@/components/LazyYouTube";
const photo = "/images/operations/worm-facility-1200.webp";
function CastingsReview() {
  return (
    <CustomerReview
      text="The worm castings are the best I’ve ever seen!"
      source="Flower of the Gods Nursery · Google review"
      screenshot="/images/growers/review-worm.png"
    />
  );
}
export default function BulkCastings() {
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
            <h1 className="my-4 text-3xl font-bold tracking-tight md:text-5xl">
              Bulk worm castings for growers and nurseries
            </h1>
            <p className="leading-7">
              Mix castings into potting soil or top-dress the root zone of
              established trees. Choose bags for small batches or loose material
              for an entire growing operation.
            </p>
            <QuickPriceLink />
            <div className="mt-5">
              <GrowerVideo
                clip="worm-beds"
                title="Inside the worm beds"
                time="0:12"
              />
            </div>
            <div className="hidden lg:block">
              <CastingsReview />
            </div>
          </div>
          <BulkOrderPanel productId={1001} imageUrl={photo} />
        </div>
      </section>
      <div className="mx-auto max-w-2xl px-5 py-3 lg:hidden">
        <CastingsReview />
      </div>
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
