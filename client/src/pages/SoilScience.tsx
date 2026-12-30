import { useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import { Check } from "lucide-react";
import {
  BLEND_SCIENCE,
  CONVENTIONAL_VS_SSW,
  INGREDIENT_ROLES,
  WOOD_FIBER_COMPARISON,
  groupIngredientsByRole,
} from "@shared/soilScienceCatalog.js";
import { PillarMeters } from "@/components/studio/StudioBits";

const PILLAR_SCORES: Record<string, { nutrients: number; structure: number; biology: number }> = {
  nutrients: { nutrients: 5, structure: 2, biology: 2 },
  structure: { nutrients: 2, structure: 5, biology: 2 },
  biology: { nutrients: 3, structure: 3, biology: 5 },
};

const PILLAR_STORY: Record<string, string> = {
  nutrients: "Desert soils often lock minerals away from roots. Compost, volcanic tuff, and crop minerals put plant food back into the root zone.",
  structure: "Baked clay and fast-draining sand both struggle in Phoenix heat. Pre-composted wood fiber, zeolite, and biochar open air space and hold water.",
  biology: "Hot, dry ground is quiet biology. High-quality vermicompost and compost bring living organisms back to the roots.",
};

const FIBER_SCORES = [
  {
    material: "Peat or coco coir",
    water: 4,
    nitrogen: 2,
    desert: 2,
    sustainability: 2,
  },
  {
    material: "Raw wood fiber",
    water: 2,
    nitrogen: 1,
    desert: 2,
    sustainability: 3,
  },
  {
    material: "Soil Seed & Water pre-composted wood fiber and Nature's Blanket",
    water: 5,
    nitrogen: 4,
    desert: 5,
    sustainability: 5,
  },
];

const METRICS = [
  { key: "water", label: "Water retention" },
  { key: "nitrogen", label: "Nitrogen balance" },
  { key: "desert", label: "Desert longevity" },
  { key: "sustainability", label: "Sustainability" },
] as const;

function PillarArt({ id, active }: { id: string; active: boolean }) {
  const ink = active ? "#f4efe0" : "#183a23";
  const accent = active ? "#d7c39a" : "#c9842a";
  const soil = active ? "#2f5a40" : "#c4a574";
  const deep = active ? "#1d3b2a" : "#8a6238";
  if (id === "structure") {
    return (
      <svg viewBox="0 0 160 88" className="h-[72px] w-full" aria-hidden>
        <rect x="10" y="48" width="140" height="30" rx="10" fill={deep} />
        <rect x="10" y="36" width="140" height="18" rx="8" fill={soil} />
        <circle cx="34" cy="52" r="9" fill={accent} />
        <circle cx="62" cy="58" r="11" fill={active ? "#efe4c8" : "#f4ead2"} />
        <circle cx="96" cy="50" r="8" fill={accent} opacity="0.85" />
        <circle cx="124" cy="57" r="7" fill={active ? "#f4efe0" : "#fff8ea"} />
        <path d="M28 28 C48 16 70 30 92 18 C112 8 128 22 142 14" fill="none" stroke={ink} strokeWidth="2.2" />
        <path d="M40 34 v10 M78 32 v12 M118 30 v12" stroke={ink} strokeWidth="1.4" opacity="0.7" />
      </svg>
    );
  }
  if (id === "biology") {
    return (
      <svg viewBox="0 0 160 88" className="h-[72px] w-full" aria-hidden>
        <rect x="10" y="50" width="140" height="28" rx="10" fill={deep} />
        <rect x="10" y="38" width="140" height="16" rx="8" fill={soil} />
        <path d="M80 38 C80 24 80 16 80 8" stroke={ink} strokeWidth="2.2" fill="none" />
        <path d="M80 20 C66 12 58 16 52 6" stroke="#7dba6a" strokeWidth="2.2" fill="none" />
        <path d="M80 18 C96 10 104 14 112 4" stroke="#9dcc7a" strokeWidth="2.2" fill="none" />
        <circle cx="36" cy="48" r="3.4" fill={accent} />
        <circle cx="54" cy="46" r="2.6" fill={active ? "#f4efe0" : "#183a23"} />
        <circle cx="108" cy="49" r="3.2" fill={accent} />
        <circle cx="128" cy="45" r="2.4" fill={active ? "#f4efe0" : "#183a23"} />
        <path d="M28 66 C48 56 62 72 84 62 C104 54 120 70 140 60" fill="none" stroke={ink} strokeWidth="2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 160 88" className="h-[72px] w-full" aria-hidden>
      <rect x="10" y="50" width="140" height="28" rx="10" fill={deep} />
      <rect x="10" y="38" width="140" height="16" rx="8" fill={soil} />
      <path d="M80 38 C80 24 80 16 80 8" stroke={ink} strokeWidth="2.2" fill="none" />
      <path d="M80 20 C66 12 58 16 52 6" stroke="#7dba6a" strokeWidth="2.2" fill="none" />
      <path d="M80 18 C96 10 104 14 112 4" stroke="#9dcc7a" strokeWidth="2.2" fill="none" />
      <polygon points="32,46 38,40 44,46 38,54" fill={accent} />
      <polygon points="58,48 63,43 68,48 63,55" fill={active ? "#f4efe0" : "#fff8ea"} />
      <polygon points="96,46 102,39 108,46 102,55" fill={accent} />
      <polygon points="124,49 128,44 132,49 128,55" fill={active ? "#f4efe0" : "#183a23"} />
    </svg>
  );
}

function ScoreBar({ value }: { value: number }) {
  return (
    <div className="h-2 overflow-hidden rounded-full bg-[#ece7da]">
      <div className="h-full rounded-full bg-[#183a23] transition-all duration-300" style={{ width: `${value * 20}%` }} />
    </div>
  );
}

export default function SoilScience() {
  const [pillar, setPillar] = useState(INGREDIENT_ROLES[0]?.id ?? "nutrients");
  const [selectedSlug, setSelectedSlug] = useState(BLEND_SCIENCE.find((item) => item.slug === "garden-craft")?.slug ?? BLEND_SCIENCE[0]?.slug ?? "");
  const [material, setMaterial] = useState(WOOD_FIBER_COMPARISON[2]?.material ?? WOOD_FIBER_COMPARISON[0]?.material ?? "");

  const blend = useMemo(
    () => BLEND_SCIENCE.find((item) => item.slug === selectedSlug) ?? BLEND_SCIENCE[0],
    [selectedSlug],
  );
  const groups = groupIngredientsByRole(blend?.ingredients ?? []);
  const activeRole = INGREDIENT_ROLES.find((role) => role.id === pillar) ?? INGREDIENT_ROLES[0];
  const activeGroup = groups.find((group) => group.id === pillar);
  const comparison = WOOD_FIBER_COMPARISON.find((row) => row.material === material) ?? WOOD_FIBER_COMPARISON[0];
  const scores = PILLAR_SCORES[pillar] ?? PILLAR_SCORES.nutrients;
  const fiberScore = FIBER_SCORES.find((row) => row.material === material) ?? FIBER_SCORES[2];

  return (
    <div className="overflow-x-hidden bg-[#f5f5f7] pb-16 text-[#1d2a22]">
      <Helmet>
        <title>Why Every Ingredient Is in the Mix | Organic Soil Wholesale</title>
        <meta
          name="description"
          content="Explore nutrients, physical structure, and biology in Soil Seed & Water blends, then compare pre-composted wood fiber with peat, coir, and raw wood fiber."
        />
        <link rel="canonical" href="https://organicsoilwholesale.com/soil-science" />
      </Helmet>

      <section className="bg-white">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:py-10">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#8a6a42]">Sonoran Planting Guide v9.2</p>
          <h1 className="mt-2 max-w-3xl font-heading text-[1.7rem] font-bold leading-[1.15] tracking-tight text-[#183a23] sm:text-5xl">
            Why every ingredient is in the mix
          </h1>
          <p className="mt-2.5 max-w-2xl text-[15px] leading-6 text-stone-600 sm:text-base sm:leading-7">
            Tap a pillar, choose a blend, and see how nutrients, physical structure, and biology work together. Then calculate how much you need.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-5">
        <p className="text-sm font-semibold text-[#183a23]">3-pillar explorer</p>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-3">
          {INGREDIENT_ROLES.map((role) => {
            const active = pillar === role.id;
            return (
              <button
                key={role.id}
                type="button"
                onClick={() => setPillar(role.id)}
                className={`min-h-[148px] rounded-[22px] p-4 text-left shadow-[0_8px_24px_rgba(24,58,35,0.05)] ${
                  active ? "bg-[#183a23] text-white" : "bg-white text-[#183a23] ring-1 ring-[#183a23]/8"
                }`}
              >
                <PillarArt id={role.id} active={active} />
                <p className="mt-2 text-lg font-semibold">{role.label}</p>
                <p className={`mt-1.5 text-sm leading-6 ${active ? "text-white/80" : "text-stone-600"}`}>{role.summary}</p>
              </button>
            );
          })}
        </div>
        <div className="mt-3 rounded-[24px] bg-white p-4 shadow-[0_8px_24px_rgba(24,58,35,0.05)] ring-1 ring-[#183a23]/6">
          <p className="text-sm font-semibold text-[#183a23]">{activeRole.label} in Arizona desert soil</p>
          <p className="mt-1.5 text-sm leading-6 text-stone-600">{PILLAR_STORY[pillar]}</p>
          <div className="mt-3">
            <PillarMeters {...scores} />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-5">
        <div className="rounded-[24px] bg-white p-4 shadow-[0_8px_24px_rgba(24,58,35,0.05)] ring-1 ring-[#183a23]/6 sm:p-6">
          <p className="text-sm font-semibold text-[#183a23]">Choose a blend</p>
          <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
            {BLEND_SCIENCE.map((item) => (
              <button
                key={item.slug}
                type="button"
                onClick={() => setSelectedSlug(item.slug)}
                className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold ${
                  selectedSlug === item.slug ? "bg-[#183a23] text-white" : "bg-[#f6f3ea] text-[#183a23]"
                }`}
              >
                {item.name}
              </button>
            ))}
          </div>
          <p className="mt-4 text-sm leading-6 text-stone-600">{blend?.use}</p>
          <div className="mt-4 grid gap-2.5 lg:grid-cols-3">
            {groups.map((group) => (
              <section
                key={group.id}
                className={`rounded-[20px] p-4 ${group.id === pillar ? "bg-[#183a23] text-white" : "bg-[#f6f3ea]"}`}
              >
                <h3 className="font-semibold">{group.label}</h3>
                <ul className="mt-3 space-y-3">
                  {(group.id === pillar ? activeGroup?.items ?? group.items : group.items).map((item) => (
                    <li key={item.name}>
                      <p className="text-sm font-semibold">{item.name}</p>
                      <p className={`mt-1 text-sm leading-6 ${group.id === pillar ? "text-white/80" : "text-stone-600"}`}>{item.benefits}</p>
                    </li>
                  ))}
                  {group.items.length === 0 && (
                    <li className={`text-sm ${group.id === pillar ? "text-white/70" : "text-stone-500"}`}>No primary ingredients in this pillar.</li>
                  )}
                </ul>
              </section>
            ))}
          </div>
          <Link
            href={`/calculator?product=${blend?.slug || "garden-craft"}`}
            className="mt-5 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-[#183a23] px-5 text-sm font-semibold text-white sm:w-auto"
          >
            Calculate exact amount →
          </Link>
          <p className="mt-2 text-sm text-stone-500">Opens the calculator with {blend?.name || "Garden Craft"} already selected.</p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-14">
        <h2 className="font-heading text-[1.45rem] font-bold leading-tight text-[#183a23] sm:text-3xl">
          Pre-composted wood fiber vs. peat, coir, and raw wood
        </h2>
        <p className="mt-2.5 max-w-3xl text-[15px] leading-6 text-stone-600 sm:text-base sm:leading-7">
          Most commercial potting mixes use peat or coco coir as relatively inert bulking agents. Soil Seed & Water composts wood fiber before blending, so Nature&apos;s Blanket and the nursery mixes arrive with structure, nutrients, and living biology.
        </p>
        <div className="mt-4 grid gap-2">
          {WOOD_FIBER_COMPARISON.map((row) => (
            <button
              key={row.material}
              type="button"
              onClick={() => setMaterial(row.material)}
              className={`flex min-h-12 items-center justify-between gap-3 rounded-[20px] px-4 py-3 text-left text-sm font-semibold ${
                material === row.material ? "bg-[#183a23] text-white" : "bg-white text-[#183a23] ring-1 ring-[#183a23]/8"
              }`}
            >
              <span>{row.material}</span>
              {material === row.material && <Check className="h-4 w-4 shrink-0" aria-hidden />}
            </button>
          ))}
        </div>
        <article className="mt-3 rounded-[24px] bg-white p-4 shadow-[0_8px_24px_rgba(24,58,35,0.05)] ring-1 ring-[#183a23]/6 sm:p-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8a6a42]">{comparison.processing}</p>
          <h3 className="mt-2 text-xl font-semibold text-[#183a23]">{comparison.material}</h3>
          <p className="mt-2 text-sm leading-6 text-stone-600">{comparison.contribution}</p>
          <div className="mt-4 grid gap-3">
            {METRICS.map((metric) => (
              <div key={metric.key}>
                <div className="mb-1 flex items-center justify-between text-xs font-semibold text-[#183a23]">
                  <span>{metric.label}</span>
                  <span className="tabular-nums text-stone-500">{fiberScore[metric.key]}/5</span>
                </div>
                <ScoreBar value={fiberScore[metric.key]} />
              </div>
            ))}
          </div>
        </article>
        <div className="mt-3 grid gap-2.5">
          {CONVENTIONAL_VS_SSW.map((row) => (
            <article key={row.role} className="rounded-[22px] bg-white p-4 ring-1 ring-[#183a23]/8">
              <p className="text-sm font-semibold text-[#183a23]">{row.role}</p>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                <div className="rounded-2xl bg-[#f6f3ea] p-3">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-stone-500">Peat or coir base</p>
                  <p className="mt-2 text-sm leading-6 text-stone-600">{row.conventional}</p>
                </div>
                <div className="rounded-2xl bg-[#e7f3ea] p-3">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#183a23]">Soil Seed & Water</p>
                  <p className="mt-2 text-sm leading-6 text-stone-700">{row.ssw}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <Link href="/calculator?product=natures-blanket-premium" className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#183a23] px-5 text-sm font-semibold text-white">
            Calculate exact amount →
          </Link>
          <Link href="/guides/sonoran-planting-guide" className="inline-flex min-h-12 items-center justify-center rounded-full border border-[#183a23]/15 bg-white px-5 text-sm font-semibold text-[#183a23]">
            Get the planting guide
          </Link>
        </div>
      </section>
    </div>
  );
}
