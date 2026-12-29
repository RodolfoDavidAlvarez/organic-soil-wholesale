import { useState } from "react";

type Spread = {
  id: string;
  tab: string;
  kicker: string;
  title: string;
  leftTitle: string;
  leftBody: string;
  rightTitle: string;
  rightBody: string;
  chips: string[];
};

const SONORAN_SPREADS: Spread[] = [
  {
    id: "triangle",
    tab: "Soil Triangle & Amendments",
    kicker: "Look inside · pp. 18–27",
    title: "Read the soil before you plant",
    leftTitle: "Clay, silt, sand",
    leftBody: "Clay holds water and stays tight. Sand drains fast and dries fast. Silt sits in between. The guide matches each desert soil to a Soil Seed & Water blend.",
    rightTitle: "Three jobs in every blend",
    rightBody: "Nutrients feed the plant. Physical structure holds air and water. Biology brings living organisms into the root zone.",
    chips: ["Clay Cure", "Silky Silt Saver", "Desert Defender"],
  },
  {
    id: "depth",
    tab: "Depth & Mixing Ratios",
    kicker: "Look inside · field cards",
    title: "How deep, and how much to mix",
    leftTitle: "Confirmed field rates",
    leftBody: "Clay Cure: 5–15 tons per acre. Silky Silt Saver: 1 cup per square foot. Artemis Root Boost: backfill 1:3 with native soil.",
    rightTitle: "Amazonian Dark Earth",
    rightBody: "20% biochar and 80% dairy compost. Fold into the top 6 inches, or top-dress, then water thoroughly.",
    chips: ["1:3 backfill", "Top 6 inches", "Water in"],
  },
  {
    id: "calendar",
    tab: "Desert Planting Calendar",
    kicker: "Look inside · crop map",
    title: "Match the blend to the crop",
    leftTitle: "Orchard and grove",
    leftBody: "Seriokai for avocado and citrus. Pomona for peach and apple. Artemis for figs and pomegranates. Bacchus for grapes. Oasis for date palms.",
    rightTitle: "Finish with mulch",
    rightBody: "Nature's Blanket is the surface mulch. Keep it off the trunk, water the soil first, then cover the root zone for desert heat.",
    chips: ["Fall prep", "Planting day", "Summer mulch"],
  },
];

const VERMI_SPREADS: Spread[] = [
  {
    id: "biology",
    tab: "How Vermicompost Feeds Soil Biology",
    kicker: "Look inside · living soil",
    title: "Worms finish what compost starts",
    leftTitle: "Cooler second stage",
    leftBody: "Conventional composting heats the pile. Vermicomposting is the cooler finish: worms and microbes turn that feedstock into high-quality vermicompost.",
    rightTitle: "Root-zone biology",
    rightBody: "High-quality vermicompost carries beneficial microbes, plant-available nutrients, and a porous structure that supports water holding.",
    chips: ["Microbes", "Moisture", "Aggregates"],
  },
  {
    id: "garden",
    tab: "Garden Beds & Top-Dress",
    kicker: "Look inside · backyard beds",
    title: "A little biology goes a long way",
    leftTitle: "Mikey's Worm Poop",
    leftBody: "Use high-quality vermicompost to feed the root zone and inoculate soil. The current bag rate stays on the live product page while the published rate is confirmed.",
    rightTitle: "Build, then feed",
    rightBody: "Build the bed with compost, protect it with mulch, then top-dress a modest amount of high-quality vermicompost.",
    chips: ["Top-dress", "Transplant", "Containers"],
  },
  {
    id: "extract",
    tab: "Extracts, Teas & Scale",
    kicker: "Look inside · extracts",
    title: "Soak, squeeze, or brew",
    leftTitle: "Extract vs. tea",
    leftBody: "An extract is a soak and squeeze, used right away as a soil drench. Tea is an aerobic brew, typically 24 hours at home, and is best used as a foliar spray.",
    rightTitle: "Every scale",
    rightBody: "The same biology works from a backyard bed to a commercial windrow. Keep equipment clean and oxygenated.",
    chips: ["Extract", "Tea", "Windrow"],
  },
];

export function GuideLookInside({ guide }: { guide: "sonoran" | "vermicompost" | "hub" }) {
  const spreads = guide === "vermicompost" ? VERMI_SPREADS : SONORAN_SPREADS;
  const [active, setActive] = useState(spreads[0].id);
  const spread = spreads.find((item) => item.id === active) ?? spreads[0];
  const coverTitle = guide === "vermicompost" ? "Vermicompost Guide" : "Sonoran Planting Guide";
  const coverMeta = guide === "vermicompost" ? "Michael McMahon · v2.32" : "Sonoran Desert edition · v9.2";

  return (
    <section className="mt-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#8a6a42]">Look inside</p>
          <h2 className="mt-1 font-heading text-2xl font-bold text-[#183a23]">Preview a few spreads</h2>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {spreads.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActive(item.id)}
            className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold ${
              active === item.id ? "bg-[#183a23] text-white" : "bg-white text-[#183a23] ring-1 ring-[#183a23]/10"
            }`}
          >
            {item.tab}
          </button>
        ))}
      </div>

      <div className="mt-4 overflow-hidden rounded-[28px] bg-[#183a23] p-3 shadow-[0_18px_40px_rgba(24,58,35,0.18)] sm:p-4">
        <div className="grid gap-3 lg:grid-cols-[0.72fr_1.28fr]">
          <article className="rounded-[22px] bg-[#f4efe0] p-4 text-[#183a23]">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8a6a42]">Soil Seed & Water</p>
            <h3 className="mt-3 font-heading text-2xl font-bold leading-tight">{coverTitle}</h3>
            <p className="mt-2 text-sm text-stone-600">{coverMeta}</p>
            <div className="mt-6 grid grid-cols-3 gap-2">
              <div className="h-16 rounded-2xl bg-[#c9842a]/80" />
              <div className="h-16 rounded-2xl bg-[#3d6b4f]" />
              <div className="h-16 rounded-2xl bg-[#2f7d6d]" />
            </div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-[#8a6a42]">Nutrients · Structure · Biology</p>
          </article>

          <article className="rounded-[22px] bg-[#fffdf8] p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8a6a42]">{spread.kicker}</p>
            <h3 className="mt-2 font-heading text-xl font-bold text-[#183a23]">{spread.title}</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl bg-[#f6f3ea] p-3">
                <p className="text-sm font-semibold text-[#183a23]">{spread.leftTitle}</p>
                <p className="mt-2 text-sm leading-6 text-stone-600">{spread.leftBody}</p>
              </div>
              <div className="rounded-2xl bg-[#f6f3ea] p-3">
                <p className="text-sm font-semibold text-[#183a23]">{spread.rightTitle}</p>
                <p className="mt-2 text-sm leading-6 text-stone-600">{spread.rightBody}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {spread.chips.map((chip) => (
                <span key={chip} className="rounded-full bg-[#183a23] px-3 py-1 text-[11px] font-semibold text-white">
                  {chip}
                </span>
              ))}
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

export function GuideHighlightCards({ guide }: { guide: "sonoran" | "vermicompost" | "hub" }) {
  const cards =
    guide === "vermicompost"
      ? [
          { badge: "Biology", title: "Living inoculant", body: "High-quality vermicompost feeds the root zone and supports soil organisms.", icon: "🪱" },
          { badge: "Moisture", title: "Holds water", body: "The porous material helps desert beds stay evenly moist after watering.", icon: "💧" },
          { badge: "Extracts", title: "Soak and squeeze", body: "Use an extract as a soil drench, or brew a tea for a foliar spray.", icon: "🫙" },
        ]
      : [
          { badge: "Clay vs sand", title: "Desert soil fix", body: "Clay Cure for tight clay. Desert Defender for sandy drought soils. Silky Silt Saver for silt.", icon: "🏜️" },
          { badge: "3 pillars", title: "Biology, structure, nutrients", body: "Every blend is built to feed the plant, open the soil, and wake up biology.", icon: "🌱" },
          { badge: "Wood fiber", title: "Composted first", body: "Pre-composted wood fiber still creates air space, with less nitrogen drawdown than raw wood.", icon: "🪵" },
        ];

  return (
    <section className="mt-6">
      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#8a6a42]">What&apos;s inside</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {cards.map((card) => (
          <article key={card.title} className="rounded-[24px] bg-white p-4 shadow-[0_8px_24px_rgba(24,58,35,0.06)] ring-1 ring-[#183a23]/8">
            <div className="flex items-center justify-between">
              <span className="text-2xl" aria-hidden>
                {card.icon}
              </span>
              <span className="rounded-full bg-[#f4f0e3] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8a6a42]">
                {card.badge}
              </span>
            </div>
            <h3 className="mt-3 font-semibold text-[#183a23]">{card.title}</h3>
            <p className="mt-2 text-sm leading-6 text-stone-600">{card.body}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
