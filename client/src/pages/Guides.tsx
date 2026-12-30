import { FormEvent, useMemo, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useRoute } from "wouter";
import {
  GuideHighlightCards,
  GuideLookInside,
  GuideMiniPageCards,
  SONORAN_PREVIEW_CARDS,
  VERMI_PREVIEW_CARDS,
} from "@/components/guides/GuideLookInside";

const GUIDES = {
  hub: {
    key: "guides",
    path: "/guides",
    title: "Soil Seed & Water field guides",
    eyebrow: "QR guides",
    description: "Look inside each guide, then unlock the digital edition on this phone.",
  },
  sonoran: {
    key: "sonoran-planting-guide",
    path: "/guides/sonoran-planting-guide",
    title: "Sonoran Planting Guide",
    eyebrow: "Sonoran Desert edition, v9.2",
    description: "A practical planting guide for desert soils, with the science behind each Soil Seed & Water ingredient.",
  },
  vermicompost: {
    key: "vermicompost-guide",
    path: "/guides/vermicompost-guide",
    title: "Vermicompost Guide",
    eyebrow: "Michael McMahon, v2.32",
    description: "How high-quality vermicompost and compost extracts build living soil, from a backyard bed to a commercial windrow.",
  },
} as const;

function GuideCapture({ guideKey, unlocked, onUnlock }: { guideKey: string; unlocked: boolean; onUnlock: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/guides/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, consent, website, guideKey }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "We could not save your request.");
      setMessage(data.message || "Your guide is ready.");
      onUnlock();
    } catch (submitError: any) {
      setError(submitError?.message || "Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (unlocked) {
    return (
      <div className="rounded-[22px] border border-[#183a23]/10 bg-white p-4 shadow-[0_8px_24px_rgba(24,58,35,0.05)] sm:p-5">
        <p className="text-sm font-semibold text-[#183a23]">{message || "Digital guide unlocked."}</p>
        <p className="mt-2 text-sm leading-6 text-stone-600">Keep this page open. The full highlights below are ready now.</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="rounded-[22px] border border-[#183a23]/10 bg-white p-4 shadow-[0_8px_24px_rgba(24,58,35,0.05)] sm:p-5">
      <h2 className="font-heading text-xl font-bold text-[#183a23]">Unlock the full guide</h2>
      <p className="mt-1.5 text-sm leading-6 text-stone-600">Enter your email to open the digital guide on this page.</p>
      <label className="mt-4 block text-sm font-semibold text-[#183a23]">
        Name
        <input value={name} onChange={(event) => setName(event.target.value)} className="mt-1 min-h-12 w-full rounded-2xl border border-[#183a23]/12 bg-[#fffdf8] px-3 font-normal" />
      </label>
      <label className="mt-3 block text-sm font-semibold text-[#183a23]">
        Email
        <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 min-h-12 w-full rounded-2xl border border-[#183a23]/12 bg-[#fffdf8] px-3 font-normal" />
      </label>
      <label className="sr-only">
        Website
        <input tabIndex={-1} autoComplete="off" value={website} onChange={(event) => setWebsite(event.target.value)} />
      </label>
      <label className="mt-3 flex min-h-12 items-start gap-3 text-sm leading-6 text-[#1d2a22]">
        <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-1 h-5 w-5" />
        Send me the guide and occasional growing notes from Soil Seed & Water.
      </label>
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
      <button type="submit" disabled={submitting} className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-full bg-[#183a23] px-5 text-sm font-semibold text-white disabled:opacity-60">
        {submitting ? "Saving…" : "Unlock the guide"}
      </button>
    </form>
  );
}

function SonoranHighlights({ unlocked }: { unlocked: boolean }) {
  return (
    <div className="space-y-2.5">
      <article className="rounded-[22px] bg-white p-4 ring-1 ring-[#183a23]/8">
        <h3 className="font-semibold text-[#183a23]">Three jobs in every blend</h3>
        <p className="mt-1.5 text-sm leading-6 text-stone-600">
          Nutrients feed the plant. Physical structure holds air and water. Biology brings living organisms into the root zone.
          Twenty-six of the 27 multi-ingredient blends combine all three.
        </p>
      </article>
      <article className="rounded-[22px] bg-white p-4 ring-1 ring-[#183a23]/8">
        <h3 className="font-semibold text-[#183a23]">Wood fiber is composted first</h3>
        <p className="mt-1.5 text-sm leading-6 text-stone-600">
          Pre-composted wood fiber still creates air space, and it arrives with more nutrients and microbes than raw wood, with less nitrogen drawdown.
        </p>
      </article>
      {unlocked && (
        <>
          <article className="rounded-[22px] bg-white p-4 ring-1 ring-[#183a23]/8">
            <h3 className="font-semibold text-[#183a23]">Desert planting pattern</h3>
            <p className="mt-1.5 text-sm leading-6 text-stone-600">
              Match the blend to the crop: Seriokai for avocado and citrus, Pomona for peach and apple, Artemis for figs and pomegranates, Bacchus for grapes, Oasis for date palms. Nature&apos;s Blanket is the surface mulch, kept off the trunk.
            </p>
          </article>
          <article className="rounded-[22px] bg-white p-4 ring-1 ring-[#183a23]/8">
            <h3 className="font-semibold text-[#183a23]">Confirmed field rates</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-6 text-stone-600">
              <li>Clay Cure: 5–15 tons per acre on clay soils.</li>
              <li>Silky Silt Saver: 1 cup per square foot on silty soils.</li>
              <li>Artemis Root Boost: backfill 1:3 with native soil.</li>
              <li>Amazonian Dark Earth: 20% biochar and 80% dairy compost.</li>
            </ul>
          </article>
        </>
      )}
    </div>
  );
}

function VermicompostHighlights({ unlocked }: { unlocked: boolean }) {
  return (
    <div className="space-y-2.5">
      <article className="rounded-[22px] bg-white p-4 ring-1 ring-[#183a23]/8">
        <h3 className="font-semibold text-[#183a23]">Worms finish what compost starts</h3>
        <p className="mt-1.5 text-sm leading-6 text-stone-600">
          Conventional composting heats the pile. Vermicomposting is the cooler second stage: worms and microbes turn that feedstock into high-quality vermicompost with higher microbial counts and better aggregate structure.
        </p>
      </article>
      <article className="rounded-[22px] bg-white p-4 ring-1 ring-[#183a23]/8">
        <h3 className="font-semibold text-[#183a23]">Mikey&apos;s Worm Poop in the garden</h3>
        <p className="mt-1.5 text-sm leading-6 text-stone-600">
          High-quality vermicompost feeds the root zone, holds moisture, and inoculates soil.
        </p>
      </article>
      {unlocked && (
        <>
          <article className="rounded-[22px] bg-white p-4 ring-1 ring-[#183a23]/8">
            <h3 className="font-semibold text-[#183a23]">Extract vs. tea</h3>
            <p className="mt-1.5 text-sm leading-6 text-stone-600">
              An extract is a soak and squeeze, used right away as a soil drench. Tea is an aerobic brew, typically 24 hours at home, and is best used as a foliar spray. Keep equipment clean and oxygenated.
            </p>
          </article>
          <article className="rounded-[22px] bg-white p-4 ring-1 ring-[#183a23]/8">
            <h3 className="font-semibold text-[#183a23]">Use a little of both</h3>
            <p className="mt-1.5 text-sm leading-6 text-stone-600">
              Build the bed with compost, protect it with mulch, top-dress a modest amount of high-quality vermicompost, then stretch biology further with extracts or teas.
            </p>
          </article>
        </>
      )}
    </div>
  );
}

export default function Guides() {
  const [isSonoran] = useRoute("/guides/sonoran-planting-guide");
  const [isVermicompost] = useRoute("/guides/vermicompost-guide");
  const guide = isSonoran ? GUIDES.sonoran : isVermicompost ? GUIDES.vermicompost : GUIDES.hub;
  const accessFromQuery = useMemo(() => new URLSearchParams(window.location.search).get("access") === "1", []);
  const [unlocked, setUnlocked] = useState(accessFromQuery);
  const lookInside = isSonoran ? "sonoran" : isVermicompost ? "vermicompost" : "hub";

  return (
    <div className="min-h-[80vh] overflow-x-hidden bg-[#f4f0e3] pb-16 text-[#1d2a22]">
      <Helmet>
        <title>{guide.title} | Organic Soil Wholesale</title>
        <meta name="description" content={guide.description} />
        <link rel="canonical" href={`https://organicsoilwholesale.com${guide.path}`} />
      </Helmet>
      <section className="mx-auto max-w-3xl px-4 py-6 sm:max-w-5xl sm:py-10">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#8a6a42]">{guide.eyebrow}</p>
        <h1 className="mt-2 font-heading text-[1.7rem] font-bold leading-[1.15] tracking-tight text-[#183a23] sm:text-4xl">{guide.title}</h1>
        <p className="mt-2.5 max-w-2xl text-[15px] leading-6 text-stone-700 sm:text-base sm:leading-7">{guide.description}</p>

        {guide.key === "guides" ? (
          <div className="mt-5 space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <Link href="/guides/sonoran-planting-guide" className="overflow-hidden rounded-[24px] bg-[#183a23] p-4 text-white shadow-[0_16px_36px_rgba(24,58,35,0.16)] sm:p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#d7c39a]">v9.2 · Look inside</p>
                <p className="mt-2 font-heading text-[1.45rem] font-bold leading-tight">Sonoran Planting Guide</p>
                <p className="mt-1.5 text-sm leading-6 text-white/80">Desert soils, crop blends, confirmed field rates, and the science behind each ingredient.</p>
                <div className="mt-4">
                  <GuideMiniPageCards cards={SONORAN_PREVIEW_CARDS} />
                </div>
                <span className="mt-4 inline-flex min-h-11 items-center rounded-full bg-[#d7c39a] px-4 text-sm font-semibold text-[#183a23]">
                  Look Inside & Unlock →
                </span>
              </Link>
              <Link href="/guides/vermicompost-guide" className="overflow-hidden rounded-[24px] bg-white p-4 text-[#183a23] shadow-[0_16px_36px_rgba(24,58,35,0.08)] ring-1 ring-[#183a23]/10 sm:p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#8a6a42]">v2.32 · Look inside</p>
                <p className="mt-2 font-heading text-[1.45rem] font-bold leading-tight">Vermicompost Guide</p>
                <p className="mt-1.5 text-sm leading-6 text-stone-600">High-quality vermicompost, extracts, teas, and living soil at every scale.</p>
                <div className="mt-4">
                  <GuideMiniPageCards cards={VERMI_PREVIEW_CARDS} />
                </div>
                <span className="mt-4 inline-flex min-h-11 items-center rounded-full bg-[#183a23] px-4 text-sm font-semibold text-white">
                  Look Inside & Unlock →
                </span>
              </Link>
            </div>
            <GuideLookInside guide="sonoran" />
            <GuideHighlightCards guide="hub" />
            <GuideCapture guideKey="guides" unlocked={unlocked} onUnlock={() => setUnlocked(true)} />
          </div>
        ) : (
          <div className="mt-1 space-y-4">
            <GuideLookInside guide={lookInside} />
            <GuideHighlightCards guide={lookInside} />
            <GuideCapture guideKey={guide.key} unlocked={unlocked} onUnlock={() => setUnlocked(true)} />
            {guide.key === "sonoran-planting-guide" ? <SonoranHighlights unlocked={unlocked} /> : <VermicompostHighlights unlocked={unlocked} />}
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Link href="/soil-science" className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#183a23] px-5 text-sm font-semibold text-white">
                See the ingredient science
              </Link>
              <Link href="/calculator" className="inline-flex min-h-12 items-center justify-center rounded-full border border-[#183a23]/15 bg-white px-5 text-sm font-semibold text-[#183a23]">
                Calculate a rate
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
