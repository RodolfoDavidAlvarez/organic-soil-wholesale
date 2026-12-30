import { useState } from "react";
import {
  Droplets,
  FlaskConical,
  Layers,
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

export type GuidePreviewKind = "triangle" | "rates" | "calendar" | "biology" | "extract" | "scale";

export type GuidePreviewCard = {
  kind: GuidePreviewKind;
  label: string;
};

export const SONORAN_PREVIEW_CARDS: GuidePreviewCard[] = [
  { kind: "triangle", label: "Soil Triangle" },
  { kind: "rates", label: "Field Rates" },
  { kind: "calendar", label: "Desert Calendar" },
];

export const VERMI_PREVIEW_CARDS: GuidePreviewCard[] = [
  { kind: "biology", label: "Living Biology" },
  { kind: "extract", label: "Teas & Extracts" },
  { kind: "scale", label: "Scale Rates" },
];

const SONORAN_SPREADS: Spread[] = [
  {
    id: "triangle",
    tab: "Soil Triangle",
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
    tab: "Field rates",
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
    tab: "Planting calendar",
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
    tab: "Living biology",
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
    tab: "Garden beds",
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
    tab: "Extracts & scale",
    kicker: "Look inside · extracts",
    title: "Soak, squeeze, or brew",
    leftTitle: "Extract vs. tea",
    leftBody: "An extract is a soak and squeeze, used right away as a soil drench. Tea is an aerobic brew, typically 24 hours at home, and is best used as a foliar spray.",
    rightTitle: "Every scale",
    rightBody: "The same biology works from a backyard bed to a commercial windrow. Keep equipment clean and oxygenated.",
    chips: ["Extract", "Tea", "Windrow"],
  },
];

function MiniTriangle() {
  return (
    <svg viewBox="0 0 120 92" className="h-full w-full" role="img" aria-label="Clay, silt, and sand soil texture triangle">
      <polygon points="60,8 10,82 110,82" fill="#f4ead2" stroke="#183a23" strokeWidth="1.6" />
      <polygon points="60,8 38,46 82,46" fill="#c9842a" opacity="0.92" />
      <polygon points="10,82 38,46 60,82" fill="#d7b56d" />
      <polygon points="110,82 82,46 60,82" fill="#2f7d6d" />
      <text x="60" y="34" textAnchor="middle" fontSize="8" fontWeight="700" fill="#fff8ea">Clay</text>
      <text x="34" y="72" textAnchor="middle" fontSize="8" fontWeight="700" fill="#183a23">Silt</text>
      <text x="86" y="72" textAnchor="middle" fontSize="8" fontWeight="700" fill="#fff">Sand</text>
    </svg>
  );
}

function MiniRates() {
  const rows = [
    ["Clay Cure", "5–15 t/ac"],
    ["Silky Silt Saver", "1 cup/sq ft"],
    ["Artemis", "1:3 mix"],
  ];
  return (
    <div className="flex h-full flex-col justify-center gap-1 px-1.5">
      {rows.map(([name, rate]) => (
        <div key={name} className="rounded-md bg-[#f6f3ea] px-1 py-1">
          <p className="text-[8px] font-semibold leading-3 text-[#183a23]">{name}</p>
          <p className="whitespace-nowrap text-[8px] font-bold tabular-nums leading-3 text-[#3d6b4f]">{rate}</p>
        </div>
      ))}
    </div>
  );
}

function MiniCalendar() {
  const seasons = [
    ["Fall", "Prep", "bg-[#d7b56d] text-[#183a23]"],
    ["Cool", "Plant", "bg-[#183a23] text-white"],
    ["Heat", "Mulch", "bg-[#2f7d6d] text-white"],
  ];
  return (
    <div className="flex h-full flex-col justify-center gap-1 px-1.5">
      {seasons.map(([season, action, tone]) => (
        <div key={season} className={`flex items-center justify-between rounded-md px-1.5 py-1 ${tone}`}>
          <span className="text-[9px] font-bold">{season}</span>
          <span className="text-[9px] font-semibold">{action}</span>
        </div>
      ))}
    </div>
  );
}

function MiniBiology() {
  return (
    <svg viewBox="0 0 120 92" className="h-full w-full" role="img" aria-label="Living biology soil food web">
      <rect x="8" y="58" width="104" height="26" rx="6" fill="#c4a574" />
      <rect x="8" y="42" width="104" height="18" rx="5" fill="#8a6238" />
      <path d="M60 42 C60 30 60 22 60 14" stroke="#efe4c8" strokeWidth="1.6" fill="none" />
      <path d="M60 22 C52 16 46 18 44 12" stroke="#7dba6a" strokeWidth="1.6" fill="none" />
      <path d="M60 20 C70 14 76 16 80 10" stroke="#9dcc7a" strokeWidth="1.6" fill="none" />
      <circle cx="28" cy="52" r="3.2" fill="#d7c39a" />
      <circle cx="46" cy="50" r="2.4" fill="#efe4c8" />
      <circle cx="78" cy="53" r="2.8" fill="#d7c39a" />
      <circle cx="94" cy="49" r="2.2" fill="#efe4c8" />
      <path d="M22 70 C34 64 40 76 52 70 C64 64 72 76 86 70" fill="none" stroke="#183a23" strokeWidth="1.5" />
      <text x="60" y="88" textAnchor="middle" fontSize="7" fontWeight="700" fill="#183a23">Food web</text>
    </svg>
  );
}

function MiniExtract() {
  const steps = [
    ["1", "Soak"],
    ["2", "Squeeze"],
    ["3", "Drench"],
  ];
  return (
    <div className="flex h-full items-center justify-between gap-1 px-1.5">
      {steps.map(([n, label], index) => (
        <div key={label} className="flex flex-1 flex-col items-center">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#183a23] text-[9px] font-bold text-white">{n}</span>
          <span className="mt-1 text-[8px] font-semibold text-[#183a23]">{label}</span>
          {index < steps.length - 1 && <span className="sr-only">then</span>}
        </div>
      ))}
    </div>
  );
}

function MiniScale() {
  const rows = [
    ["Bed", "Top-dress"],
    ["Garden", "Extract"],
    ["Windrow", "Tea"],
  ];
  return (
    <div className="flex h-full flex-col justify-center gap-1 px-1.5">
      {rows.map(([scale, use]) => (
        <div key={scale} className="flex items-center justify-between rounded-md bg-[#183a23]/6 px-1.5 py-1">
          <span className="text-[8px] font-bold text-[#183a23]">{scale}</span>
          <span className="text-[8px] font-semibold text-[#3d6b4f]">{use}</span>
        </div>
      ))}
    </div>
  );
}

function MiniGraphic({ kind }: { kind: GuidePreviewKind }) {
  if (kind === "triangle") return <MiniTriangle />;
  if (kind === "rates") return <MiniRates />;
  if (kind === "calendar") return <MiniCalendar />;
  if (kind === "biology") return <MiniBiology />;
  if (kind === "extract") return <MiniExtract />;
  return <MiniScale />;
}

export function GuideMiniPageCards({ cards }: { cards: GuidePreviewCard[] }) {
  return (
    <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
      {cards.map((card) => (
        <figure
          key={card.label}
          className="overflow-hidden rounded-[14px] bg-[#fffdf8] text-[#183a23] shadow-[0_1px_0_rgba(24,58,35,0.06)] ring-1 ring-[#183a23]/10"
        >
          <figcaption className="border-b border-[#183a23]/8 px-1 py-1 text-center text-[9px] font-bold uppercase leading-3 tracking-[0.06em] text-[#8a6a42]">
            {card.label}
          </figcaption>
          <div className="h-[108px] sm:h-[118px]">
            <MiniGraphic kind={card.kind} />
          </div>
        </figure>
      ))}
    </div>
  );
}

function SoilTriangleGraphic() {
  return (
    <div className="rounded-[20px] bg-[#f6f3ea] p-3 ring-1 ring-[#183a23]/8">
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8a6a42]">Soil texture triangle</p>
      <svg viewBox="0 0 280 168" className="mt-2 h-40 w-full" role="img" aria-label="Clay, silt, and sand soil triangle">
        <polygon points="140,12 22,150 258,150" fill="#f4ead2" stroke="#183a23" strokeWidth="2" />
        <polygon points="140,12 86,86 194,86" fill="#c9842a" />
        <polygon points="22,150 86,86 140,150" fill="#d7b56d" />
        <polygon points="258,150 194,86 140,150" fill="#2f7d6d" />
        <text x="140" y="62" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff8ea">Clay</text>
        <text x="78" y="128" textAnchor="middle" fontSize="13" fontWeight="700" fill="#183a23">Silt</text>
        <text x="202" y="128" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff">Sand</text>
      </svg>
      <p className="mt-1 text-center text-xs leading-5 text-stone-600">Clay Cure · Silky Silt Saver · Desert Defender</p>
    </div>
  );
}

function FieldRateTable() {
  const rows = [
    ["Clay Cure", "5–15 tons/acre"],
    ["Silky Silt Saver", "1 cup / sq ft"],
    ["Artemis Root Boost", "1:3 backfill"],
    ["Amazonian Dark Earth", "Top 6 inches"],
  ];
  return (
    <div className="overflow-hidden rounded-[20px] bg-[#f6f3ea] ring-1 ring-[#183a23]/8">
      <p className="px-3 pt-3 text-[11px] font-bold uppercase tracking-[0.14em] text-[#8a6a42]">Confirmed field rates</p>
      <table className="mt-2 w-full text-left text-sm">
        <tbody>
          {rows.map(([name, rate]) => (
            <tr key={name} className="border-t border-[#183a23]/8">
              <th className="px-3 py-2.5 font-semibold text-[#183a23]">{name}</th>
              <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-[#3d6b4f]">{rate}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CalendarGraphic() {
  const seasons = [
    ["Fall", "Prep beds", "Sep–Nov"],
    ["Plant", "Match blend", "Oct–Mar"],
    ["Summer", "Mulch + water", "May–Aug"],
  ];
  return (
    <div className="grid grid-cols-3 gap-2">
      {seasons.map(([season, action, when]) => (
        <div key={season} className="rounded-[18px] bg-[#f6f3ea] p-3 text-center ring-1 ring-[#183a23]/8">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#8a6a42]">{when}</p>
          <p className="mt-2 text-sm font-semibold text-[#183a23]">{season}</p>
          <p className="mt-1 text-xs leading-4 text-stone-600">{action}</p>
        </div>
      ))}
    </div>
  );
}

function BiologyGraphic() {
  return (
    <div className="rounded-[20px] bg-[#f6f3ea] p-3 ring-1 ring-[#183a23]/8">
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8a6a42]">Living biology · soil food web</p>
      <svg viewBox="0 0 320 150" className="mt-2 h-36 w-full" role="img" aria-label="Soil food web from organic matter to plants">
        <rect x="16" y="108" width="288" height="28" rx="8" fill="#c4a574" />
        <rect x="16" y="78" width="288" height="32" rx="8" fill="#8a6238" />
        <path d="M160 78 C160 58 160 42 160 24" stroke="#efe4c8" strokeWidth="3" fill="none" />
        <path d="M160 46 C140 34 124 38 116 22" stroke="#7dba6a" strokeWidth="3" fill="none" />
        <path d="M160 42 C184 30 200 34 210 18" stroke="#9dcc7a" strokeWidth="3" fill="none" />
        <circle cx="70" cy="96" r="7" fill="#d7c39a" />
        <circle cx="108" cy="92" r="5" fill="#efe4c8" />
        <circle cx="214" cy="98" r="6" fill="#d7c39a" />
        <circle cx="252" cy="90" r="4.5" fill="#efe4c8" />
        <path d="M48 124 C78 112 96 136 128 122 C160 108 188 136 224 122 C250 112 268 128 286 120" fill="none" stroke="#183a23" strokeWidth="2.4" />
        <text x="160" y="18" textAnchor="middle" fontSize="11" fontWeight="700" fill="#183a23">Plant</text>
        <text x="48" y="72" fontSize="10" fontWeight="700" fill="#183a23">Microbes</text>
        <text x="230" y="72" fontSize="10" fontWeight="700" fill="#183a23">Worms</text>
      </svg>
    </div>
  );
}

function BedLayerGraphic() {
  return (
    <div className="overflow-hidden rounded-[20px] bg-[#183a23] p-3 text-white">
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#d7c39a]">Bed layers</p>
      <div className="mt-2 overflow-hidden rounded-xl">
        <div className="bg-[#6b4a2b] px-3 py-2 text-xs font-semibold">Nature&apos;s Blanket mulch</div>
        <div className="bg-[#d7b56d] px-3 py-2 text-xs font-semibold text-[#183a23]">High-quality vermicompost top-dress</div>
        <div className="bg-[#b08968] px-3 py-3 text-xs font-semibold text-[#183a23]">Compost-built garden soil</div>
      </div>
    </div>
  );
}

function ExtractGraphic() {
  const steps = [
    { n: "1", label: "Soak", note: "Steep in water" },
    { n: "2", label: "Squeeze", note: "Press the liquid" },
    { n: "3", label: "Use now", note: "Drench or spray" },
  ];
  return (
    <div className="grid grid-cols-3 gap-2">
      {steps.map((step) => (
        <div key={step.label} className="rounded-[18px] bg-[#f6f3ea] p-3 text-center ring-1 ring-[#183a23]/8">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#183a23] text-sm font-bold text-white">{step.n}</span>
          <p className="mt-2 text-sm font-semibold text-[#183a23]">{step.label}</p>
          <p className="mt-1 text-[11px] leading-4 text-stone-600">{step.note}</p>
        </div>
      ))}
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
    <section className="mt-5">
      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#8a6a42]">Look inside</p>
      <h2 className="mt-1 font-heading text-[1.45rem] font-bold leading-tight text-[#183a23] sm:text-2xl">Preview a few spreads</h2>

      <div className="mt-3 flex flex-wrap gap-2">
        {spreads.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActive(item.id)}
            className={`min-h-11 rounded-full px-4 text-sm font-semibold ${
              active === item.id ? "bg-[#183a23] text-white" : "bg-white text-[#183a23] ring-1 ring-[#183a23]/10"
            }`}
          >
            {item.tab}
          </button>
        ))}
      </div>

      <div className="mt-3 overflow-hidden rounded-[24px] bg-[#183a23] p-2.5 shadow-[0_18px_40px_rgba(24,58,35,0.16)] sm:p-4">
        <div className="grid gap-2.5 lg:grid-cols-[0.72fr_1.28fr]">
          <article className="rounded-[20px] bg-[#f4efe0] p-4 text-[#183a23]">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#8a6a42]">Soil Seed & Water</p>
            <h3 className="mt-2 font-heading text-[1.35rem] font-bold leading-tight">{coverTitle}</h3>
            <p className="mt-1.5 text-sm text-stone-600">{coverMeta}</p>
            <div className="mt-4">
              <GuideMiniPageCards cards={previewCards} />
            </div>
            <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8a6a42]">Nutrients · Structure · Biology</p>
          </article>

          <article className="rounded-[20px] bg-[#fffdf8] p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8a6a42]">{spread.kicker}</p>
            <h3 className="mt-1.5 font-heading text-xl font-bold text-[#183a23]">{spread.title}</h3>
            <div className="mt-3">
              <SpreadGraphic id={spread.id} />
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <div className="rounded-2xl bg-[#f6f3ea] p-3">
                <p className="text-sm font-semibold text-[#183a23]">{spread.leftTitle}</p>
                <p className="mt-1.5 text-sm leading-6 text-stone-600">{spread.leftBody}</p>
              </div>
              <div className="rounded-2xl bg-[#f6f3ea] p-3">
                <p className="text-sm font-semibold text-[#183a23]">{spread.rightTitle}</p>
                <p className="mt-1.5 text-sm leading-6 text-stone-600">{spread.rightBody}</p>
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
    <section className="mt-5">
      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#8a6a42]">What&apos;s inside</p>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon as LucideIcon;
          return (
            <article key={card.title} className="rounded-[22px] bg-white p-4 shadow-[0_8px_24px_rgba(24,58,35,0.05)] ring-1 ring-[#183a23]/8">
              <div className="flex items-center justify-between">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f4f0e3] text-[#183a23]">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <span className="rounded-full bg-[#f4f0e3] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8a6a42]">
                  {card.badge}
                </span>
              </div>
              <h3 className="mt-3 text-[15px] font-semibold text-[#183a23]">{card.title}</h3>
              <p className="mt-1.5 text-sm leading-6 text-stone-600">{card.body}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}
