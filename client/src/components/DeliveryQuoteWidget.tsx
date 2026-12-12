import { useState, useCallback, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Loader2, Truck, AlertCircle, CheckCircle2, Clock } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import { isSingleLiftGateLoad } from "@shared/deliveryArizona.js";
import { deliveryQuantity } from "@shared/deliveryPricing.js";
import { deliveryQuoteKey } from "@shared/deliveryQuoteBinding.js";

/** Server response from POST /api/quote/trucking */
export interface TruckingQuote {
  pricingVersion?: string;
  truck: "dump_truck" | "walking_floor" | "flatbed_moffett" | "hot_shot" | "lift_gate";
  truckLabel: string;
  rateSource?: "table" | "estimated";
  loads?: Array<{ label: string; loadCount: number; costCents: number }>;
  originYard: "phoenix" | "congress";
  originLabel: string;
  milesRoundTrip: number | null;
  hoursRoundTrip: number | null;
  accessModifier: number;
  costCents: number;
  costDollars: number;
  split?: string | null;
  breakdown: {
    milesOneWay: number | null;
    hoursOneWay: number | null;
    capacityLabel: string;
    loadCount?: number;
    destinationCity?: string | null;
    destinationState?: string | null;
  };
}

interface DeliveryQuoteWidgetProps {
  /** Cart items used to pick the right truck. Pass [{sizeOption, quantity}] */
  items: Array<{ productId?: number; sizeOption: string; quantity: number; unit?: string; productName?: string }>;
  /** Merchandise subtotal after product discounts, before tax. */
  productSubtotal?: number;
  includesCart?: boolean;
  /** Keep the reviewed layout stable but pause checkout until the recheck completes. */
  onRecheck?: () => void;
  /** Initial ZIP — pre-fill from saved customer profile if available */
  initialZip?: string;
  /** Recheck a carried ZIP once against the current checkout cart. */
  refreshOnMount?: boolean;
  /** Optional quote carried over from product-page estimate */
  initialQuote?: TruckingQuote | null;
  initialRoughAccess?: boolean;
  initialSemiAccess?: boolean;
  /** Shorter checkbox copy for tight product buy boxes */
  compact?: boolean;
  /**
   * Called every time we have a fresh quote OR the user clears it.
   * - `roughAccess`: hard-to-reach / off-pavement site flag (drives the +20% pricing modifier server-side)
   * - `semiAccess`: customer confirms they have enough space for a semi-truck.
   *   Defaults TRUE. If false, ops needs to call before dispatch.
   */
  onQuote: (
    quote: TruckingQuote | null,
    ctx: { zip: string; roughAccess: boolean; semiAccess: boolean },
  ) => void;
  /** Fires only when the customer taps Get price (not on checkbox re-price). */
  onGetPriceSuccess?: (quote: TruckingQuote, ctx: { zip: string; roughAccess: boolean; semiAccess: boolean }) => void;
  /** Optional className for outer wrapper */
  className?: string;
}

const fmt$ = (n: number) =>
  n.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });

// A successful HTTP response should never enable checkout with a missing
// price, inconsistent dollars/cents, or an incomplete load breakdown.
function validDeliveryPrice(data: TruckingQuote | null): data is TruckingQuote {
  if (!data?.breakdown || !data.truckLabel || typeof data.truckLabel !== "string") return false;
  if (!Number.isSafeInteger(data.costCents) || data.costCents < 0 || data.costDollars !== data.costCents / 100) return false;
  if (data.loads == null) return true;
  if (!Array.isArray(data.loads) || !data.loads.length) return false;
  let total = 0;
  for (const load of data.loads) {
    if (!load || typeof load.label !== "string" || !Number.isSafeInteger(load.loadCount) || load.loadCount < 1 ||
        !Number.isSafeInteger(load.costCents) || load.costCents < 0) return false;
    total += load.costCents;
  }
  return total === data.costCents;
}

export function DeliveryLoadBreakdown({ quote }: { quote: TruckingQuote }) {
  if (!quote.loads?.length) return <p>{quote.truckLabel}</p>;
  const split = quote.loads.length > 1;
  return (
    <ul className="space-y-1 text-sm text-stone-700">
      {quote.loads.map((load) => (
        <li key={load.label} className="flex flex-wrap justify-between gap-x-2">
          <span>
            {load.label}
            {load.loadCount > 1 && (
              <span className="whitespace-nowrap"> · {load.loadCount} × {fmt$(load.costCents / 100 / load.loadCount)}</span>
            )}
          </span>
          {split && <span className="font-medium tabular-nums">{fmt$(load.costCents / 100)}</span>}
        </li>
      ))}
    </ul>
  );
}

export function DeliveryQuoteWidget({
  items,
  productSubtotal,
  includesCart = false,
  onRecheck,
  initialZip = "",
  refreshOnMount = false,
  initialQuote = null,
  initialRoughAccess = false,
  initialSemiAccess = true,
  compact = false,
  onQuote,
  onGetPriceSuccess,
  className,
}: DeliveryQuoteWidgetProps) {
  const [zip, setZip] = useState(initialZip);
  const [roughAccess, setRoughAccess] = useState(initialRoughAccess);
  // Pre-checked: assume customers have semi-truck access. If they uncheck it,
  // that's the operational red flag we need to know about before dispatching.
  const [semiAccess, setSemiAccess] = useState(initialSemiAccess);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quote, setQuote] = useState<TruckingQuote | null>(initialQuote);
  const [confirmation, setConfirmation] = useState("");
  const resultRef = useRef<HTMLDivElement>(null);
  const pending = useRef<AbortController | null>(null);
  const requestVersion = useRef(0);
  const quotedQuantity = deliveryQuantity(items);
  const dumpOnly = items.length > 0 && items.every(item => /dump truck/i.test(item.sizeOption));
  const accessTruck = isSingleLiftGateLoad(items) ? "liftgate truck" : dumpOnly ? "dump truck" : "semi";
  const deliveredTotal = quote && typeof productSubtotal === "number" ? productSubtotal + quote.costDollars : null;
  const itemsKey = deliveryQuoteKey({ items });
  const latestItemsKey = useRef(itemsKey);
  latestItemsKey.current = itemsKey;
  useEffect(() => () => {
    requestVersion.current += 1;
    pending.current?.abort();
  }, []);

  const invalidateQuote = (currentZip: string, currentRough: boolean, currentSemi: boolean) => {
    requestVersion.current += 1;
    pending.current?.abort();
    setConfirmation("");
    setLoading(false);
    setQuote(null);
    setError(null);
    onQuote(null, { zip: currentZip, roughAccess: currentRough, semiAccess: currentSemi });
  };

  const fetchQuote = useCallback(
    async (
      currentZip: string,
      currentRough: boolean,
      currentSemi: boolean,
    ): Promise<TruckingQuote | null> => {
      const version = ++requestVersion.current;
      const isCurrent = () => version === requestVersion.current && itemsKey === latestItemsKey.current;
      const cleanZip = (currentZip || "").trim();
      if (!/^\d{5}$/.test(cleanZip)) {
        setError("Enter a 5-digit ZIP");
        setQuote(null);
        onQuote(null, { zip: cleanZip, roughAccess: currentRough, semiAccess: currentSemi });
        trackEvent("Delivery Quote Failed", {
          reason: "invalid_zip",
          item_count: items.length,
          rough_access: currentRough,
          semi_access: currentSemi,
        });
        return null;
      }
      if (items.length === 0) {
        setError("Add a product first");
        trackEvent("Delivery Quote Failed", {
          reason: "empty_cart",
          item_count: 0,
          rough_access: currentRough,
          semi_access: currentSemi,
        });
        return null;
      }
      pending.current?.abort();
      const controller = new AbortController();
      pending.current = controller;
      const timeout = window.setTimeout(() => controller.abort(), 12000);
      setConfirmation("");
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/quote/trucking", {
          method: "POST",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items, zip: cleanZip, roughAccess: currentRough }),
        });
        const data = await res.json().catch(() => null);
        if (!isCurrent()) return null;
        if (!res.ok) throw new Error(typeof data?.error === "string" ? data.error : "Couldn’t check delivery. Please try again.");
        if (!validDeliveryPrice(data)) {
          throw new Error("Couldn’t verify this price. Please try again.");
        }
        setQuote(data);
        onQuote(data, { zip: cleanZip, roughAccess: currentRough, semiAccess: currentSemi });
        trackEvent("Delivery Quote Created", {
          truck: data.truck,
          origin_yard: data.originYard,
          miles_round_trip: data.milesRoundTrip,
          cost_dollars: data.costDollars,
          item_count: items.length,
          rough_access: currentRough,
          semi_access: currentSemi,
        });
        return data as TruckingQuote;
      } catch (err) {
        if (!isCurrent()) return null;
        const msg = controller.signal.aborted ? "Price check timed out. Please try again."
          : err instanceof TypeError ? "Check your connection and try again."
          : err instanceof Error ? err.message : "Could not price delivery";
        setError(msg);
        setQuote(null);
        onQuote(null, { zip: cleanZip, roughAccess: currentRough, semiAccess: currentSemi });
        trackEvent("Delivery Quote Failed", {
          reason: msg.slice(0, 80),
          item_count: items.length,
          rough_access: currentRough,
          semi_access: currentSemi,
        });
        return null;
      } finally {
        window.clearTimeout(timeout);
        if (pending.current === controller) pending.current = null;
        if (isCurrent()) setLoading(false);
      }
    },
    [items, itemsKey, onQuote]
  );

  useEffect(() => {
    // Later ZIP edits use the normal Get price action. The version guard above
    // discards the result if the shopper edits the ZIP or leaves the step.
    if (!refreshOnMount || initialQuote || !/^\d{5}$/.test(initialZip)) return;
    void fetchQuote(initialZip, initialRoughAccess, initialSemiAccess);
    // The checkout widget is keyed by the full cart, not each input edit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGetPrice = async () => {
    if (loading || (pending.current && !pending.current.signal.aborted)) return;
    if (quote) {
      if (onRecheck) onRecheck();
      else onQuote(null, { zip, roughAccess, semiAccess });
    }
    const request = fetchQuote(zip, roughAccess, semiAccess);
    const version = requestVersion.current;
    const next = await request;
    if (version !== requestVersion.current || itemsKey !== latestItemsKey.current) return;
    if (next) {
      setConfirmation(!quote ? "Price checked" : quote.costCents === next.costCents ? "Price unchanged" : "Price updated");
      onGetPriceSuccess?.(next, { zip: zip.trim(), roughAccess, semiAccess });
    }
    // Only a deliberate check should move the page, never the automatic
    // recalculation after a size, quantity, or access change.
    requestAnimationFrame(() => {
      const result = resultRef.current;
      if (!result || version !== requestVersion.current) return;
      const rect = result.getBoundingClientRect();
      if (rect.bottom > (window.visualViewport?.height ?? window.innerHeight) || rect.top < 80) {
        result.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
      }
    });
  };

  const handleRoughToggle = (checked: boolean) => {
    setRoughAccess(checked);
    invalidateQuote(zip, checked, semiAccess);
    // If we already have a quote for this ZIP, re-fetch with the new modifier
    if (quote || loading) void fetchQuote(zip, checked, semiAccess);
  };

  const handleSemiToggle = (checked: boolean) => {
    setSemiAccess(checked);
    invalidateQuote(zip, roughAccess, checked);
    if (quote || loading) void fetchQuote(zip, roughAccess, checked);
  };

  // Allow Enter in the ZIP field to fetch a quote without bubbling up to the
  // parent <form> (the widget is embedded inside Checkout's main form).
  const handleZipKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleGetPrice();
    }
  };

  return (
    <div className={className}>
      <div className="space-y-3">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-1">
            <Label htmlFor="delivery-zip" className="text-xs font-semibold uppercase tracking-wider text-stone-600">
              Delivery ZIP <span className="text-red-500">*</span>
            </Label>
            <span role="status" aria-atomic="true" className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800">
              {loading ? "Checking price…" : confirmation && quote && (
                <>
                  <CheckCircle2 aria-hidden className="size-4" />
                  {confirmation}
                  <span className="sr-only">Delivery to {zip} is {fmt$(quote.costDollars)}.</span>
                </>
              )}
            </span>
          </div>
          <div className="mt-1 flex gap-2">
            <Input
              id="delivery-zip"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={5}
              value={zip}
              onChange={(e) => {
                const nextZip = e.target.value.replace(/\D/g, "").slice(0, 5);
                setZip(nextZip);
                invalidateQuote(nextZip, roughAccess, semiAccess);
              }}
              onKeyDown={handleZipKeyDown}
              placeholder="85308"
              className="min-w-0 flex-1 h-11 text-base"
              autoComplete="postal-code"
            />
            <Button
              type="button"
              onClick={handleGetPrice}
              disabled={loading}
              aria-label="Get price"
              className="h-11 w-24 shrink-0 bg-[#286044] px-3 font-semibold text-white hover:bg-[#203c29] hover:text-white"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Get price"}
            </Button>
          </div>
        </div>

        {/* Pre-checked positive question: we assume semi access by default.
            Customer un-ticking it is the operational flag we need. */}
        <label className="flex items-start gap-2 cursor-pointer text-sm text-stone-700">
          <input
            type="checkbox"
            checked={semiAccess}
            onChange={(e) => handleSemiToggle(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-stone-300"
          />
          <span className="leading-snug">
            {compact
              ? `Site has room for a ${accessTruck} to unload`
              : `I have enough space at my site for a ${accessTruck} to deliver and unload.`}
            {!compact && (
              <span className="mt-0.5 block text-[11px] text-stone-500">
                Uncheck if you're not sure — we'll call you to confirm before we dispatch.
              </span>
            )}
          </span>
        </label>

        {!semiAccess && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[12px] text-amber-900">
            {compact
              ? "We'll call to confirm access before dispatch."
              : "Got it. We'll call you before scheduling to confirm access and figure out the best way in."}
          </div>
        )}

        {/* Soft, no-price-anchor wording — customers were avoiding the box when
            it was labeled "(+20%)". The pricing modifier still applies server-side
            and shows up in the refreshed quote. */}
        <label className="flex items-start gap-2 cursor-pointer text-sm text-stone-700">
          <input
            type="checkbox"
            checked={roughAccess}
            onChange={(e) => handleRoughToggle(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-stone-300"
          />
          <span className="leading-snug">
            {compact ? "Hard to reach / off-pavement site" : "My site is hard to reach or off-pavement."}
            {!compact && (
              <span className="mt-0.5 block text-[11px] text-stone-500">
                Narrow driveway, dirt road, steep grade, or no truck turnaround.
              </span>
            )}
          </span>
        </label>
      </div>

      {error && (
        <div ref={resultRef} role="alert" className="mt-3 flex scroll-mt-24 items-start gap-2 rounded-lg bg-red-50 border border-red-200 px-3 py-2.5 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {quote && !error && (
        <div ref={resultRef} aria-busy={loading} className="mt-3 scroll-mb-20 scroll-mt-24 rounded-xl border border-[#bed5c2] bg-[#f6faf5] p-3 sm:p-4">
          {deliveredTotal !== null && (
            <div className="mb-2 border-b border-[#d5e2d6] pb-2">
              <p className="flex flex-wrap items-center justify-between gap-x-3 font-bold text-[#203c29]">
                <span>{quote.rateSource === "estimated" ? "Estimated delivery" : "Delivery"} to {zip}</span>
                <span className="text-lg tabular-nums">{fmt$(quote.costDollars)}</span>
              </p>
              <DeliveryLoadBreakdown quote={quote} />
              {roughAccess && <p className="text-xs text-stone-600">Includes the 20% site access surcharge.</p>}
            </div>
          )}
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-2">
              <Truck className="mt-0.5 h-5 w-5 shrink-0 text-[#264027]" />
              <div className="min-w-0">
                <p className="text-sm font-bold text-stone-900">
                  {deliveredTotal === null ? "Delivery estimate" : includesCart ? "Cart total with delivery" : "Your delivered total"}{" "}
                  <span className="text-[#264027]">{fmt$(deliveredTotal ?? quote.costDollars)}</span>
                  <span className="ml-1 text-xs font-normal text-stone-600">+ tax</span>
                </p>
                <p className="mt-0.5 text-xs text-stone-600">
                  {deliveredTotal === null && quote.truckLabel + " · "}Congress, AZ →{" "}
                  {quote.breakdown.destinationCity ?? `ZIP ${zip}`}
                  {quote.breakdown.destinationState ? `, ${quote.breakdown.destinationState}` : ""}
                </p>
                {deliveredTotal !== null && quotedQuantity && (
                  <p className="mt-1 text-sm font-semibold text-[#264027]">
                    {(deliveredTotal / quotedQuantity.amount).toLocaleString("en-US", { style: "currency", currency: "USD" })} per {quotedQuantity.unit}, delivered
                  </p>
                )}
                {deliveredTotal !== null && (
                  <p className="mt-1 text-xs text-stone-600">
                    Products {fmt$(productSubtotal!)} + delivery {fmt$(quote.costDollars)}
                  </p>
                )}
                {quote.rateSource === "estimated" && (
                  <p className="mt-1 text-xs text-stone-600">Delivery estimated from the destination ZIP.</p>
                )}
                {deliveredTotal === null && quote.loads && quote.loads.length > 1 && (
                  <ul className="mt-1 text-xs text-stone-600">
                    {quote.loads.map((load) => (
                      <li key={load.label}>{load.label} × {load.loadCount}: {fmt$(load.costCents / 100)}</li>
                    ))}
                  </ul>
                )}
                {quote.breakdown.loadCount && quote.breakdown.loadCount > 1 ? (
                  <p className="text-xs font-semibold text-[#264027]">
                    {quote.breakdown.loadCount} delivery loads included
                  </p>
                ) : null}
              </div>
            </div>
          </div>
          <p className="mt-2.5 flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-900">
            <Clock className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
            Request delivery in 1–3 business days. We confirm the schedule.
          </p>
          {quote.split === "mixed" && (
            <p className="mt-2 flex items-start gap-1.5 text-[11px] text-stone-600">
              <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-700" />
              Your order needs different trucks. All loads are included. We&apos;ll confirm before dispatch.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default DeliveryQuoteWidget;
