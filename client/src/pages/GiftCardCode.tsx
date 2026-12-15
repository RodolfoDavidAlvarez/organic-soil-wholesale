import { useRoute } from "wouter";
import SEO from "@/components/layout/SEO";

function formatted(raw: string) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length !== 9) return "";
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
}

export default function GiftCardCode() {
  const [, params] = useRoute<{ code: string }>("/giftcard/c/:code");
  const code = formatted(params?.code || "");
  return (
    <div className="mx-auto max-w-lg px-4 py-12 text-center">
      <SEO title="Gift card" robots="noindex, nofollow" canonical="https://www.organicsoilwholesale.com/giftcard" />
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#8f7000]">Soil Seed & Water</p>
      <h1 className="mt-3 font-heading text-4xl font-extrabold text-[#183a23]">Show this to staff</h1>
      {code ? (
        <p className="mt-6 font-mono text-4xl font-bold tracking-wider text-[#183a23]">{code}</p>
      ) : (
        <p className="mt-6 text-[#6f2430]">This gift card link is not valid.</p>
      )}
      <p className="mt-4 text-[#3d4a41]">Hand the phone to someone at the yard. They can scan or type the code. Balance stays with staff.</p>
    </div>
  );
}
