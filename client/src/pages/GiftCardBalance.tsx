import { FormEvent, useEffect, useState } from "react";
import SEO from "@/components/layout/SEO";
import { CUSTOMER_SUPPORT_PHONE_DISPLAY, CUSTOMER_SUPPORT_PHONE_TEL } from "@/config/contact";

function dollars(cents: number) {
  return (Math.round(cents) / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

export default function GiftCardBalance() {
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [lastName, setLastName] = useState("");
  const [qr, setQr] = useState("");
  const [formatted, setFormatted] = useState("");
  const [hadCodeQuery, setHadCodeQuery] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "found" | "error">("idle");
  const [message, setMessage] = useState("");
  const [balance, setBalance] = useState<number | null>(null);
  const [initial, setInitial] = useState<number | null>(null);
  const [cardStatus, setCardStatus] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get("code");
    if (!fromQuery) return;
    setCode(fromQuery);
    setHadCodeQuery(true);
    params.delete("code");
    const next = `${window.location.pathname}${params.toString() ? `?${params}` : ""}`;
    window.history.replaceState({}, "", next);
  }, []);

  const lookup = async (event?: FormEvent) => {
    event?.preventDefault();
    setStatus("loading");
    setMessage("");
    try {
      const response = await fetch("/api/gift-cards/balance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, email, lastName }),
      });
      const data = await response.json().catch(() => null);
      if (response.status === 429) {
        setStatus("error");
        setMessage(data?.error || "Too many balance checks. Please wait a few minutes or call us.");
        return;
      }
      if (!response.ok) {
        setStatus("error");
        setMessage(data?.error || "We could not find that gift card. Check the code and try again.");
        setBalance(null);
        return;
      }
      setBalance(data.balanceCents);
      setInitial(data.initialValueCents);
      setCardStatus(data.status);
      setQr(data.qrDataUrl || "");
      setFormatted(data.formattedCode || "");
      setStatus("found");
    } catch {
      setStatus("error");
      setMessage("We could not check that balance. Please try again.");
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <SEO
        title="Gift card balance"
        description="Check the remaining balance on a Soil Seed & Water gift card."
        canonical="https://www.organicsoilwholesale.com/giftcard/balance"
        robots={hadCodeQuery ? "noindex, nofollow" : undefined}
      />
      <h1 className="font-heading text-3xl font-extrabold text-[#183a23]">Check a balance</h1>
      <p className="mt-2 text-[#3d4a41]">Enter the 9-digit code and the buyer email or last name.</p>
      <form className="mt-6 space-y-3" onSubmit={lookup}>
        <label className="block text-sm font-semibold text-[#183a23]" htmlFor="gift-card-code">
          Gift card code
          <input
            id="gift-card-code"
            className="mt-1 h-12 w-full rounded-xl border border-[#183a23]/15 px-3 text-base uppercase tracking-wide"
            value={code}
            autoComplete="off"
            onChange={(event) => setCode(event.target.value)}
          />
        </label>
        <label className="block text-sm font-semibold text-[#183a23]" htmlFor="gift-card-email">
          Buyer email
          <input id="gift-card-email" type="email" className="mt-1 h-12 w-full rounded-xl border border-[#183a23]/15 px-3 text-base" value={email} autoComplete="email" onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label className="block text-sm font-semibold text-[#183a23]" htmlFor="gift-card-last">
          or buyer last name
          <input id="gift-card-last" className="mt-1 h-12 w-full rounded-xl border border-[#183a23]/15 px-3 text-base" value={lastName} autoComplete="family-name" onChange={(event) => setLastName(event.target.value)} />
        </label>
        <button type="submit" className="inline-flex h-12 w-full items-center justify-center rounded-full bg-[#183a23] font-semibold text-white" disabled={status === "loading" || code.replace(/\D/g, "").length !== 9 || (!email.trim() && !lastName.trim())}>
          {status === "loading" ? "Checking…" : "Check balance"}
        </button>
      </form>
      {status === "error" && <p role="alert" className="mt-4 text-sm text-[#6f2430]">{message}</p>}
      {status === "found" && balance != null && (
        <div className="mt-6 rounded-2xl bg-[#f6f1e7] p-5">
          <p className="text-sm uppercase tracking-[0.14em] text-[#8f7000]">Remaining balance</p>
          <p className="mt-1 text-4xl font-extrabold text-[#183a23]">{dollars(balance)}</p>
          {initial != null && <p className="mt-2 text-sm text-[#3d4a41]">Original value {dollars(initial)} · {cardStatus === "active" ? "Active" : "Unavailable"}</p>}
          {formatted && <p className="mt-3 font-mono text-xl font-bold tracking-wider">{formatted}</p>}
          {qr && <img className="mt-3 h-44 w-44" src={qr} alt="Gift card QR code" />}
        </div>
      )}
      <p className="mt-6 text-sm text-[#3d4a41]">Need help? Call <a className="font-semibold text-[#183a23]" href={CUSTOMER_SUPPORT_PHONE_TEL}>{CUSTOMER_SUPPORT_PHONE_DISPLAY}</a>.</p>
    </div>
  );
}
