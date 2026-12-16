import { useEffect, useState } from "react";
import { useRoute } from "wouter";
import SEO from "@/components/layout/SEO";
import { formatGiftCardCode, giftCardQrPayload, normalizeGiftCardCode } from "@shared/giftCardProgram.js";

export default function GiftCardCode() {
  const [, params] = useRoute<{ code: string }>("/giftcard/c/:code");
  const digits = normalizeGiftCardCode(params?.code || "");
  const code = digits ? formatGiftCardCode(digits) : "";
  const [qr, setQr] = useState("");

  useEffect(() => {
    const payload = giftCardQrPayload(digits || "");
    if (!payload) {
      setQr("");
      return undefined;
    }
    let cancelled = false;
    import("qrcode")
      .then((mod) => {
        const toDataURL = (mod as { default: { toDataURL: (text: string, opts: object) => Promise<string> } }).default.toDataURL;
        return toDataURL(payload, { margin: 1, width: 440, errorCorrectionLevel: "M" });
      })
      .then((url) => {
        if (!cancelled) setQr(url);
      })
      .catch(() => {
        if (!cancelled) setQr("");
      });
    return () => {
      cancelled = true;
    };
  }, [digits]);

  return (
    <div className="mx-auto max-w-lg px-4 py-12 text-center">
      <SEO title="Gift card" robots="noindex, nofollow" canonical="https://www.organicsoilwholesale.com/giftcard" />
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8f7000]">Soil Seed & Water</p>
      <h1 className="mt-3 font-heading text-4xl font-extrabold text-[#183a23]">Show this to staff</h1>
      {code ? (
        <>
          <p className="mt-6 font-mono text-4xl font-bold tracking-wider text-[#183a23]">{code}</p>
          {qr ? (
            <img className="mx-auto mt-6 h-52 w-52 rounded-2xl bg-white p-3 shadow-sm" src={qr} width={208} height={208} alt="Gift card QR code" />
          ) : (
            <div className="mx-auto mt-6 h-52 w-52 animate-pulse rounded-2xl bg-[#f6f1e7]" aria-hidden="true" />
          )}
          <p className="mt-4 text-[#3d4a41]">Hand the phone to someone at the yard. They can scan the code or type it.</p>
        </>
      ) : (
        <p className="mt-6 text-[#6f2430]">This gift card link is not valid.</p>
      )}
    </div>
  );
}
