import { FormEvent, useMemo, useState } from "react";
import { Link, useRoute } from "wouter";
import SEO from "@/components/layout/SEO";
import GiftCardArt from "@/components/gift-card/GiftCardArt";
import { useGiftCardOffer } from "@/lib/giftCardOffer";
import { CUSTOMER_SUPPORT_PHONE_DISPLAY, CUSTOMER_SUPPORT_PHONE_TEL, PHOENIX_YARD_ADDRESS } from "@/config/contact";

const THEME_PAGE = {
  prelaunch: "bg-[#f6f1e7] text-[#183a23]",
  christmas: "bg-[#fbf6f4] text-[#3a1720]",
  new_year: "bg-[#f4f7f2] text-[#10261c]",
  evergreen: "bg-[#f7f4ee] text-[#183a23]",
  show: "bg-[#f7f3ea] text-[#183a23]",
  closed: "bg-[#f6f1e7] text-[#183a23]",
} as const;

const RESERVED_REPS = new Set(["balance", "success", "leaderboard", "booth", "c"]);

function dollars(cents: number) {
  return (Math.round(cents) / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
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

  const theme = offer?.theme || "prelaunch";
  const pageClass = THEME_PAGE[theme] || THEME_PAGE.prelaunch;
  const faceCents = Math.round(Number(amount) * 100);
  const amountReady = Number.isInteger(Number(amount)) && faceCents >= (offer?.minCents || 2500) && faceCents <= (offer?.capCents || 250000);
  const payCents = amountReady ? (offer?.promoActive ? (faceCents * 4) / 5 : faceCents) : 0;
  const phoneDisplay = offer?.phoneDisplay || CUSTOMER_SUPPORT_PHONE_DISPLAY;
  const phoneTel = offer?.phoneTel || CUSTOMER_SUPPORT_PHONE_TEL;
  const yard = offer?.yard || PHOENIX_YARD_ADDRESS;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!offer?.salesOpen) return;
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
        description={offer?.lede || "A Soil Seed & Water gift card from $25 to $2,500. No expiration."}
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
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:px-6 lg:py-12">
        <section>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8f7000]">{offer?.eyebrow || "Gift cards"}</p>
          <h1 className="mt-2 font-heading text-4xl font-extrabold leading-tight sm:text-5xl">{offer?.headline || "A gift that grows."}</h1>
          <p className="mt-4 max-w-xl text-lg leading-relaxed">{offer?.lede || "A gift card for soil, seed, and water. No expiration."}</p>
          <div className="mt-6 max-w-xl">
            {status === "loading" ? (
              <div className="h-56 animate-pulse rounded-3xl bg-white/70" />
            ) : (
              <GiftCardArt theme={theme} faceLabel={amountReady ? dollars(faceCents) : "Your amount"} />
            )}
          </div>
          <p className="mt-4 max-w-xl text-sm leading-relaxed">
            Redeem online at organicsoilwholesale.com or give the code to staff at the yard, {yard}.
            Questions? <a className="font-semibold underline" href={phoneTel}>{phoneDisplay}</a>
          </p>
        </section>

        <section className="rounded-3xl bg-white p-5 shadow-[0_16px_40px_rgba(24,58,35,0.08)] sm:p-7">
          {status === "error" && (
            <div role="alert" className="mb-4 rounded-2xl bg-red-50 p-4 text-sm text-red-800">
              The gift card offer could not be loaded.
              <button type="button" className="ml-2 font-semibold underline" onClick={refresh}>Try again</button>
            </div>
          )}
          {canceled && <p className="mb-4 rounded-2xl bg-[#f6f1e7] p-4 text-sm">Checkout was canceled. Your card was not charged.</p>}
          {offer?.pricingNote && <p className="mb-4 rounded-2xl bg-[#f6f1e7] p-4 text-sm">{offer.pricingNote}</p>}
          <p className="font-heading text-2xl font-bold">{offer?.offerTitle || "Gift card"}</p>
          <div className="mt-2 flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-extrabold">{amountReady ? dollars(payCents) : "—"}</span>
            {offer?.savingsLabel && <span className="rounded-full bg-[#e7f0e6] px-3 py-1 text-sm font-semibold text-[#215330]">{offer.savingsLabel}</span>}
          </div>
          {offer?.endsLabel && <p className="mt-2 text-sm text-[#3d4a41]">{offer.endsLabel}. Gift cards have no expiration.</p>}

          <form id="gift-card-form" className="mt-6 space-y-4" onSubmit={submit}>
            <div>
              <span className="text-sm font-semibold">Amount to load</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {(offer?.quickPicksCents || [10000, 25000, 50000, 100000, 250000]).map((cents) => (
                  <button
                    key={cents}
                    type="button"
                    className={`min-h-11 rounded-full px-3 text-sm font-semibold ${faceCents === cents ? "bg-[#183a23] text-white" : "bg-[#f6f1e7] text-[#183a23]"}`}
                    onClick={() => setAmount(String(cents / 100))}
                  >
                    {dollars(cents)}
                  </button>
                ))}
              </div>
              <label className="mt-3 block text-sm font-semibold">
                Custom whole dollars
                <input
                  className="mt-1 h-12 w-full rounded-xl border border-[#183a23]/15 px-3 text-base"
                  inputMode="numeric"
                  min={25}
                  max={2500}
                  step={1}
                  type="number"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                />
              </label>
              <p className="mt-2 text-sm text-[#3d4a41]">{amountReady ? `You pay ${dollars(payCents)} for a ${dollars(faceCents)} card.` : "Enter a whole-dollar amount from $25 to $2,500."}</p>
            </div>
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold">Who is this for?</legend>
              <div className="grid grid-cols-2 gap-2">
                {(["friend", "self"] as const).map((value) => (
                  <label key={value} className={`flex min-h-12 cursor-pointer items-center justify-center rounded-xl border text-sm font-semibold ${recipientType === value ? "border-[#183a23] bg-[#183a23] text-white" : "border-[#183a23]/15"}`}>
                    <input className="sr-only" type="radio" name="recipient" checked={recipientType === value} onChange={() => setRecipientType(value)} />
                    {value === "friend" ? "Someone else" : "Me"}
                  </label>
                ))}
              </div>
            </fieldset>
            <Field label="Your name" value={buyerName} onChange={setBuyerName} autoComplete="name" required />
            <Field label="Your email" value={buyerEmail} onChange={setBuyerEmail} type="email" autoComplete="email" required />
            <Field label="Phone (optional)" value={buyerPhone} onChange={setBuyerPhone} type="tel" autoComplete="tel" />
            {recipientType === "friend" && (
              <>
                <Field label="Recipient name" value={recipientName} onChange={setRecipientName} autoComplete="off" required />
                <Field label="Recipient email" value={recipientEmail} onChange={setRecipientEmail} type="email" autoComplete="off" required />
                <Field label="From" value={senderName} onChange={setSenderName} autoComplete="name" required />
                <label className="block text-sm font-semibold">
                  Message
                  <textarea className="mt-1 h-24 w-full rounded-xl border border-[#183a23]/15 px-3 py-3 text-base" maxLength={250} value={message} onChange={(event) => setMessage(event.target.value)} />
                </label>
              </>
            )}
            {!lockedRep && (
              <label className="block text-sm font-semibold">
                Who helped you?
                <select className="mt-1 h-12 w-full rounded-xl border border-[#183a23]/15 px-3 text-base" value={repSlug} onChange={(event) => setRepSlug(event.target.value)}>
                  <option value="">No one in particular</option>
                  {(offer?.reps || []).map((rep) => <option key={rep.slug} value={rep.slug}>{rep.name}</option>)}
                </select>
              </label>
            )}
            <label className="flex min-h-12 items-start gap-3 text-sm leading-relaxed">
              <input className="mt-1 h-5 w-5" type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} />
              <span>I understand this gift card has no expiration, is not taxed, and cannot be used to buy another gift card. The limit is $2,500 face value per customer.</span>
            </label>
            {error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
            <button
              type="submit"
              disabled={!offer?.salesOpen || !accepted || !amountReady || submitting || status !== "ready"}
              className="hidden h-12 w-full rounded-full bg-[#183a23] text-base font-bold text-white disabled:opacity-50 lg:inline-flex lg:items-center lg:justify-center"
            >
              {submitting ? "Opening checkout…" : offer?.buttonLabel || "Buy gift card"}
            </button>
          </form>
          <p className="mt-4 text-sm"><Link href="/giftcard/balance" className="font-semibold underline">Check a gift card balance</Link></p>
        </section>
      </div>

      <section className="mx-auto max-w-6xl px-4 pb-28 lg:px-6">
        <h2 className="font-heading text-2xl font-bold">Questions</h2>
        <div className="mt-4 space-y-3">
          <Faq q="How do I use it?" a="Enter the code at checkout or give it to staff at the yard." />
          <Faq q="Can I use more than one?" a="Yes. You can apply more than one gift card to an order." />
          <Faq q="Does it expire?" a="No. SSW gift cards have no expiration date." />
          <Faq q="Is there a limit?" a="Up to $2,500 face value per customer." />
        </div>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#183a23]/10 bg-white/95 p-3 backdrop-blur lg:hidden">
        <button
          type="submit"
          form="gift-card-form"
          disabled={!offer?.salesOpen || !accepted || !amountReady || submitting || status !== "ready"}
          className="flex h-12 w-full items-center justify-center rounded-full bg-[#183a23] text-base font-bold text-white disabled:opacity-50"
        >
          {submitting ? "Opening checkout…" : `${offer?.buttonLabel || "Buy gift card"} · ${amountReady ? dollars(payCents) : ""}`}
        </button>
      </div>
    </div>
  );
}

function Field({
  label, value, onChange, type = "text", autoComplete, required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  autoComplete?: string;
  required?: boolean;
}) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      <input
        className="mt-1 h-12 w-full rounded-xl border border-[#183a23]/15 px-3 text-base"
        type={type}
        value={value}
        autoComplete={autoComplete}
        required={required}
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
