import { useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import {
  BLEND_SCIENCE,
  CONVENTIONAL_VS_SSW,
  INGREDIENT_ROLES,
  WOOD_FIBER_COMPARISON,
  groupIngredientsByRole,
} from "@shared/soilScienceCatalog.js";

export default function SoilScience() {
  const [selectedSlug, setSelectedSlug] = useState(BLEND_SCIENCE[0]?.slug ?? "");
  const blend = useMemo(
    () => BLEND_SCIENCE.find((item) => item.slug === selectedSlug) ?? BLEND_SCIENCE[0],
    [selectedSlug],
  );
  const groups = groupIngredientsByRole(blend?.ingredients ?? []);

  return (
    <div className="bg-[#f7f6f1] text-[#1d2a22]">
      <Helmet>
        <title>Why Every Ingredient Is in the Mix | Organic Soil Wholesale</title>
        <meta
          name="description"
          content="See why Soil Seed & Water blends each ingredient for nutrients, physical structure, and biology, and how pre-composted wood fiber compares with peat, coir, and raw wood fiber."
        />
        <link rel="canonical" href="https://organicsoilwholesale.com/soil-science" />
      </Helmet>

      <section className="border-b border-[#264027]/10 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:py-14">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#8a6a42]">
            Sonoran Planting Guide v9.2
          </p>
          <h1 className="mt-3 max-w-3xl font-heading text-3xl font-bold leading-tight text-[#183a23] sm:text-5xl">
            Why every ingredient is in the mix
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-stone-600">
            Soil Seed & Water blends are built from three working groups: nutrients, physical structure, and biology.
            Choose a blend to see the primary role of each ingredient, then compare pre-composted wood fiber with peat, coir, and raw wood fiber.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/calculator" className="inline-flex min-h-11 items-center rounded-full bg-[#183a23] px-5 text-sm font-semibold text-white">
              Open the calculator
            </Link>
            <Link href="/guides/sonoran-planting-guide" className="inline-flex min-h-11 items-center rounded-full border border-[#183a23]/20 bg-white px-5 text-sm font-semibold text-[#183a23]">
              Get the planting guide
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className="grid gap-3 sm:grid-cols-3">
          {INGREDIENT_ROLES.map((role) => (
            <div key={role.id} className="rounded-2xl border border-[#264027]/10 bg-white p-4">
              <h2 className="text-lg font-semibold text-[#183a23]">{role.label}</h2>
              <p className="mt-2 text-sm leading-6 text-stone-600">{role.summary}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-10">
        <div className="rounded-3xl border border-[#264027]/10 bg-white p-4 sm:p-6">
          <label htmlFor="blend-select" className="text-sm font-semibold text-[#183a23]">
            Choose a blend
          </label>
          <select
            id="blend-select"
            value={blend?.slug}
            onChange={(event) => setSelectedSlug(event.target.value)}
            className="mt-2 min-h-11 w-full rounded-xl border border-[#264027]/15 bg-[#f7f6f1] px-3 text-base"
          >
            {BLEND_SCIENCE.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
          <p className="mt-3 text-sm leading-6 text-stone-600">{blend?.use}</p>
          <div className="mt-5 grid gap-3 lg:grid-cols-3">
            {groups.map((group) => (
              <section key={group.id} className="rounded-2xl bg-[#f7f6f1] p-4">
                <h3 className="font-semibold text-[#183a23]">{group.label}</h3>
                <ul className="mt-3 space-y-3">
                  {group.items.map((item) => (
                    <li key={item.name}>
                      <p className="text-sm font-semibold">{item.name}</p>
                      <p className="mt-1 text-sm leading-6 text-stone-600">{item.benefits}</p>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-14">
        <h2 className="font-heading text-2xl font-bold text-[#183a23] sm:text-3xl">
          Pre-composted wood fiber vs. peat, coir, and raw wood fiber
        </h2>
        <p className="mt-3 max-w-3xl text-base leading-7 text-stone-600">
          Most commercial potting mixes use peat or coco coir as relatively inert bulking agents. Soil Seed & Water composts wood fiber before blending, so Nature&apos;s Blanket and the nursery mixes arrive with structure, nutrients, and living biology.
        </p>
        <div className="mt-6 grid gap-3">
          {WOOD_FIBER_COMPARISON.map((row) => (
            <article key={row.material} className="rounded-2xl border border-[#264027]/10 bg-white p-4 sm:p-5">
              <h3 className="text-lg font-semibold text-[#183a23]">{row.material}</h3>
              <p className="mt-2 text-sm font-medium text-[#8a6a42]">{row.processing}</p>
              <p className="mt-2 text-sm leading-6 text-stone-600">{row.contribution}</p>
            </article>
          ))}
        </div>
        <div className="mt-6 overflow-x-auto rounded-2xl border border-[#264027]/10 bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-[#183a23] text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Conventional peat or coir base</th>
                <th className="px-4 py-3 font-semibold">Soil Seed & Water blends</th>
              </tr>
            </thead>
            <tbody>
              {CONVENTIONAL_VS_SSW.map((row) => (
                <tr key={row.role} className="border-t border-[#264027]/10 align-top">
                  <td className="px-4 py-3 font-semibold text-[#183a23]">{row.role}</td>
                  <td className="px-4 py-3 leading-6 text-stone-600">{row.conventional}</td>
                  <td className="px-4 py-3 leading-6 text-stone-600">{row.ssw}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
