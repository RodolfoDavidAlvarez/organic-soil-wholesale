import { useState } from "react";
import { useLocation } from "wouter";
import { ArrowRight, Check, Minus, Plus } from "lucide-react";
import { DeliveryQuoteWidget } from "@/components/DeliveryQuoteWidget";
import { SampleLink } from "@/components/SampleLink";
import { useQuoteCart, type CartItem } from "@/contexts/QuoteCartContext";
import { stockForLine, useInventoryStock } from "@/hooks/useInventoryStock";
import {
  loadDeliveryDraft,
  saveDeliveryDraft,
  type DeliveryDraft,
} from "@/lib/deliveryDraft";
import { fullLoadDiscountAmount } from "@/lib/flatbedSpots";
import { trackEvent } from "@/lib/analytics";
import {
  CUSTOMER_SUPPORT_PHONE_DISPLAY,
  CUSTOMER_SUPPORT_PHONE_TEL,
} from "@/config/contact";
import { growerFormats } from "@shared/growerFormats.js";
import { deliveryQuoteKey } from "@shared/deliveryQuoteBinding.js";
import { isSingleLiftGateLoad } from "@shared/deliveryArizona.js";

const products = {
  1000: { slug: "simons-gold", event: "Dairy Compost" },
  1001: { slug: "mikeys-worm-poop", event: "Castings" },
  3000: { slug: "natures-blanket-premium", event: "Mulch" },
};
const money = (amount: number) =>
  amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
  });
type QuoteDraft = Omit<DeliveryDraft, "updatedAt"> & {
  cartKey: string;
  rechecking?: boolean;
};

export function BulkOrderPanel({
  productId,
  imageUrl,
}: {
  productId: keyof typeof products;
  imageUrl: string;
}) {
  const { slug, event } = products[productId];
  const options = growerFormats(productId);
  const [index, select] = useState(0);
  const [addition, setAddition] = useState<{
    key: string;
    count: number;
  } | null>(null);
  const [draft, update] = useState<QuoteDraft | null>(null);
  const [saved, remember] = useState(() => {
    const last = loadDeliveryDraft();
    return {
      zip: last?.zip ?? "",
      roughAccess: last?.roughAccess ?? false,
      semiAccess: last?.semiAccess ?? true,
    };
  });
  const { items, addItem, openDrawer } = useQuoteCart();
  const { data: stock } = useInventoryStock([productId]);
  const [, navigate] = useLocation();
  const { format, price, label, volume, image } = options[index];
  const inventory = stockForLine(stock, price);
  const sameLine = (line: CartItem) =>
    line.productId === productId && line.format === format;
  // addItem merges a matching product and size even if it began as a quote.
  const inCart = items.filter((item) => item.mode === "pay" || sameLine(item));
  const matching = inCart.find(sameLine);
  const existing = matching?.quantity ?? 0;
  const alreadyInCart = matching?.mode === "pay" && existing > 0;
  // A return visit quotes the existing load. Only checkout adds the requested extra units.
  const quantityKey = JSON.stringify([
    productId,
    format,
    existing,
    matching?.mode,
  ]);
  const minimum = alreadyInCart ? 0 : 1;
  const quantity = addition?.key === quantityKey ? addition.count : minimum;
  const totalUnits = existing + quantity;
  const remaining = inventory
    ? Math.max(0, inventory.available - existing)
    : Infinity;
  const canAdd = !inventory || totalUnits <= inventory.available;
  const next: CartItem = {
    ...price,
    productSlug: slug,
    quantity,
    mode: "pay",
    imageUrl,
    sizeImage: image,
  };
  // Preview the same merged merchandise and load as checkout, even on a return visit.
  const otherLines = inCart.filter((item) => !sameLine(item));
  const cart =
    quantity === 0
      ? inCart
      : [...otherLines, { ...next, quantity: totalUnits }];
  const hasOtherItems = inCart.length > 0;
  const subtotal =
    cart.reduce((n, i) => n + i.quantity * i.unitPrice, 0) -
    fullLoadDiscountAmount(cart);
  const quoteItems = cart.map(
    ({ productId, format, quantity, unit, productName }) => ({
      productId,
      sizeOption: format,
      quantity,
      unit,
      productName,
    }),
  );
  const cartKey = deliveryQuoteKey({ items: quoteItems });
  const quoted = canAdd && draft?.quote && draft.cartKey === cartKey;
  const pallet = volume === "Pallets";
  const unit = pallet ? "pallet" : label === "Tote" ? "tote" : "load";
  const unitCount = (count: number, more = false) =>
    count + (more ? " more " : " ") + unit + (count === 1 ? "" : "s");
  const details = {
    product_id: productId,
    format,
    quantity: totalUnits,
    existing_cart: hasOtherItems,
  };
  function checkout() {
    if (!quoted || !draft || draft.rechecking) return;
    const { cartKey: _, rechecking: _rechecking, ...delivery } = draft;
    saveDeliveryDraft(delivery);
    try {
      sessionStorage.setItem("osw-preferred-fulfillment", "delivery");
    } catch {}
    if (quantity > 0) addItem(next);
    trackEvent(event + " Checkout", details);
    navigate("/checkout");
  }
  function changeQuantity(n: number) {
    update(null);
    setAddition({ key: quantityKey, count: n });
    trackEvent(event + " Quantity", { ...details, quantity: existing + n });
  }

  return (
    <div
      id="bulk-order"
      data-quoted={quoted ? (hasOtherItems ? "cart" : "single") : undefined}
      data-has-cart={hasOtherItems || undefined}
      className="min-w-0 scroll-mt-24 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm md:p-5 xl:p-6"
    >
      <h2 className="text-xl font-bold">Get your delivered price</h2>
      <p className="mt-1 text-sm text-stone-600">
        Choose a size. Prices below exclude delivery and tax.
      </p>
      <div
        role="group"
        aria-label="Order size"
        className="my-4 grid grid-cols-2 gap-2.5"
      >
        {options.map((option, i) => (
          <button
            type="button"
            key={option.format}
            aria-pressed={i === index}
            className="relative flex min-w-0 flex-col rounded-xl border border-stone-300 p-2.5 text-left text-sm transition-colors hover:border-[#264027] aria-pressed:border-[#264027] aria-pressed:bg-[#f0f6ec] aria-pressed:ring-1 aria-pressed:ring-[#264027] sm:grid sm:grid-cols-[3.5rem_minmax(0,1fr)] sm:content-center sm:gap-x-2 sm:p-3 xl:grid-cols-[4rem_minmax(0,1fr)]"
            onClick={() => {
              if (i === index) return;
              select(i);
              setAddition(null);
              update(null);
              trackEvent(
                event + (productId === 1000 ? " Load Selected" : " Format"),
                { format: option.format },
              );
            }}
          >
            <img
              src={option.image}
              alt=""
              className="mb-1 h-14 w-full rounded-md object-contain mix-blend-multiply sm:row-span-4 sm:mb-0 sm:h-16 sm:self-center xl:h-20"
            />
            {i === index && (
              <span className="absolute right-1.5 top-1.5 rounded-full bg-[#203c29] p-1 text-white">
                <Check size={14} aria-hidden />
              </span>
            )}
            <strong className="text-sm leading-5 sm:pr-3 xl:text-[15px]">
              {option.label}
            </strong>
            <span className="text-xs leading-5 text-stone-600">
              {option.detail}
            </span>
            <span className="mt-auto text-lg font-bold tabular-nums">
              {money(option.price.unitPrice)}
            </span>
            {productId === 1000 && (
              <span className="text-xs">
                {money(
                  option.price.unitPrice /
                    (option.label === "Dump truck" ? 6 : 24),
                )}
                /ton
              </span>
            )}
          </button>
        ))}
      </div>
      {(pallet || unit === "tote" || alreadyInCart) && (
        <div className="mb-3">
          {alreadyInCart && (
            <div className="mb-2 flex items-center justify-between gap-2 rounded-lg bg-[#f8f5ec] px-3 text-sm">
              <span>
                <strong>{unitCount(existing)} in your cart</strong>
                {quantity > 0
                  ? " + " + quantity + " more"
                  : " · Tap + for more"}
              </span>
              <button
                type="button"
                className="min-h-11 shrink-0 font-semibold underline underline-offset-4"
                onClick={openDrawer}
              >
                View cart
              </button>
            </div>
          )}
          <div className="flex items-center justify-between gap-1">
            <div>
              <strong>
                {unitCount(totalUnits)}
                {alreadyInCart ? " total" : ""}
                {pallet && " · " + totalUnits * price.unitsPerPallet + " bags"}
              </strong>
              <p className="text-sm text-stone-600">
                {money(totalUnits * price.unitPrice)} before delivery
              </p>
            </div>
            <div className="flex items-center rounded-lg border border-stone-300">
              <button
                type="button"
                className="grid size-11 place-items-center disabled:opacity-40"
                aria-label={"Remove a " + unit}
                disabled={quantity <= minimum}
                onClick={() => changeQuantity(quantity - 1)}
              >
                <Minus size={16} />
              </button>
              <output className="min-w-5 text-center font-semibold">
                {totalUnits}
              </output>
              <button
                type="button"
                className="grid size-11 place-items-center disabled:opacity-40"
                aria-label={"Add a " + unit}
                disabled={quantity >= remaining}
                onClick={() => changeQuantity(quantity + 1)}
              >
                <Plus size={16} />
              </button>
            </div>
          </div>
          {unit !== "load" && canAdd && (
            <p className="mt-2 text-sm font-semibold">
              {isSingleLiftGateLoad(quoteItems)
                ? "One " + unit + " alone qualifies for liftgate delivery."
                : "This order includes flatbed delivery."}
            </p>
          )}
          {pallet && inventory && remaining === quantity && (
            <p className="mt-1 text-xs text-stone-600">
              For more pallets, call to confirm availability.
            </p>
          )}
        </div>
      )}
      {otherLines.length > 0 && (
        <div className="mb-3 flex items-center justify-between gap-3 rounded-lg bg-[#f8f5ec] px-3 py-2 text-sm">
          <div>
            <p className="font-semibold">Also included from your cart</p>
            <p className="text-stone-700">
              {otherLines[0].quantity} × {otherLines[0].productName} ·{" "}
              {otherLines[0].format}
              {otherLines.length > 1 && ` + ${otherLines.length - 1} more`}
            </p>
          </div>
          {!alreadyInCart && (
            <button
              type="button"
              className="min-h-11 shrink-0 font-semibold underline underline-offset-4"
              onClick={openDrawer}
            >
              View cart
            </button>
          )}
        </div>
      )}
      {canAdd ? (
        <DeliveryQuoteWidget
          compact
          includesCart={hasOtherItems}
          key={cartKey}
          refreshOnMount
          initialZip={saved.zip}
          initialSemiAccess={saved.semiAccess}
          initialRoughAccess={saved.roughAccess}
          items={quoteItems}
          productSubtotal={subtotal}
          onRecheck={() =>
            update((current) => current && { ...current, rechecking: true })
          }
          onQuote={(quote, ctx) => {
            remember(ctx);
            update(
              quote
                ? {
                    ...ctx,
                    cartKey,
                    quote,
                    city: quote.breakdown.destinationCity,
                    state: quote.breakdown.destinationState,
                  }
                : null,
            );
          }}
          onGetPriceSuccess={(quote) =>
            trackEvent(event + " Quote", { ...details, truck: quote.truck })
          }
        />
      ) : (
        <p className="rounded-lg bg-stone-100 p-3">
          This quantity is unavailable online. Choose another size or call to
          confirm availability.
        </p>
      )}
      {quoted && (
        <button
          type="button"
          onClick={checkout}
          disabled={draft?.rechecking}
          className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#203c29] px-2 font-bold text-white disabled:opacity-60"
        >
          {quantity === 0
            ? "Check out with current cart"
            : "Add " + unitCount(quantity, alreadyInCart) + " and check out"}
          <ArrowRight size={17} aria-hidden />
        </button>
      )}
      <div className="mt-4 grid items-center gap-x-5 gap-y-1 border-t pt-4 min-[380px]:grid-cols-[1.45fr_1fr]">
        <SampleLink
          productId={productId}
          volume={volume}
          source={slug + "-bulk"}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#8ca98b] bg-[#f3f7ef] px-2 text-sm font-bold text-[#203c29] transition-colors hover:border-[#203c29] hover:bg-[#e4efdd] focus-visible:ring-2 focus-visible:ring-[#203c29]"
        />
        <a
          href={"/products/" + slug}
          className="inline-flex min-h-11 items-center justify-center text-sm font-semibold underline underline-offset-4"
          onClick={() => trackEvent(event + " Bags", details)}
        >
          Shop single bags
        </a>
      </div>
      <a
        className="mt-1 flex min-h-11 flex-wrap items-center justify-center gap-1 text-sm"
        href={CUSTOMER_SUPPORT_PHONE_TEL}
        data-official-support-phone="true"
        onClick={() => trackEvent(event + " Call", details)}
      >
        Need help with a load?{" "}
        <span className="font-semibold underline underline-offset-4">
          {CUSTOMER_SUPPORT_PHONE_DISPLAY}
        </span>
      </a>
    </div>
  );
}
