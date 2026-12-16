import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type GiftCardOffer = {
  salesOpen: boolean;
  theme: "prelaunch" | "christmas" | "new_year" | "evergreen" | "show" | "closed";
  phase: string;
  displayPhase: string;
  promoActive: boolean;
  minCents: number;
  maxCents: number;
  capCents: number;
  stepCents: number;
  quickPicksCents: number[];
  sampleFaceCents: number;
  samplePayCents: number;
  offerEndsLabel: string | null;
  eyebrow: string;
  headline: string;
  offerTitle: string;
  savingsLabel: string | null;
  endsLabel: string | null;
  lede: string;
  buttonLabel: string;
  banner: { title: string; body: string } | null;
  artTheme: string;
  previewControls: boolean;
  previewActive: boolean;
  previewKey: string | null;
  pricingFollowsPreview: boolean;
  pricingNote: string | null;
  checkoutEnabled?: boolean;
  checkoutNotice?: string | null;
  reps: { slug: string; name: string }[];
  phoneDisplay: string;
  phoneTel: string;
  yard: string;
  ogImage: string;
};

type GiftCardOfferContextValue = {
  offer: GiftCardOffer | null;
  status: "loading" | "ready" | "error";
  refresh: () => void;
  setPreview: (key: string | null) => void;
};

const GiftCardOfferContext = createContext<GiftCardOfferContextValue | null>(null);
const COOKIE = "osw_gc_preview";

function readQueryPreview() {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get("gc_preview") || "";
}

export function GiftCardOfferProvider({ children }: { children: ReactNode }) {
  const [offer, setOffer] = useState<GiftCardOffer | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [tick, setTick] = useState(0);
  const refresh = useCallback(() => setTick((value) => value + 1), []);

  useEffect(() => {
    let cancelled = false;
    const key = readQueryPreview();
    const headers: Record<string, string> = {};
    try {
      const token = window.localStorage.getItem("adminToken");
      if (token) headers.Authorization = `Bearer ${token}`;
    } catch { /* A public visitor simply loads the live offer. */ }
    const query = key ? `?gc_preview=${encodeURIComponent(key)}` : "";
    fetch(`/api/gift-cards/offer${query}`, { headers, credentials: "same-origin", cache: "no-store" })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("offer"))))
      .then((data: GiftCardOffer) => {
        if (cancelled) return;
        setOffer(data);
        setStatus("ready");
        if (data?.previewControls === false && key) {
          const url = new URL(window.location.href);
          url.searchParams.delete("gc_preview");
          window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
        }
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [tick]);

  const setPreview = useCallback((key: string | null) => {
    const url = new URL(window.location.href);
    if (!key) {
      document.cookie = `${COOKIE}=; Max-Age=0; Path=/; SameSite=Lax`;
      url.searchParams.delete("gc_preview");
    } else {
      document.cookie = `${COOKIE}=${encodeURIComponent(key)}; Max-Age=86400; Path=/; SameSite=Lax`;
      url.searchParams.set("gc_preview", key);
    }
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
    refresh();
  }, [refresh]);

  const value = useMemo(() => ({ offer, status, refresh, setPreview }), [offer, status, refresh, setPreview]);
  return <GiftCardOfferContext.Provider value={value}>{children}</GiftCardOfferContext.Provider>;
}

export function useGiftCardOffer() {
  const value = useContext(GiftCardOfferContext);
  if (!value) {
    return {
      offer: null,
      status: "error" as const,
      refresh: () => {},
      setPreview: () => {},
    };
  }
  return value;
}
