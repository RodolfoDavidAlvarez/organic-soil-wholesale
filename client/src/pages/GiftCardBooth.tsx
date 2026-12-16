import { FormEvent, useEffect, useState } from "react";
import { Link } from "wouter";
import SEO from "@/components/layout/SEO";
import GiftCardArt from "@/components/gift-card/GiftCardArt";
import type { GiftCardOffer } from "@/lib/giftCardOffer";
import { GIFT_CARD_AMOUNT, GIFT_CARD_AMOUNT_ERROR, giftCardPricePresentation, isAllowedGiftCardFaceCents } from "@shared/giftCardProgram.js";

function dollars(cents: number) {
  const amount = Math.round(cents) / 100;
  const whole = Number.isInteger(amount);
  return amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  });
}

export default function GiftCardBooth() {
  const [offer, setOffer] = useState<GiftCardOffer | null>(null);
  const [staffEmail, setStaffEmail] = useState("");
  const [status, setStatus] = useState<"loading" | "ready" | "denied" | "error">("loading");
  const [amount, setAmount] = useState("100");
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [recipientType, setRecipientType] = useState<"self" | "friend">("self");
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [senderName, setSenderName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = window.localStorage.getItem("adminToken") || "";
    if (!token) {
      setStatus("denied");
      return;
    }
    const key = new URLSearchParams(window.location.search).get("gc_preview") || "";
    fetch(`/api/gift-cards/booth-offer${key ? `?gc_preview=${encodeURIComponent(key)}` : ""}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    })
      .then(async (response) => {
        const data = await response.json().catch(() => null);
        if (response.status === 401) {
          setStatus("denied");
          return;
        }
        if (!response.ok) throw new Error(data?.error || "The booth price could not be loaded.");
        setOffer(data);
        setStaffEmail(data?.staff?.email || "");
        setStatus("ready");
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "The booth price could not be loaded.");
        setStatus("error");
      });
  }, []);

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
  const payCents = price.payCents;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!amountReady || offer?.checkoutEnabled === false) return;
    setSubmitting(true);
    setError("");
    try {
      const token = window.localStorage.getItem("adminToken") || "";
      const response = await fetch("/api/gift-cards/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          staffBooth: true,
          faceValueCents: faceCents,
          buyerName,
          buyerEmail,
          recipientType,
          recipientName: recipientType === "friend" ? recipientName : buyerName,
          recipientEmail: recipientType === "friend" ? recipientEmail : buyerEmail,
          senderName: recipientType === "friend" ? senderName : buyerName,
          idempotencyKey: window.crypto.randomUUID(),
          gcPreview: new URLSearchParams(window.location.search).get("gc_preview"),
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || "Checkout could not start.");
      if (data?.url) {
        window.location.assign(data.url);
        return;
      }
      throw new Error("Checkout could not start.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout could not start.");
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 py-8">
      <SEO title="Gift card booth" robots="noindex, nofollow" />
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8f7000]">Staff booth</p>
      <h1 className="mt-2 font-heading text-4xl font-extrabold text-[#183a23]">Home & Garden Show</h1>
      {status === "denied" && (
        <p className="mt-4 text-[#183a23]">
          Sign in with a staff account to sell at the booth price.
          {" "}
          <Link className="font-semibold underline" href="/admin/login">Staff sign in</Link>
        </p>
      )}
      {status === "error" && <p role="alert" className="mt-4 text-[#6f2430]">{error}</p>}
      {status === "loading" && <p className="mt-4">Loading the booth price…</p>}
      {status === "ready" && offer && (
        <>
          <p className="mt-3 text-[#3d4a41]">{offer.lede}</p>
          {staffEmail && <p className="mt-2 text-sm">This sale is attributed to {staffEmail}.</p>}
          <div className="mt-5"><GiftCardArt theme="show" /></div>
          {offer.checkoutNotice && <p className="mt-4 rounded-2xl bg-[#f6f1e7] p-4 text-sm" role="status">{offer.checkoutNotice}</p>}
          <form className="mt-6 space-y-3" onSubmit={submit}>
            <div className="grid grid-cols-3 gap-2" role="group" aria-label="Gift card amounts">
              {(offer.quickPicksCents?.length ? offer.quickPicksCents : GIFT_CARD_AMOUNT.quickPicksCents).map((cents) => (
                <button key={cents} type="button" aria-pressed={faceCents === cents} className={`min-h-11 w-full rounded-full px-2 text-sm font-semibold ${faceCents === cents ? "bg-[#183a23] text-white" : "bg-[#f6f1e7] text-[#183a23]"}`} onClick={() => setAmount(String(cents / 100))}>{dollars(cents)}</button>
              ))}
            </div>
            <label className="block text-sm font-semibold">
              Amount, $50 steps
              <input className="mt-1 h-12 w-full rounded-xl border px-3 text-base" type="number" min={minCents / 100} max={maxCents / 100} step={stepCents / 100} value={amount} onChange={(event) => setAmount(event.target.value)} />
            </label>
            <p className={`text-sm ${amountReady ? "" : "text-[#6f2430]"}`} role={amountReady ? "status" : "alert"}>{amountReady ? `Customer pays ${dollars(payCents)} for a ${dollars(faceCents)} card.` : GIFT_CARD_AMOUNT_ERROR}</p>
            <label className="block text-sm font-semibold">Customer name<input className="mt-1 h-12 w-full rounded-xl border px-3 text-base" required value={buyerName} onChange={(event) => setBuyerName(event.target.value)} /></label>
            <label className="block text-sm font-semibold">Customer email<input className="mt-1 h-12 w-full rounded-xl border px-3 text-base" type="email" required value={buyerEmail} onChange={(event) => setBuyerEmail(event.target.value)} /></label>
            <div className="grid grid-cols-2 gap-2">
              {(["self", "friend"] as const).map((value) => (
                <button key={value} type="button" className={`min-h-12 rounded-xl font-semibold ${recipientType === value ? "bg-[#183a23] text-white" : "bg-[#f6f1e7]"}`} onClick={() => setRecipientType(value)}>{value === "self" ? "For them" : "For someone else"}</button>
              ))}
            </div>
            {recipientType === "friend" && (
              <>
                <label className="block text-sm font-semibold">Recipient name<input className="mt-1 h-12 w-full rounded-xl border px-3 text-base" required value={recipientName} onChange={(event) => setRecipientName(event.target.value)} /></label>
                <label className="block text-sm font-semibold">Recipient email<input className="mt-1 h-12 w-full rounded-xl border px-3 text-base" type="email" required value={recipientEmail} onChange={(event) => setRecipientEmail(event.target.value)} /></label>
                <label className="block text-sm font-semibold">From<input className="mt-1 h-12 w-full rounded-xl border px-3 text-base" required value={senderName} onChange={(event) => setSenderName(event.target.value)} /></label>
              </>
            )}
            {error && <p role="alert" className="text-sm text-[#6f2430]">{error}</p>}
            <button type="submit" disabled={!amountReady || submitting || !offer.salesOpen || offer.checkoutEnabled === false} className="flex h-12 w-full items-center justify-center rounded-full bg-[#183a23] font-bold text-white disabled:opacity-50">
              {submitting ? "Opening checkout…" : offer.salesOpen ? `Charge ${amountReady ? dollars(payCents) : ""}` : "Booth price is closed"}
            </button>
          </form>
        </>
      )}
    </div>
  );
}
