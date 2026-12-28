import { BulkOrderPanel } from "@/components/BulkOrderPanel";
import {
  QuickPriceLink,
  PhotoGallery,
  GrowerVideo,
  CustomerReview,
} from "@/components/GrowerMedia";
import SEO from "@/components/layout/SEO";
import LazyYouTube from "@/components/LazyYouTube";
const photo = "/images/operations/worm-facility-1200.webp";
function CastingsReview() {
  return (
    <CustomerReview
      text="Mikey’s Worm Poop is the best I’ve ever seen!"
      source="Flower of the Gods Nursery · Google review"
      screenshot="/images/growers/review-worm.png"
    />
  );
}
export default function BulkCastings() {
  return (
    <>
      <SEO
        title="Bulk high-quality vermicompost for Arizona growers"
        description="Compare pallets, 2.2 cubic yard totes and loose Mikey’s Worm Poop high-quality vermicompost. Get ZIP-based pricing for Arizona delivery."
        canonical="https://www.organicsoilwholesale.com/bulk-worm-castings"
        ogImage={"https://www.organicsoilwholesale.com" + photo}
      />
      <section className="bg-[#f8f5ec] px-4 py-6 text-[#203c29] md:px-6 lg:py-9">
        <div className="grower-intro">
          <div className="grower-intro-copy">
            <p className="text-xs font-bold uppercase tracking-[.16em] text-[#885126]">
              Mikey’s Worm Poop · Arizona
            </p>
            <h1 className="mb-3 mt-3 text-balance text-3xl font-bold leading-[1.06] tracking-tight md:text-4xl xl:text-[2.8rem]">
              Bulk high-quality vermicompost for growers and nurseries
            </h1>
            <p className="leading-7">
              Mix Mikey’s Worm Poop into potting soil or top-dress the root zone of
              established trees. Choose bags for small batches or loose material
              for an entire growing operation.
            </p>
            <QuickPriceLink />
            <PhotoGallery
              layout="application"
              photos={[
                {
                  src: "/images/growers/castings-root-zone.webp",
                  alt: "A scoop of Mikey’s Worm Poop high-quality vermicompost being applied to the soil over a citrus tree’s root zone.",
                  fallbackSrc: photo,
                  fallbackAlt: "Inside the Mikey’s Worm Poop vermicompost facility.",
                },
              ]}
            />
          </div>
          <BulkOrderPanel productId={1001} imageUrl={photo} />
          <div className="grower-evidence">
            <GrowerVideo
              clip="worm-beds"
              title="Inside the worm beds"
              time="0:12"
            />
            <CastingsReview />
          </div>
        </div>
      </section>
      <section className="mx-auto grid max-w-4xl items-center gap-7 px-5 py-10 text-[#203c29] md:grid-cols-2">
        <div>
          <h2 className="text-3xl font-bold">
            From worm beds to finished vermicompost
          </h2>
          <p className="my-4 leading-7">
            Red wigglers feed on prepared organic material in managed beds. We
            maintain moisture, harvest the high-quality vermicompost and screen it for mixing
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
          clip="castings-compost"
          title="How red wigglers work in the beds"
          time="0:53"
        />
      </section>
    </>
  );
}
