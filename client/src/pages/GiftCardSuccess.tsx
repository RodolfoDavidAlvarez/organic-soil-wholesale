import { useEffect, useState } from "react";
import { Link } from "wouter";
import SEO from "@/components/layout/SEO";
import GiftCardArt from "@/components/gift-card/GiftCardArt";
import { useGiftCardOffer } from "@/lib/giftCardOffer";

type ConfirmState = "loading" | "pending" | "confirmed" | "error";

export default function GiftCardSuccess() {
  const { offer } = useGiftCardOffer();
  const [state, setState] = useState<ConfirmState>("loading");
  const [masked, setMasked] = useState("");
  const [quantity, setQuantity] = useState(0);
  const [code, setCode] = useState("");
  const [qr, setQr] = useState("");
  const sessionId = new URLSearchParams(window.location.search).get("session_id") || "";

  useEffect(() => {
    if (!sessionId) {
      setState("error");
      return undefined;
    }
    let cancelled = false;
    let attempts = 0;
    const tick = async () => {
      attempts += 1;
      try {
        const response = await fetch("/api/gift-cards/confirm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId }),
        });
        const data = await response.json().catch(() => null);
        if (cancelled) return;
        if (data?.ok && !data.pending) {
          setMasked(data.recipientMasked || "the recipient");
          setQuantity(Number(data.quantity) || 0);
          setCode(data.formattedCode || "");
          setQr(data.qrDataUrl || "");
          setState("confirmed");
          return;
        }
        if (data?.pending && attempts < 8) {
          setState("pending");
          window.setTimeout(tick, 1500);
          return;
        }
        setState(data?.pending ? "pending" : "error");
      } catch {
        if (!cancelled) setState("error");
      }
    };
    tick();
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  const theme = offer?.theme || "evergreen";
  return (
    <div className="mx-auto max-w-xl px-4 py-10">
      <SEO title="Gift card sent" robots="noindex, nofollow" canonical="https://www.organicsoilwholesale.com/giftcard/success" />
      <GiftCardArt theme={theme === "closed" ? "evergreen" : theme} />
      <h1 className="mt-6 font-heading text-3xl font-extrabold text-[#183a23]">A gift that grows.</h1>
      {state === "loading" && <p className="mt-3 text-[#3d4a41]">Confirming your payment…</p>}
      {state === "pending" && <p className="mt-3 text-[#3d4a41]">Your payment is still processing. This page will update when the gift card is ready.</p>}
      {state === "confirmed" && (
        <>
          <p className="mt-3 text-lg leading-relaxed text-[#183a23]">
            {quantity > 1 ? `${quantity} gift cards were emailed` : "The gift card was emailed"} to {masked}.
          </p>
          {code && (
            <div className="mt-5 rounded-2xl bg-white p-4 text-center shadow-sm">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8f7000]">Gift card code</p>
              <p className="mt-2 font-mono text-3xl font-bold tracking-wider text-[#183a23]">{code}</p>
              {qr && <img className="mx-auto mt-4 h-52 w-52" src={qr} alt="Gift card QR code" />}
              <p className="mt-3 text-sm text-[#3d4a41]">Show this code or QR to staff at the yard.</p>
            </div>
          )}
        </>
      )}
      {state === "error" && (
        <p className="mt-3 text-[#6f2430]" role="alert">
          We could not confirm this payment yet. If you were charged, the gift card email will still arrive. You can also call the yard.
        </p>
      )}
      <Link href="/giftcard/balance" className="mt-6 inline-flex h-12 items-center rounded-full bg-[#183a23] px-5 font-semibold text-white">Check a balance</Link>
    </div>
  );
}
