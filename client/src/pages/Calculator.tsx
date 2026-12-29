import { FormEvent, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { calculateApplication, PROJECT_TYPES } from "@shared/applicationCalculator.js";

type CatalogProduct = {
  slug?: string;
  usage?: string;
};

export default function Calculator() {
  const [projectType, setProjectType] = useState("clay");
  const [areaSqFt, setAreaSqFt] = useState("200");
  const [lengthFt, setLengthFt] = useState("");
  const [widthFt, setWidthFt] = useState("");
  const [depthIn, setDepthIn] = useState("12");
  const [containerGallons, setContainerGallons] = useState("5");
  const [containerCount, setContainerCount] = useState("4");
  const [clayRate, setClayRate] = useState("typical");
  const [submitted, setSubmitted] = useState(false);

  const { data } = useQuery({
    queryKey: ["calculator-catalog-usage"],
    queryFn: async () => {
      const slugs = ["simons-gold", "desert-defender", "mikeys-worm-poop", "superbooster"];
      const entries = await Promise.all(
        slugs.map(async (slug) => {
          const response = await fetch(`/api/public/products/${slug}`);
          if (!response.ok) return [slug, ""] as const;
          const product = (await response.json()) as CatalogProduct;
          return [slug, product.usage || ""] as const;
        }),
      );
      return Object.fromEntries(entries);
    },
  });

  const result = useMemo(
    () =>
      calculateApplication({
        projectType,
        areaSqFt: Number(areaSqFt) || 0,
        lengthFt: Number(lengthFt) || 0,
        widthFt: Number(widthFt) || 0,
        depthIn: Number(depthIn) || 0,
        containerGallons: Number(containerGallons) || 0,
        containerCount: Number(containerCount) || 1,
        clayRate,
        liveUsageBySlug: data || {},
      }),
    [projectType, areaSqFt, lengthFt, widthFt, depthIn, containerGallons, containerCount, clayRate, data],
  );

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="bg-[#f7f6f1] text-[#1d2a22]">
      <Helmet>
        <title>Soil Mix & Application Rate Calculator | Organic Soil Wholesale</title>
        <meta
          name="description"
          content="Choose clay, silt, raised bed, container, turf, or trees and get the recommended Soil Seed & Water blend, confirmed application rate, and estimated bags, yards, or tons."
        />
        <link rel="canonical" href="https://organicsoilwholesale.com/calculator" />
      </Helmet>

      <section className="border-b border-[#264027]/10 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-10">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#8a6a42]">For landscapers, nurseries, and homeowners</p>
          <h1 className="mt-3 font-heading text-3xl font-bold text-[#183a23] sm:text-4xl">Soil mix and application rate calculator</h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-stone-600">
            Pick the project, enter the area or volume, and get the recommended blend, the current rate, and an estimated quantity.
            Confirmed rates stay locked. Open-rate products use the live catalog directions.
          </p>
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl gap-6 px-4 py-8 lg:grid-cols-[1.05fr_0.95fr]">
        <form onSubmit={onSubmit} className="rounded-3xl border border-[#264027]/10 bg-white p-4 sm:p-6">
          <fieldset>
            <legend className="text-sm font-semibold text-[#183a23]">Project or soil type</legend>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {PROJECT_TYPES.map((item) => (
                <label
                  key={item.id}
                  className={`flex min-h-11 cursor-pointer items-center rounded-xl border px-3 text-sm font-medium ${
                    projectType === item.id ? "border-[#183a23] bg-[#183a23] text-white" : "border-[#264027]/15 bg-[#f7f6f1]"
                  }`}
                >
                  <input
                    type="radio"
                    name="projectType"
                    value={item.id}
                    checked={projectType === item.id}
                    onChange={() => setProjectType(item.id)}
                    className="sr-only"
                  />
                  {item.label}
                </label>
              ))}
            </div>
          </fieldset>

          {projectType !== "container" && (
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-semibold">
                Area (sq ft)
                <input
                  inputMode="decimal"
                  value={areaSqFt}
                  onChange={(event) => setAreaSqFt(event.target.value)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-[#264027]/15 px-3 font-normal"
                />
              </label>
              <label className="text-sm font-semibold">
                Or length × width (ft)
                <div className="mt-1 grid grid-cols-2 gap-2">
                  <input
                    inputMode="decimal"
                    placeholder="Length"
                    value={lengthFt}
                    onChange={(event) => setLengthFt(event.target.value)}
                    className="min-h-11 rounded-xl border border-[#264027]/15 px-3 font-normal"
                  />
                  <input
                    inputMode="decimal"
                    placeholder="Width"
                    value={widthFt}
                    onChange={(event) => setWidthFt(event.target.value)}
                    className="min-h-11 rounded-xl border border-[#264027]/15 px-3 font-normal"
                  />
                </div>
              </label>
            </div>
          )}

          {(projectType === "raised-bed" || projectType === "trees" || projectType === "general-bed") && (
            <label className="mt-4 block text-sm font-semibold">
              Depth (inches)
              <input
                inputMode="decimal"
                value={depthIn}
                onChange={(event) => setDepthIn(event.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#264027]/15 px-3 font-normal"
              />
            </label>
          )}

          {projectType === "container" && (
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-semibold">
                Container size (gallons)
                <input
                  inputMode="decimal"
                  value={containerGallons}
                  onChange={(event) => setContainerGallons(event.target.value)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-[#264027]/15 px-3 font-normal"
                />
              </label>
              <label className="text-sm font-semibold">
                Number of containers
                <input
                  inputMode="numeric"
                  value={containerCount}
                  onChange={(event) => setContainerCount(event.target.value)}
                  className="mt-1 min-h-11 w-full rounded-xl border border-[#264027]/15 px-3 font-normal"
                />
              </label>
            </div>
          )}

          {projectType === "clay" && (
            <label className="mt-4 block text-sm font-semibold">
              Clay Cure rate within the confirmed range
              <select
                value={clayRate}
                onChange={(event) => setClayRate(event.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-[#264027]/15 px-3 font-normal"
              >
                <option value="light">Light: 5 tons/acre</option>
                <option value="typical">Typical: 10 tons/acre</option>
                <option value="heavy">Heavy: 15 tons/acre</option>
              </select>
            </label>
          )}

          <button type="submit" className="mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-[#183a23] px-5 text-sm font-semibold text-white">
            Calculate recommendation
          </button>
        </form>

        <aside className="rounded-3xl border border-[#264027]/10 bg-white p-4 sm:p-6">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8a6a42]">Recommendation</p>
          <h2 className="mt-2 text-2xl font-bold text-[#183a23]">{result.productName}</h2>
          <p className="mt-3 text-sm leading-6 text-stone-600">{result.rateLabel}</p>
          <dl className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#f7f6f1] p-3">
              <dt className="text-xs uppercase tracking-wide text-stone-500">Bags</dt>
              <dd className="text-xl font-bold">{result.quantity.bags}</dd>
            </div>
            <div className="rounded-xl bg-[#f7f6f1] p-3">
              <dt className="text-xs uppercase tracking-wide text-stone-500">Cubic yards</dt>
              <dd className="text-xl font-bold">{result.quantity.cubicYards}</dd>
            </div>
            <div className="rounded-xl bg-[#f7f6f1] p-3">
              <dt className="text-xs uppercase tracking-wide text-stone-500">Tons</dt>
              <dd className="text-xl font-bold">{result.quantity.tons}</dd>
            </div>
            <div className="rounded-xl bg-[#f7f6f1] p-3">
              <dt className="text-xs uppercase tracking-wide text-stone-500">Pounds</dt>
              <dd className="text-xl font-bold">{result.quantity.pounds}</dd>
            </div>
          </dl>
          <ul className="mt-4 space-y-2 text-sm leading-6 text-stone-600">
            {result.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
          {submitted && (
            <p className="mt-3 text-sm font-medium text-[#183a23]">Estimate updated for this project.</p>
          )}
          <div className="mt-6 flex flex-col gap-3">
            {result.cta === "order" ? (
              <Link href={`/products/${result.productSlug === "garden-craft" ? "plantpal" : result.productSlug}`} className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#183a23] px-5 text-sm font-semibold text-white">
                Order or view product
              </Link>
            ) : (
              <Link href="/order" className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#183a23] px-5 text-sm font-semibold text-white">
                Request a quote
              </Link>
            )}
            <Link href="/products" className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#183a23]/20 px-5 text-sm font-semibold text-[#183a23]">
              Browse the catalog
            </Link>
          </div>
        </aside>
      </section>
    </div>
  );
}
