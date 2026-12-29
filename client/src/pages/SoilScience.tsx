import { useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import { Layers, Leaf, Sprout, Trees } from "lucide-react";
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

const PILLAR_ICONS = {
  nutrients: Leaf,
  structure: Layers,
  biology: Sprout,
} as const;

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
        <div className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#8a6a42]">Sonoran Planting Guide v9.2</p>
          <h1 className="mt-3 max-w-3xl font-heading text-[2rem] font-bold leading-tight text-[#183a23] sm:text-5xl">
            Why every ingredient is in the mix
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-stone-600">
            Tap a pillar, choose a blend, and see how nutrients, physical structure, and biology work together. Then calculate how much you need.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-6">
        <p className="text-sm font-semibold text-[#183a23]">3-pillar explorer</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {INGREDIENT_ROLES.map((role) => {
            const Icon = PILLAR_ICONS[role.id as keyof typeof PILLAR_ICONS] ?? Leaf;
            return (
              <button
                key={role.id}
                type="button"
                onClick={() => setPillar(role.id)}
                className={`min-h-[132px] rounded-[24px] p-4 text-left shadow-[0_8px_24px_rgba(24,58,35,0.06)] ${
                  pillar === role.id ? "bg-[#183a23] text-white" : "bg-white text-[#183a23]"
                }`}
              >
                <span className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl ${pillar === role.id ? "bg-white/10" : "bg-[#f6f3ea]"}`}>
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <p className="mt-3 text-lg font-semibold">{role.label}</p>
                <p className={`mt-2 text-sm leading-6 ${pillar === role.id ? "text-white/80" : "text-stone-600"}`}>{role.summary}</p>
              </button>
            );
          })}
        </div>
        <div className="mt-4 rounded-[28px] bg-white p-4 shadow-[0_8px_24px_rgba(24,58,35,0.06)]">
          <p className="text-sm font-semibold text-[#183a23]">{activeRole.label} in this blend</p>
          <div className="mt-3">
            <PillarMeters {...scores} />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-6">
        <div className="rounded-[28px] bg-white p-4 shadow-[0_8px_24px_rgba(24,58,35,0.06)] sm:p-6">
          <p className="text-sm font-semibold text-[#183a23]">Choose a blend</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {BLEND_SCIENCE.map((item) => (
              <button
                key={item.slug}
                type="button"
                onClick={() => setSelectedSlug(item.slug)}
                className={`min-h-11 rounded-full px-4 text-sm font-semibold ${
                  selectedSlug === item.slug ? "bg-[#183a23] text-white" : "bg-[#f6f3ea] text-[#183a23]"
                }`}
              >
                {item.name}
              </button>
            ))}
          </div>
          <p className="mt-4 text-sm leading-6 text-stone-600">{blend?.use}</p>
          <div className="mt-5 grid gap-3 lg:grid-cols-3">
            {groups.map((group) => (
              <section
                key={group.id}
                className={`rounded-[22px] p-4 ${group.id === pillar ? "bg-[#183a23] text-white" : "bg-[#f6f3ea]"}`}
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
            Calculate how much you need →
          </Link>
          <p className="mt-2 text-sm text-stone-500">Opens the calculator with {blend?.name || "Garden Craft"} already selected.</p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-14">
        <h2 className="font-heading text-2xl font-bold text-[#183a23] sm:text-3xl">
          Pre-composted wood fiber vs. peat, coir, and raw wood
        </h2>
        <p className="mt-3 max-w-3xl text-base leading-7 text-stone-600">
          Most commercial potting mixes use peat or coco coir as relatively inert bulking agents. Soil Seed & Water composts wood fiber before blending, so Nature&apos;s Blanket and the nursery mixes arrive with structure, nutrients, and living biology.
        </p>
        <div className="mt-5 grid gap-2">
          {WOOD_FIBER_COMPARISON.map((row) => (
            <button
              key={row.material}
              type="button"
              onClick={() => setMaterial(row.material)}
              className={`flex min-h-12 items-center gap-3 rounded-[22px] px-4 py-3 text-left text-sm font-semibold ${
                material === row.material ? "bg-[#183a23] text-white" : "bg-white text-[#183a23] ring-1 ring-[#183a23]/8"
              }`}
            >
              <Trees className="h-4 w-4 shrink-0" aria-hidden />
              {row.material}
            </button>
          ))}
        </div>
        <article className="mt-4 rounded-[28px] bg-white p-5 shadow-[0_8px_24px_rgba(24,58,35,0.06)]">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8a6a42]">{comparison.processing}</p>
          <h3 className="mt-2 text-xl font-semibold text-[#183a23]">{comparison.material}</h3>
          <p className="mt-3 text-sm leading-6 text-stone-600">{comparison.contribution}</p>
        </article>
        <div className="mt-4 grid gap-3">
          {CONVENTIONAL_VS_SSW.map((row) => (
            <article key={row.role} className="rounded-[24px] bg-white p-4 ring-1 ring-[#183a23]/8">
              <p className="text-sm font-semibold text-[#183a23]">{row.role}</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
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
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link href="/calculator?product=natures-blanket-premium" className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#183a23] px-5 text-sm font-semibold text-white">
            Calculate how much you need →
          </Link>
          <Link href="/guides/sonoran-planting-guide" className="inline-flex min-h-12 items-center justify-center rounded-full border border-[#183a23]/15 bg-white px-5 text-sm font-semibold text-[#183a23]">
            Get the planting guide
          </Link>
        </div>
      </section>
    </div>
  );
}
