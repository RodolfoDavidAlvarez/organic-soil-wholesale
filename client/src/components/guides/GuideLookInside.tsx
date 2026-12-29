import { useState } from "react";
import {
  CalendarDays,
  Droplets,
  FlaskConical,
  Layers,
  Leaf,
  Ruler,
  Scale,
  Sprout,
  Trees,
  type LucideIcon,
} from "lucide-react";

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

export type GuidePreviewCard = {
  icon: LucideIcon;
  label: string;
  tone: "amber" | "gold" | "teal" | "cream" | "forest";
};

export const SONORAN_PREVIEW_CARDS: GuidePreviewCard[] = [
  { icon: Layers, label: "Soil Triangle", tone: "amber" },
  { icon: Ruler, label: "Field Rates", tone: "gold" },
  { icon: CalendarDays, label: "Desert Calendar", tone: "teal" },
];

export const VERMI_PREVIEW_CARDS: GuidePreviewCard[] = [
  { icon: Sprout, label: "Living Biology", tone: "cream" },
  { icon: FlaskConical, label: "Teas & Extracts", tone: "gold" },
  { icon: Scale, label: "Scale Rates", tone: "forest" },
];

const TONE_CLASS: Record<GuidePreviewCard["tone"], string> = {
  amber: "bg-[#c9842a] text-[#fff8ea]",
  gold: "bg-[#d7b56d] text-[#183a23]",
  teal: "bg-[#2f7d6d] text-white",
  cream: "bg-[#efe4c8] text-[#183a23]",
  forest: "bg-[#3d6b4f] text-white",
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
    leftBody: "Use high-quality vermicompost to feed the root zone and inoculate soil. A modest top-dress goes a long way in a backyard bed.",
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

export function GuideMiniPageCards({ cards }: { cards: GuidePreviewCard[] }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div key={card.label} className={`flex min-h-[84px] flex-col rounded-2xl px-2 py-2 ${TONE_CLASS[card.tone]}`}>
            <Icon className="h-4 w-4" aria-hidden />
            <p className="mt-1 text-[11px] font-semibold leading-4">{card.label}</p>
            <div className="mt-auto space-y-1 pt-2" aria-hidden>
              <div className="h-0.5 w-full rounded-full bg-current opacity-35" />
              <div className="h-0.5 w-4/5 rounded-full bg-current opacity-25" />
              <div className="h-0.5 w-3/5 rounded-full bg-current opacity-20" />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function SoilTriangleGraphic() {
  return (
    <div className="rounded-2xl bg-[#f6f3ea] p-3">
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8a6a42]">Soil triangle</p>
      <svg viewBox="0 0 220 132" className="mt-2 h-28 w-full" role="img" aria-label="Clay, silt, and sand soil triangle">
        <polygon points="110,10 18,118 202,118" fill="#efe4c8" stroke="#183a23" strokeWidth="2" />
        <circle cx="110" cy="46" r="16" fill="#c9842a" />
        <circle cx="62" cy="96" r="16" fill="#d7b56d" />
        <circle cx="158" cy="96" r="16" fill="#2f7d6d" />
        <text x="110" y="50" textAnchor="middle" fontSize="9" fontWeight="700" fill="#fff8ea">Clay</text>
        <text x="62" y="100" textAnchor="middle" fontSize="9" fontWeight="700" fill="#183a23">Silt</text>
        <text x="158" y="100" textAnchor="middle" fontSize="9" fontWeight="700" fill="#fff">Sand</text>
      </svg>
    </div>
  );
}

function FieldRateTable() {
  const rows = [
    ["Clay Cure", "5–15 tons/acre"],
    ["Silky Silt Saver", "1 cup / sq ft"],
    ["Artemis Root Boost", "1:3 backfill"],
  ];
  return (
    <div className="overflow-hidden rounded-2xl bg-[#f6f3ea]">
      <p className="px-3 pt-3 text-[11px] font-bold uppercase tracking-[0.14em] text-[#8a6a42]">Field card</p>
      <table className="mt-2 w-full text-left text-xs">
        <tbody>
          {rows.map(([name, rate]) => (
            <tr key={name} className="border-t border-[#183a23]/8">
              <th className="px-3 py-2 font-semibold text-[#183a23]">{name}</th>
              <td className="px-3 py-2 text-right font-semibold text-[#3d6b4f]">{rate}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CalendarGraphic() {
  const months = [
    ["Fall", "Prep beds"],
    ["Plant", "Match blend"],
    ["Summer", "Mulch + water"],
  ];
  return (
    <div className="grid grid-cols-3 gap-2">
      {months.map(([season, action]) => (
        <div key={season} className="rounded-2xl bg-[#f6f3ea] p-3 text-center">
          <CalendarDays className="mx-auto h-4 w-4 text-[#3d6b4f]" aria-hidden />
          <p className="mt-2 text-xs font-semibold text-[#183a23]">{season}</p>
          <p className="mt-1 text-[11px] leading-4 text-stone-600">{action}</p>
        </div>
      ))}
    </div>
  );
}

function BiologyGraphic() {
  const rows = [
    ["Microbes", 88],
    ["Moisture", 74],
    ["Aggregates", 80],
  ];
  return (
    <div className="rounded-2xl bg-[#f6f3ea] p-3">
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8a6a42]">Living soil</p>
      <div className="mt-3 space-y-2">
        {rows.map(([label, width]) => (
          <div key={label}>
            <div className="mb-1 flex justify-between text-[11px] font-semibold text-[#183a23]">
              <span>{label}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white">
              <div className="h-full rounded-full bg-[#2f7d6d]" style={{ width: `${width}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function BedLayerGraphic() {
  return (
    <div className="overflow-hidden rounded-2xl bg-[#183a23] p-3 text-white">
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#d7c39a]">Bed layers</p>
      <div className="mt-2 overflow-hidden rounded-xl">
        <div className="bg-[#6b4a2b] px-3 py-2 text-[11px] font-semibold">Nature&apos;s Blanket mulch</div>
        <div className="bg-[#d7b56d] px-3 py-2 text-[11px] font-semibold text-[#183a23]">High-quality vermicompost top-dress</div>
        <div className="bg-[#b08968] px-3 py-3 text-[11px] font-semibold text-[#183a23]">Compost-built garden soil</div>
      </div>
    </div>
  );
}

function ExtractGraphic() {
  const steps = [
    { icon: Droplets, label: "Soak" },
    { icon: FlaskConical, label: "Squeeze" },
    { icon: Leaf, label: "Drench or spray" },
  ];
  return (
    <div className="grid grid-cols-3 gap-2">
      {steps.map((step) => {
        const Icon = step.icon;
        return (
          <div key={step.label} className="rounded-2xl bg-[#f6f3ea] p-3 text-center">
            <Icon className="mx-auto h-4 w-4 text-[#3d6b4f]" aria-hidden />
            <p className="mt-2 text-[11px] font-semibold leading-4 text-[#183a23]">{step.label}</p>
          </div>
        );
      })}
    </div>
  );
}

function SpreadGraphic({ id }: { id: string }) {
  if (id === "triangle") return <SoilTriangleGraphic />;
  if (id === "depth") return <FieldRateTable />;
  if (id === "calendar") return <CalendarGraphic />;
  if (id === "biology") return <BiologyGraphic />;
  if (id === "garden") return <BedLayerGraphic />;
  return <ExtractGraphic />;
}

export function GuideLookInside({ guide }: { guide: "sonoran" | "vermicompost" | "hub" }) {
  const spreads = guide === "vermicompost" ? VERMI_SPREADS : SONORAN_SPREADS;
  const [active, setActive] = useState(spreads[0].id);
  const spread = spreads.find((item) => item.id === active) ?? spreads[0];
  const coverTitle = guide === "vermicompost" ? "Vermicompost Guide" : "Sonoran Planting Guide";
  const coverMeta = guide === "vermicompost" ? "Michael McMahon · v2.32" : "Sonoran Desert edition · v9.2";
  const previewCards = guide === "vermicompost" ? VERMI_PREVIEW_CARDS : SONORAN_PREVIEW_CARDS;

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
            <div className="mt-5">
              <GuideMiniPageCards cards={previewCards} />
            </div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-[#8a6a42]">Nutrients · Structure · Biology</p>
          </article>

          <article className="rounded-[22px] bg-[#fffdf8] p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8a6a42]">{spread.kicker}</p>
            <h3 className="mt-2 font-heading text-xl font-bold text-[#183a23]">{spread.title}</h3>
            <div className="mt-4">
              <SpreadGraphic id={spread.id} />
            </div>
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
          { badge: "Biology", title: "Living inoculant", body: "High-quality vermicompost feeds the root zone and supports soil organisms.", icon: Sprout },
          { badge: "Moisture", title: "Holds water", body: "The porous material helps desert beds stay evenly moist after watering.", icon: Droplets },
          { badge: "Extracts", title: "Soak and squeeze", body: "Use an extract as a soil drench, or brew a tea for a foliar spray.", icon: FlaskConical },
        ]
      : [
          { badge: "Clay vs sand", title: "Desert soil fix", body: "Clay Cure for tight clay. Desert Defender for sandy drought soils. Silky Silt Saver for silt.", icon: Layers },
          { badge: "3 pillars", title: "Biology, structure, nutrients", body: "Every blend is built to feed the plant, open the soil, and wake up biology.", icon: Sprout },
          { badge: "Wood fiber", title: "Composted first", body: "Pre-composted wood fiber still creates air space, with less nitrogen drawdown than raw wood.", icon: Trees },
        ];

  return (
    <section className="mt-6">
      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#8a6a42]">What&apos;s inside</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <article key={card.title} className="rounded-[24px] bg-white p-4 shadow-[0_8px_24px_rgba(24,58,35,0.06)] ring-1 ring-[#183a23]/8">
              <div className="flex items-center justify-between">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f4f0e3] text-[#183a23]">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <span className="rounded-full bg-[#f4f0e3] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8a6a42]">
                  {card.badge}
                </span>
              </div>
              <h3 className="mt-3 font-semibold text-[#183a23]">{card.title}</h3>
              <p className="mt-2 text-sm leading-6 text-stone-600">{card.body}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
