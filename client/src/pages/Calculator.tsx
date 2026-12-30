import { useEffect, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Check, Flower2, LayoutGrid, Leaf, Sprout, Trees, type LucideIcon } from "lucide-react";
import {
  calculateProductStudio,
  listStudioProducts,
  resolveStudioProduct,
  studioSlugFromCatalog,
  STUDIO_CATEGORIES,
  STUDIO_PROJECTS,
  STUDIO_SOILS,
} from "@shared/calculatorStudio.js";
import { sanitizeStudioCopy } from "@shared/studioCopy.js";
import { PillarMeters, SoilCrossSection, StepperField } from "@/components/studio/StudioBits";

type CatalogProduct = {
  slug?: string;
  name?: string;
  usage?: string;
  imageUrl?: string;
  texturePhotoUrl?: string;
};

function publicImage(path?: string) {
  if (!path) return "";
  if (path.startsWith("http") || path.startsWith("/")) return path;
  return `/images/optimized/${path}`;
}

const PROJECT_ICONS: Record<string, LucideIcon> = {
  "raised-bed": LayoutGrid,
  "garden-plot": Sprout,
  lawn: Leaf,
  trees: Trees,
  pots: Flower2,
};

function revealStudioCard(slug: string, behavior: ScrollBehavior = "smooth") {
  const card = document.querySelector<HTMLElement>(`[data-studio-slug="${slug}"]`);
  const scroller = card?.parentElement;
  if (!card || !scroller) return;
  const cardRect = card.getBoundingClientRect();
  const scrollerRect = scroller.getBoundingClientRect();
  const pad = 16;
  const fullyVisible = cardRect.left >= scrollerRect.left + pad - 1 && cardRect.right <= scrollerRect.right - pad + 1;
  if (fullyVisible) return;
  const nextLeft = Math.max(0, scroller.scrollLeft + (cardRect.left - scrollerRect.left) - pad);
  scroller.scrollTo({ left: nextLeft, behavior });
}

function formatHero(result: ReturnType<typeof calculateProductStudio>) {
  if (result.product.calcMode === "spray") {
    return { value: "1", unit: "Bottle", support: "32 oz ready-to-use spray" };
  }
  if (result.quantity.cups > 0 && (result.primaryUnit === "cups" || result.product.calcMode === "cups")) {
    return {
      value: String(result.quantity.cups),
      unit: result.quantity.cups === 1 ? "Cup" : "Cups",
      support: [
        result.quantity.pounds > 0 ? `${result.quantity.pounds} lb` : null,
        result.quantity.bags > 0 ? `${result.quantity.bags} ${result.quantity.bags === 1 ? "bag" : "bags"}` : null,
      ]
        .filter(Boolean)
        .join(" · "),
    };
  }
  if (result.primaryUnit === "lb" || result.primaryUnit === "lbs") {
    return {
      value: String(result.quantity.pounds),
      unit: "lb",
      support: [
        result.quantity.bags > 0 ? `${result.quantity.bags} ${result.quantity.bags === 1 ? "bag" : "bags"}` : null,
        result.areaSqFt > 0 ? `${result.areaSqFt} sq ft` : null,
      ]
        .filter(Boolean)
        .join(" · "),
    };
  }
  if (result.quantity.cubicYards >= 1 && result.primaryUnit === "cu yd") {
    return {
      value: String(result.quantity.cubicYards),
      unit: "cu yd",
      support: [
        result.quantity.bags > 0 ? `${result.quantity.bags} ${result.quantity.bags === 1 ? "bag" : "bags"}` : null,
        result.quantity.pounds > 0 ? `${result.quantity.pounds} lb` : null,
      ]
        .filter(Boolean)
        .join(" · "),
    };
  }
  const bags = result.quantity.bags;
  return {
    value: String(bags),
    unit: bags === 1 ? "Bag" : "Bags",
    support: [
      result.quantity.pounds > 0 ? `${result.quantity.pounds} lb` : null,
      result.quantity.cubicYards > 0 ? `${result.quantity.cubicYards} cu yd` : null,
    ]
      .filter(Boolean)
      .join(" · "),
  };
}

function liveMetrics(result: ReturnType<typeof calculateProductStudio>, heroUnit: string) {
  const tiles: Array<{ label: string; value: string }> = [];
  if (result.product.calcMode === "spray") {
    tiles.push({ label: "Bottle", value: "32 oz" });
    return tiles;
  }
  if (result.quantity.cups > 0 && heroUnit !== "Cup" && heroUnit !== "Cups") {
    tiles.push({ label: "Cups", value: String(result.quantity.cups) });
  }
  if (result.quantity.pounds > 0 && heroUnit !== "lb") {
    tiles.push({ label: "Weight", value: `${result.quantity.pounds} lb` });
  }
  if (result.quantity.bags > 0 && heroUnit !== "Bag" && heroUnit !== "Bags") {
    tiles.push({ label: "Bags", value: String(result.quantity.bags) });
  }
  if (result.quantity.cubicYards > 0 && heroUnit !== "cu yd") {
    tiles.push({ label: "Cubic yards", value: String(result.quantity.cubicYards) });
  }
  if (result.areaSqFt > 0) tiles.push({ label: "Area", value: `${result.areaSqFt} sq ft` });
  return tiles;
}

export default function Calculator() {
  const [location] = useLocation();
  const search = typeof window === "undefined" ? "" : window.location.search;
  const initialSlug = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return resolveStudioProduct(params.get("product") || "garden-craft").slug;
  }, []);

  const [category, setCategory] = useState("all");
  const [productSlug, setProductSlug] = useState(initialSlug);
  const selected = resolveStudioProduct(productSlug);
  const [projectType, setProjectType] = useState(selected.defaultProject);
  const [soilType, setSoilType] = useState(selected.defaultSoil);
  const [lengthFt, setLengthFt] = useState(selected.defaultLengthFt);
  const [widthFt, setWidthFt] = useState(selected.defaultWidthFt);
  const [depthIn, setDepthIn] = useState(selected.defaultDepthIn);
  const [potCount, setPotCount] = useState(selected.defaultPotCount);
  const [potGallons, setPotGallons] = useState(selected.defaultPotGallons);
  const [treeCount, setTreeCount] = useState(selected.defaultTreeCount);
  const [clayRate, setClayRate] = useState("typical");
  const [showStickyCta, setShowStickyCta] = useState(false);

  const { data } = useQuery({
    queryKey: ["calculator-studio-catalog"],
    queryFn: async () => {
      const response = await fetch("/api/public/products");
      if (!response.ok) return {} as Record<string, CatalogProduct>;
      const payload = await response.json();
      const products = Array.isArray(payload?.products) ? payload.products : [];
      const next: Record<string, CatalogProduct> = {};
      for (const item of products as CatalogProduct[]) {
        const studioSlug = studioSlugFromCatalog(item);
        const mapped = {
          ...item,
          usage: item.usage ? sanitizeStudioCopy(item.usage) : item.usage,
          imageUrl: publicImage(item.imageUrl),
          texturePhotoUrl: publicImage(item.texturePhotoUrl),
        };
        if (item.slug) next[item.slug] = mapped;
        if (studioSlug) next[studioSlug] = mapped;
      }
      return next;
    },
  });

  const liveUsageBySlug = useMemo(() => {
    const next: Record<string, string> = {};
    for (const [slug, product] of Object.entries(data || {})) {
      if (product.usage) next[slug] = sanitizeStudioCopy(product.usage);
    }
    return next;
  }, [data]);

  const result = useMemo(
    () =>
      calculateProductStudio({
        productSlug,
        projectType,
        soilType,
        lengthFt,
        widthFt,
        depthIn,
        potCount,
        potGallons,
        treeCount,
        clayRate,
        liveUsageBySlug,
      }),
    [productSlug, projectType, soilType, lengthFt, widthFt, depthIn, potCount, potGallons, treeCount, clayRate, liveUsageBySlug],
  );

  const products = listStudioProducts(category);
  const live = data?.[selected.slug];
  const texture = live?.texturePhotoUrl || selected.image;
  const hero = formatHero(result);
  const tiles = liveMetrics(result, hero.unit);

  const applyProduct = (slug: string, scroll = true) => {
    const next = resolveStudioProduct(slug);
    setProductSlug(next.slug);
    setProjectType(next.defaultProject);
    setSoilType(next.defaultSoil);
    setLengthFt(next.defaultLengthFt);
    setWidthFt(next.defaultWidthFt);
    setDepthIn(next.defaultDepthIn);
    setPotCount(next.defaultPotCount);
    setPotGallons(next.defaultPotGallons);
    setTreeCount(next.defaultTreeCount);
    const url = new URL(window.location.href);
    url.searchParams.set("product", next.slug);
    window.history.replaceState({}, "", `${url.pathname}${url.search}`);
    window.requestAnimationFrame(() => {
      revealStudioCard(next.slug);
      if (scroll) {
        document.getElementById("product-studio")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  };

  const chooseProduct = (slug: string) => applyProduct(slug, true);

  useEffect(() => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => revealStudioCard(productSlug, "auto"));
    });
  }, []);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("product");
    if (!requested) return;
    const next = resolveStudioProduct(requested);
    if (next.slug !== productSlug) applyProduct(next.slug, true);
    else {
      window.requestAnimationFrame(() => {
        revealStudioCard(next.slug);
        document.getElementById("product-studio")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
  }, [location, search]);

  const showPlotControls = projectType !== "pots" && projectType !== "trees" && selected.calcMode !== "spray";
  const showDepth = selected.calcMode !== "cups" && selected.calcMode !== "clay-acre" && selected.calcMode !== "turf" && selected.calcMode !== "spray";

  useEffect(() => {
    const resultCard = document.getElementById("live-result");
    if (!resultCard) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickyCta(entry.isIntersecting || entry.boundingClientRect.top < 160);
      },
      { threshold: 0.12, rootMargin: "0px 0px -18% 0px" },
    );
    observer.observe(resultCard);
    return () => observer.disconnect();
  }, [productSlug]);

  return (
    <div className="overflow-x-hidden bg-[#f5f5f7] pb-28 text-[#1d2a22] [scroll-padding-bottom:7rem] lg:pb-16 lg:[scroll-padding-bottom:0]">
      <Helmet>
        <title>Soil Mix & Application Rate Calculator | Organic Soil Wholesale</title>
        <meta
          name="description"
          content="Pick a Soil Seed & Water product, set the bed or container size, and get a live quantity with verified field rates."
        />
        <link rel="canonical" href="https://organicsoilwholesale.com/calculator" />
      </Helmet>

      <section className="bg-white">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:py-9">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#8a6a42]">Product studio</p>
          <h1 className="mt-2 max-w-3xl font-heading text-[1.7rem] font-bold leading-[1.15] tracking-tight text-[#183a23] sm:text-4xl">
            Pick a Soil Seed & Water Product
          </h1>
          <p className="mt-2.5 max-w-2xl text-[15px] leading-6 text-stone-600 sm:text-base sm:leading-7">
            Tap a product, set the space, and watch bags, yards, or cups update live.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-4">
        <div className="flex flex-wrap gap-2">
          {STUDIO_CATEGORIES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setCategory(item.id)}
              className={`min-h-11 rounded-full px-4 text-sm font-semibold ${
                category === item.id ? "bg-[#183a23] text-white" : "bg-white text-[#183a23] ring-1 ring-[#183a23]/10"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="-mx-4 mt-3 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-3 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {products.map((item) => {
            const active = item.slug === selected.slug;
            const thumb = data?.[item.slug]?.texturePhotoUrl || item.image;
            return (
              <button
                key={item.slug}
                type="button"
                data-studio-slug={item.slug}
                onClick={() => chooseProduct(item.slug)}
                className={`relative w-[calc((100%-1rem)/2)] shrink-0 snap-start overflow-hidden rounded-[20px] bg-white text-left shadow-[0_8px_20px_rgba(24,58,35,0.05)] transition sm:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-5rem)/6)] ${
                  active ? "ring-2 ring-[#2f7d4a]" : "ring-1 ring-[#183a23]/8"
                }`}
              >
                {active && (
                  <span className="absolute right-2 top-2 z-10 inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#2f7d4a] text-white shadow-sm">
                    <Check className="h-3.5 w-3.5" aria-hidden />
                  </span>
                )}
                <div className="relative h-[84px] bg-[#efe8d6]">
                  <img src={thumb} alt="" className="h-full w-full object-cover" />
                </div>
                <div className="p-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#8a6a42]">{item.categoryLabel}</p>
                  <p className="mt-1 min-h-8 text-[13px] font-semibold leading-4 text-[#183a23]">{item.name}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section id="product-studio" className="mx-auto grid max-w-6xl scroll-mt-28 gap-3 px-4 lg:grid-cols-[1.05fr_0.95fr] lg:gap-4">
        <div className="space-y-3">
          <article className="overflow-hidden rounded-[24px] bg-white shadow-[0_10px_30px_rgba(24,58,35,0.05)] ring-1 ring-[#183a23]/6">
            <div className="grid grid-cols-[88px_1fr] gap-3 p-3.5 sm:grid-cols-[132px_1fr] sm:p-4">
              <img src={texture} alt={`${selected.name} texture`} className="h-[88px] w-full rounded-[16px] object-cover sm:h-32" />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8a6a42]">{selected.categoryLabel}</p>
                <h2 className="mt-1 font-heading text-[1.35rem] font-bold leading-tight text-[#183a23] sm:text-2xl">{selected.name}</h2>
                <p className="mt-1.5 text-sm leading-6 text-stone-600">{selected.whatItDoes}</p>
              </div>
            </div>
            <div className="border-t border-[#183a23]/8 px-3.5 py-3.5 sm:px-4">
              <p className="mb-2.5 text-sm font-semibold text-[#183a23]">What it does</p>
              <PillarMeters {...selected.pillars} />
            </div>
          </article>

          <article className="rounded-[24px] bg-white p-3.5 shadow-[0_10px_30px_rgba(24,58,35,0.05)] ring-1 ring-[#183a23]/6 sm:p-4">
            <p className="text-sm font-semibold text-[#183a23]">Project preset</p>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              {STUDIO_PROJECTS.map((item) => {
                const Icon = PROJECT_ICONS[item.id] || Sprout;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setProjectType(item.id)}
                    className={`flex min-h-12 items-center gap-2 rounded-2xl px-3 text-left text-sm font-semibold ${
                      projectType === item.id ? "bg-[#183a23] text-white" : "bg-[#f6f3ea] text-[#183a23]"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden />
                    <span className="leading-4">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <p className="mt-4 text-sm font-semibold text-[#183a23]">Soil type</p>
            <div className="mt-2.5 grid grid-cols-4 gap-1.5">
              {STUDIO_SOILS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSoilType(item.id)}
                  className={`min-h-11 rounded-full text-sm font-semibold ${
                    soilType === item.id ? "bg-[#183a23] text-white" : "bg-[#f6f3ea] text-[#183a23]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="mt-3 grid gap-2.5">
              {showPlotControls && (
                <>
                  <StepperField label="Length" value={lengthFt} min={1} max={80} unit="ft" onChange={setLengthFt} />
                  <StepperField label="Width" value={widthFt} min={1} max={80} unit="ft" onChange={setWidthFt} />
                </>
              )}
              {projectType === "pots" && selected.calcMode !== "spray" && (
                <>
                  <StepperField label="Pots" value={potCount} min={1} max={40} unit="pots" onChange={setPotCount} />
                  <StepperField label="Pot size" value={potGallons} min={1} max={25} unit="gal" onChange={setPotGallons} />
                </>
              )}
              {projectType === "trees" && selected.calcMode !== "spray" && (
                <StepperField label="Trees or shrubs" value={treeCount} min={1} max={40} unit="plants" onChange={setTreeCount} />
              )}
              {showDepth && projectType !== "pots" && (
                <StepperField label="Depth" value={depthIn} min={0.25} max={24} step={0.25} unit="in" onChange={setDepthIn} />
              )}
              {selected.calcMode === "clay-acre" && (
                <div className="grid grid-cols-3 gap-2">
                  {[
                    ["light", "Light 5 t/ac"],
                    ["typical", "Typical 10 t/ac"],
                    ["heavy", "Heavy 15 t/ac"],
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setClayRate(id)}
                      className={`min-h-11 rounded-2xl px-1 text-[11px] font-semibold leading-4 ${
                        clayRate === id ? "bg-[#183a23] text-white" : "bg-[#f6f3ea] text-[#183a23]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </article>
        </div>

        <div className="space-y-3">
          <article id="live-result" className="scroll-mt-24 scroll-mb-32 rounded-[24px] bg-white p-3.5 shadow-[0_10px_30px_rgba(24,58,35,0.05)] ring-1 ring-[#183a23]/6 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8a6a42]">Live result</p>
              <span className={`rounded-full px-3 py-1 text-[11px] font-bold leading-4 ${result.rateSource === "confirmed" ? "bg-[#e7f3ea] text-[#183a23]" : "bg-[#f4ead4] text-[#8a6a42]"}`}>
                {result.rateBadge}
              </span>
            </div>
            <p className="mt-2 font-heading text-[2.15rem] font-bold leading-none tracking-tight text-[#183a23] tabular-nums sm:text-[2.35rem]">
              {hero.value} <span className="text-[1.35rem] sm:text-[1.45rem]">{hero.unit}</span>
            </p>
            {hero.support && <p className="mt-1.5 text-sm font-semibold tabular-nums text-stone-600">{hero.support}</p>}
            <p className="mt-2 text-sm leading-5 text-stone-600 sm:leading-6">{result.rateLabel}</p>
            {tiles.length > 0 && (
              <dl className="mt-2.5 grid grid-cols-2 gap-2">
                {tiles.map((tile) => (
                  <div key={tile.label} className="rounded-2xl bg-[#f6f3ea] px-3 py-2.5">
                    <dt className="text-[11px] uppercase tracking-wide text-stone-500">{tile.label}</dt>
                    <dd className="text-lg font-bold tabular-nums text-[#183a23]">{tile.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            <div className="mt-2.5">
              <SoilCrossSection
                nativeInches={result.diagram.nativeInches}
                amendmentInches={result.diagram.amendmentInches}
                mulchInches={result.diagram.mulchInches}
                mixLabel={result.diagram.mixLabel}
                soilType={soilType}
                productName={selected.name}
                amendmentLabel={
                  selected.calcMode === "clay-acre"
                    ? "worked into clay"
                    : selected.calcMode === "cups"
                      ? "worked into top 1/2 in"
                      : undefined
                }
              />
            </div>
            {result.notes.length > 0 && (
              <ul className="mt-3 space-y-1.5 text-sm leading-6 text-stone-600">
                {result.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            )}
          </article>

          <article className="rounded-[24px] bg-white p-4 shadow-[0_10px_30px_rgba(24,58,35,0.05)] ring-1 ring-[#183a23]/6">
            <p className="text-sm font-semibold text-[#183a23]">Step-by-step application</p>
            <ol className="mt-3 grid gap-2">
              {result.steps.map((step, index) => (
                <li key={step.title} className="flex gap-3 rounded-2xl bg-[#f6f3ea] p-3">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#183a23] text-sm font-bold text-white">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#183a23]">{step.title}</p>
                    <p className="mt-1 text-sm leading-6 text-stone-600">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </article>

          <div className="hidden gap-3 lg:flex">
            <Link href={result.href} className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full border border-[#183a23]/15 bg-white px-5 text-sm font-semibold text-[#183a23]">
              View product
            </Link>
            {result.cta === "order" ? (
              <Link href={result.href} className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-[#183a23] px-5 text-sm font-semibold text-white">
                Order
              </Link>
            ) : (
              <Link href="/order" className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-[#183a23] px-5 text-sm font-semibold text-white">
                Request quote
              </Link>
            )}
          </div>
        </div>
      </section>

      <div className={`fixed inset-x-0 bottom-0 z-40 border-t border-[#183a23]/10 bg-white/80 p-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] shadow-[0_-8px_24px_rgba(24,58,35,0.08)] backdrop-blur-xl transition lg:hidden ${showStickyCta ? "translate-y-0" : "pointer-events-none translate-y-full"}`}>
        <div className="mx-auto flex max-w-6xl gap-2">
          <Link href={result.href} className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full border border-[#183a23]/15 bg-white px-4 text-sm font-semibold text-[#183a23]">
            View product
          </Link>
          {result.cta === "order" ? (
            <Link href={result.href} className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-[#183a23] px-4 text-sm font-semibold text-white">
              Order
            </Link>
          ) : (
            <Link href="/order" className="inline-flex min-h-12 flex-1 items-center justify-center rounded-full bg-[#183a23] px-4 text-sm font-semibold text-white">
              Request quote
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
