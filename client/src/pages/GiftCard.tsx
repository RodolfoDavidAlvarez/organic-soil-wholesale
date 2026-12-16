import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link, useRoute } from "wouter";
import SEO from "@/components/layout/SEO";
import GiftCardArt from "@/components/gift-card/GiftCardArt";
import { useGiftCardOffer } from "@/lib/giftCardOffer";
import { CUSTOMER_SUPPORT_PHONE_DISPLAY, CUSTOMER_SUPPORT_PHONE_TEL, PHOENIX_YARD_ADDRESS } from "@/config/contact";
import { GIFT_CARD_AMOUNT, GIFT_CARD_AMOUNT_ERROR, giftCardPricePresentation, isAllowedGiftCardFaceCents } from "@shared/giftCardProgram.js";

const THEME_PAGE = {
  prelaunch: "bg-[#f6f1e7] text-[#183a23]",
  christmas: "bg-[#fbf6f4] text-[#3a1720]",
  new_year: "bg-[#f4f7f2] text-[#10261c]",
  evergreen: "bg-[#f7f4ee] text-[#183a23]",
  show: "bg-[#f7f3ea] text-[#183a23]",
  closed: "bg-[#f6f1e7] text-[#183a23]",
} as const;

const RESERVED_REPS = new Set(["balance", "success", "leaderboard", "booth", "c"]);

const STEPS = [
  { n: "1", title: "Buy", body: "Choose a multiple of $50 and pay online." },
  { n: "2", title: "Email delivery", body: "The card arrives by email with a code and a QR." },
  { n: "3", title: "Redeem", body: "Enter the code at checkout, or hand it to staff at the yard." },
];

function wholeDollars(cents: number) {
  return (Math.round(cents) / 100).toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
}

function idempotencyKey() {
  const storageKey = "osw-gc-idempotency";
  try {
    const existing = window.sessionStorage.getItem(storageKey);
    if (existing) return existing;
    const created = window.crypto.randomUUID();
    window.sessionStorage.setItem(storageKey, created);
    return created;
  } catch {
    return window.crypto.randomUUID();
  }
}

export default function GiftCard() {
  const { offer, status, refresh } = useGiftCardOffer();
  const [, params] = useRoute<{ rep: string }>("/giftcard/:rep");
  const lockedRep = params?.rep && !RESERVED_REPS.has(params.rep) ? params.rep : "";
  const [amount, setAmount] = useState("100");
  const [recipientType, setRecipientType] = useState<"self" | "friend">("friend");
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [buyerPhone, setBuyerPhone] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [senderName, setSenderName] = useState("");
  const [message, setMessage] = useState("");
  const [repSlug, setRepSlug] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canceled = useMemo(() => new URLSearchParams(window.location.search).get("canceled") === "1", []);

  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;
    root.style.overflowX = "clip";
    body.style.overflowX = "clip";
    return () => {
      root.style.overflowX = "";
      body.style.overflowX = "";
    };
  }, []);

  const theme = offer?.theme || "prelaunch";
  const pageClass = THEME_PAGE[theme] || THEME_PAGE.prelaunch;
  const minCents = offer?.minCents ?? GIFT_CARD_AMOUNT.minCents;
  const maxCents = offer?.maxCents ?? offer?.capCents ?? GIFT_CARD_AMOUNT.maxCents;
  const stepCents = offer?.stepCents ?? GIFT_CARD_AMOUNT.stepCents;
  const faceCents = Math.round(Number(amount) * 100);
  const amountReady = isAllowedGiftCardFaceCents(faceCents) && faceCents >= minCents && faceCents <= maxCents && faceCents % stepCents === 0;
  const price = giftCardPricePresentation({
    faceCents,
    promoActive: Boolean(offer?.promoActive),
    salesOpen: Boolean(offer?.salesOpen),
    amountReady,
  });
  const phoneDisplay = offer?.phoneDisplay || CUSTOMER_SUPPORT_PHONE_DISPLAY;
  const phoneTel = offer?.phoneTel || CUSTOMER_SUPPORT_PHONE_TEL;
  const yard = offer?.yard || PHOENIX_YARD_ADDRESS;
  const salesOpen = Boolean(offer?.salesOpen);
  const checkoutBlocked = !salesOpen || offer?.checkoutEnabled === false || !accepted || !amountReady || submitting || status !== "ready";
  const deliveryTo = recipientType === "self"
    ? [buyerName || "You", buyerEmail].filter(Boolean).join(" · ")
    : [recipientName || "Someone else", recipientEmail].filter(Boolean).join(" · ");
  const payLabel = salesOpen ? "You pay" : "You pay at launch";
  const saveLabel = salesOpen ? "You save" : "You save at launch";

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!offer?.salesOpen || offer.checkoutEnabled === false) return;
    setError(null);
    setSubmitting(true);
    try {
      const response = await fetch("/api/gift-cards/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          faceValueCents: faceCents,
          buyerName,
          buyerEmail,
          buyerPhone,
          recipientType,
          recipientName,
          recipientEmail,
          senderName,
          message,
          repSlug: lockedRep || repSlug || null,
          idempotencyKey: idempotencyKey(),
          gcPreview: offer.previewControls ? offer.previewKey : null,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || "We could not start checkout.");
      if (data?.url) {
        window.location.assign(data.url);
        return;
      }
      throw new Error(data?.alreadyPaid ? "This gift card purchase is already paid." : "We could not start checkout.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "We could not start checkout.");
      setSubmitting(false);
    }
  };

  return (
    <div className={pageClass}>
      <SEO
        title="Gift Cards"
        description={offer?.lede || "A gift card for the ones you love. Multiples of $50 from $50 to $2,500. No expiration."}
        canonical="https://www.organicsoilwholesale.com/giftcard"
        ogImage={offer?.ogImage}
        structuredData={offer ? {
          "@context": "https://schema.org",
          "@type": "Product",
          name: "Soil Seed & Water Gift Card",
          description: offer.lede,
          image: offer.ogImage,
          brand: { "@type": "Brand", name: "Soil Seed & Water" },
          offers: {
            "@type": "Offer",
            priceCurrency: "USD",
            price: ((offer.samplePayCents || 0) / 100).toFixed(2),
            availability: offer.salesOpen ? "https://schema.org/InStock" : "https://schema.org/PreOrder",
            url: "https://www.organicsoilwholesale.com/giftcard",
          },
        } : undefined}
      />
      <div className={`mx-auto grid w-full max-w-[1440px] items-start gap-8 px-4 pb-28 sm:px-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(22.5rem,0.92fr)] lg:gap-x-12 lg:px-10 lg:pb-16 xl:gap-x-16 ${offer?.previewControls ? "pt-14" : "pt-6 lg:pt-8"}`}>
        <aside className="lg:sticky lg:top-[calc(var(--app-header-height)+0.75rem)] lg:max-h-[calc(100dvh-var(--app-header-height)-1.5rem)] lg:overflow-auto lg:overscroll-contain lg:pr-1 lg:[scrollbar-width:thin]">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#8f7000]">{offer?.eyebrow || "Gift cards"}</p>
          <h1 className="mt-2 font-heading text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">{offer?.headline || "A gift that grows."}</h1>
          <p className="mt-3 max-w-xl text-lg leading-snug">A gift card for the ones you love.</p>

          <div className="mt-5 w-full max-w-[500px] px-1.5 py-2 xl:max-w-[540px]">
            <div className="origin-center motion-safe:-rotate-[1.15deg]">
            {status === "loading" ? (
              <div className="aspect-[2400/1511] animate-pulse rounded-[1.4rem] bg-white/70" />
            ) : (
              <GiftCardArt theme={theme} />
            )}
            </div>
          </div>

          <section aria-live="polite" className="mt-6 rounded-2xl border border-[#183a23]/10 bg-white/85 p-4 shadow-[0_10px_30px_rgba(24,58,35,0.06)] sm:p-5">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8f7000]">Your order</h2>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">
              <SummaryStat label="Amount loaded" value={amountReady ? wholeDollars(faceCents) : "—"} />
              <SummaryStat label={payLabel} value={amountReady ? wholeDollars(price.displayPayCents) : "—"} />
              <SummaryStat label={saveLabel} value={amountReady ? wholeDollars(price.displaySaveCents) : "—"} />
              <SummaryStat label="Delivery to" value={deliveryTo} />
            </dl>
            <p className="mt-3 text-sm leading-relaxed text-[#3d4a41]">{price.line}</p>
          </section>

          <section className="mt-5" aria-labelledby="gift-card-how">
            <h2 id="gift-card-how" className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8f7000]">How it works</h2>
            <ol className="mt-3 grid gap-3 sm:grid-cols-3">
              {STEPS.map((step) => (
                <li key={step.n} className="rounded-2xl bg-white/70 px-3 py-3">
                  <p className="font-heading text-sm font-bold"><span className="text-[#8f7000]">{step.n}</span> {step.title}</p>
                  <p className="mt-1 text-sm leading-snug text-[#3d4a41]">{step.body}</p>
                </li>
              ))}
            </ol>
          </section>

          <ul className="mt-4 flex flex-wrap gap-2 text-xs font-semibold">
            <li className="rounded-full bg-white/80 px-3 py-2">Never expires</li>
            <li className="rounded-full bg-white/80 px-3 py-2">9-digit code + QR</li>
            <li className="rounded-full bg-white/80 px-3 py-2">Phoenix yard</li>
          </ul>
          <p className="mt-3 text-sm leading-relaxed text-[#3d4a41]">
            {yard}. Questions? <a className="font-semibold underline" href={phoneTel}>{phoneDisplay}</a>
          </p>
        </aside>

        <form id="gift-card-form" className="rounded-[1.75rem] bg-white p-5 text-[#183a23] shadow-[0_18px_50px_rgba(24,58,35,0.08)] sm:p-7" onSubmit={submit}>
          {status === "error" && (
            <div role="alert" className="mb-4 rounded-2xl bg-red-50 p-4 text-sm text-red-800">
              The gift card offer could not be loaded.
              <button type="button" className="ml-2 font-semibold underline" onClick={refresh}>Try again</button>
            </div>
          )}
          {canceled && <p className="mb-4 rounded-2xl bg-[#f6f1e7] p-4 text-sm">Checkout was canceled. Your card was not charged.</p>}
          {offer?.checkoutNotice && <p className="mb-4 rounded-2xl bg-[#f6f1e7] p-4 text-sm" role="status">{offer.checkoutNotice}</p>}
          {offer?.pricingNote && <p className="mb-4 rounded-2xl bg-[#f6f1e7] p-4 text-sm">{offer.pricingNote}</p>}

          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8f7000]">{offer?.offerTitle || "Gift card"}</p>
          {salesOpen ? (
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <span className="font-heading text-4xl font-extrabold tracking-tight">{amountReady ? wholeDollars(price.payCents) : "—"}</span>
              {price.showBadge && <span className="rounded-full bg-[#e7f0e6] px-3 py-1 text-sm font-semibold text-[#215330]">20% off</span>}
            </div>
          ) : (
            <p className="mt-2 font-heading text-3xl font-extrabold tracking-tight">Opens Dec 15</p>
          )}
          <p className="mt-2 text-sm leading-relaxed text-[#3d4a41]">{price.line}</p>
          {salesOpen && offer?.promoActive && offer.endsLabel && (
            <p className="mt-1 text-sm text-[#3d4a41]">{offer.endsLabel}. Gift cards have no expiration.</p>
          )}

          <section className="mt-6 border-t border-[#183a23]/10 pt-5">
            <h2 className="text-sm font-bold uppercase tracking-[0.12em]">Amount</h2>
            <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="Gift card amounts">
              {(offer?.quickPicksCents?.length ? offer.quickPicksCents : GIFT_CARD_AMOUNT.quickPicksCents).map((cents) => (
                <button
                  key={cents}
                  type="button"
                  aria-pressed={faceCents === cents}
                  className={`min-h-11 w-full rounded-full px-2 text-sm font-semibold ${faceCents === cents ? "bg-[#183a23] text-white" : "bg-[#f6f1e7] text-[#183a23]"}`}
                  onClick={() => setAmount(String(cents / 100))}
                >
                  {wholeDollars(cents)}
                </button>
              ))}
            </div>
            <Field
              className="mt-4"
              label="Custom amount, $50 steps"
              value={amount}
              onChange={setAmount}
              type="number"
              inputMode="numeric"
              min={minCents / 100}
              max={maxCents / 100}
              step={stepCents / 100}
              invalid={!amountReady}
              describedBy={amountReady ? undefined : "gift-card-amount-error"}
            />
            {!amountReady && (
              <p id="gift-card-amount-error" className="mt-2 text-sm leading-relaxed text-[#6f2430]" role="alert">
                {GIFT_CARD_AMOUNT_ERROR}
              </p>
            )}
          </section>

          <section className="mt-6 border-t border-[#183a23]/10 pt-5">
            <h2 className="text-sm font-bold uppercase tracking-[0.12em]">Who receives it</h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {(["friend", "self"] as const).map((value) => (
                <label key={value} className={`flex min-h-12 cursor-pointer items-center justify-center rounded-xl border text-sm font-semibold ${recipientType === value ? "border-[#183a23] bg-[#183a23] text-white" : "border-[#183a23]/15"}`}>
                  <input className="sr-only" type="radio" name="recipient" checked={recipientType === value} onChange={() => setRecipientType(value)} />
                  {value === "friend" ? "Someone else" : "Me"}
                </label>
              ))}
            </div>
            {recipientType === "friend" && (
              <div className="mt-4 space-y-3">
                <Field label="Recipient name" value={recipientName} onChange={setRecipientName} autoComplete="off" required />
                <Field label="Recipient email" value={recipientEmail} onChange={setRecipientEmail} type="email" autoComplete="off" required />
                <Field label="From" value={senderName} onChange={setSenderName} autoComplete="name" required />
                <label className="block text-sm font-semibold">
                  Message
                  <textarea className="mt-1 h-24 w-full rounded-xl border border-[#183a23]/15 px-3 py-3 text-base" maxLength={250} value={message} onChange={(event) => setMessage(event.target.value)} />
                </label>
              </div>
            )}
          </section>

          <section className="mt-6 space-y-3 border-t border-[#183a23]/10 pt-5">
            <h2 className="text-sm font-bold uppercase tracking-[0.12em]">Your details</h2>
            <Field label="Your name" value={buyerName} onChange={setBuyerName} autoComplete="name" required />
            <Field label="Your email" value={buyerEmail} onChange={setBuyerEmail} type="email" autoComplete="email" required />
            <Field label="Phone (optional)" value={buyerPhone} onChange={setBuyerPhone} type="tel" autoComplete="tel" />
            {!lockedRep && (
              <label className="block text-sm font-semibold">
                Who helped you?
                <select className="mt-1 h-12 w-full rounded-xl border border-[#183a23]/15 bg-white px-3 text-base" value={repSlug} onChange={(event) => setRepSlug(event.target.value)}>
                  <option value="">No one in particular</option>
                  {(offer?.reps || []).map((rep) => <option key={rep.slug} value={rep.slug}>{rep.name}</option>)}
                </select>
              </label>
            )}
          </section>

          <section className="mt-6 border-t border-[#183a23]/10 pt-5">
            <label className="flex min-h-12 items-start gap-3 text-sm leading-relaxed">
              <input className="mt-1 h-5 w-5 shrink-0" type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} />
              <span>I understand this gift card has no expiration, is not taxed, and cannot be used to buy another gift card. The limit is $2,500 face value per customer.</span>
            </label>
            {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
            <button
              type="submit"
              disabled={checkoutBlocked}
              className="mt-4 hidden h-12 w-full items-center justify-center rounded-full bg-[#183a23] text-base font-bold text-white disabled:opacity-50 lg:flex"
            >
              {submitting ? "Opening checkout…" : offer?.buttonLabel || "Buy gift card"}
            </button>
            <p className="mt-4 text-sm">
              <Link href="/giftcard/balance" className="font-semibold underline">Check a gift card balance</Link>
            </p>
          </section>
        </form>
      </div>

      <section className="mx-auto w-full max-w-[1440px] px-4 pb-8 sm:px-6 lg:px-10">
        <h2 className="font-heading text-2xl font-bold">Questions</h2>
        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          <Faq q="How do I use it?" a="Enter the code at checkout or give it to staff at the yard." />
          <Faq q="Can I use more than one?" a="Yes. You can apply more than one gift card to an order." />
          <Faq q="Does it expire?" a="No. SSW gift cards have no expiration date." />
          <Faq q="Is there a limit?" a="Amounts are multiples of $50, from $50 to $2,500. The limit is $2,500 face value per customer." />
        </div>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#183a23]/10 bg-white/95 p-3 backdrop-blur lg:hidden">
        <button
          type="submit"
          form="gift-card-form"
          disabled={checkoutBlocked}
          className="flex h-12 w-full items-center justify-center rounded-full bg-[#183a23] text-base font-bold text-white disabled:opacity-50"
        >
          {submitting ? "Opening checkout…" : salesOpen ? `${offer?.buttonLabel || "Buy gift card"} · ${amountReady ? wholeDollars(price.payCents) : ""}` : "Available December 15"}
        </button>
      </div>
    </div>
  );
}

function SummaryStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-[#3d4a41]">{label}</dt>
      <dd className="truncate font-heading text-lg font-bold">{value}</dd>
    </div>
  );
}

function Field({
  label, value, onChange, type = "text", autoComplete, required = false, inputMode, min, max, step, className = "", invalid = false, describedBy,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  autoComplete?: string;
  required?: boolean;
  inputMode?: "numeric" | "text" | "email" | "tel";
  min?: number;
  max?: number;
  step?: number;
  className?: string;
  invalid?: boolean;
  describedBy?: string;
}) {
  return (
    <label className={`block text-sm font-semibold ${className}`}>
      {label}
      <input
        className="mt-1 h-12 w-full rounded-xl border border-[#183a23]/15 px-3 text-base"
        type={type}
        value={value}
        autoComplete={autoComplete}
        required={required}
        inputMode={inputMode}
        min={min}
        max={max}
        step={step}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}

function Faq({ q, a }: { q: string; a: string }) {
  return (
    <details className="rounded-2xl bg-white px-4 py-3">
      <summary className="min-h-11 cursor-pointer text-base font-semibold">{q}</summary>
      <p className="pb-2 text-sm leading-relaxed">{a}</p>
    </details>
  );
}
