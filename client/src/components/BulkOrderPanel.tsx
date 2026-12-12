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
type QuoteDraft = Omit<DeliveryDraft, "updatedAt"> & { cartKey: string };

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
  const [quantity, setQuantity] = useState(1);
  const [draft, update] = useState<QuoteDraft | null>(null);
  const [saved, remember] = useState(() => {
    const last = loadDeliveryDraft();
    return {
      zip: last?.zip ?? "",
      roughAccess: last?.roughAccess ?? false,
      semiAccess: last?.semiAccess ?? true,
    };
  });
  const { items, addItem } = useQuoteCart();
  const { data: stock } = useInventoryStock([productId]);
  const [, navigate] = useLocation();
  const { format, price, label, volume, image } = options[index];
  const inventory = stockForLine(stock, price);
  const sameLine = (line: CartItem) =>
    line.productId === productId && line.format === format;
  const existing = items.find(sameLine)?.quantity ?? 0;
  const remaining = inventory
    ? Math.max(0, inventory.available - existing)
    : Infinity;
  const canAdd = quantity <= remaining;
  const next: CartItem = {
    ...price,
    productSlug: slug,
    quantity,
    mode: "pay",
    imageUrl,
    sizeImage: image,
  };
  // Preview the same merged merchandise and load as checkout, even on a return visit.
  const cart = [
    ...items.filter((item) => item.mode === "pay" && !sameLine(item)),
    { ...next, quantity: quantity + existing },
  ];
  const hasOtherItems = existing > 0 || cart.length > 1;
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
  const details = {
    product_id: productId,
    format,
    quantity,
    existing_cart: hasOtherItems,
  };
  function checkout() {
    if (!quoted || !draft) return;
    const { cartKey: _, ...delivery } = draft;
    saveDeliveryDraft(delivery);
    try {
      sessionStorage.setItem("osw-preferred-fulfillment", "delivery");
    } catch {}
    addItem(next);
    trackEvent(event + " Checkout", details);
    navigate("/checkout");
  }
  function changeQuantity(n: number) {
    update(null);
    setQuantity(n);
    trackEvent(event + " Quantity", { ...details, quantity: n });
  }

  return (
    <div
      id="bulk-order"
      className="scroll-mt-24 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm md:p-6"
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
            className="relative flex flex-col rounded-xl border border-stone-300 p-2.5 text-left text-sm transition-colors hover:border-[#264027] aria-pressed:border-[#264027] aria-pressed:bg-[#f0f6ec] aria-pressed:ring-1 aria-pressed:ring-[#264027] sm:p-3"
            onClick={() => {
              if (i === index) return;
              select(i);
              setQuantity(1);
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
              className="mb-2 h-16 w-full rounded-md object-contain mix-blend-multiply sm:h-20"
            />
            {i === index && (
              <span className="absolute right-1.5 top-1.5 rounded-full bg-[#203c29] p-1 text-white">
                <Check size={14} aria-hidden />
              </span>
            )}
            <strong className="text-[15px]">{option.label}</strong>
            <span className="mb-1 text-xs leading-5 text-stone-600 sm:text-sm">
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
      {pallet && (
        <div className="mb-3">
          <div className="flex items-center justify-between gap-1">
            <div>
              <strong>
                {quantity === 1 ? "1 pallet" : quantity + " pallets"} ·{" "}
                {quantity * price.unitsPerPallet} bags
              </strong>
              <p className="text-sm text-stone-600">
                {money(quantity * price.unitPrice)} before delivery
              </p>
            </div>
            <div className="flex items-center rounded-lg border border-stone-300">
              <button
                type="button"
                className="grid size-11 place-items-center disabled:opacity-40"
                aria-label="Remove a pallet"
                disabled={quantity <= 1}
                onClick={() => changeQuantity(quantity - 1)}
              >
                <Minus size={16} />
              </button>
              <output className="min-w-5 text-center font-semibold">
                {quantity}
              </output>
              <button
                type="button"
                className="grid size-11 place-items-center disabled:opacity-40"
                aria-label="Add a pallet"
                disabled={quantity >= remaining}
                onClick={() => changeQuantity(quantity + 1)}
              >
                <Plus size={16} />
              </button>
            </div>
          </div>
          {productId === 1001 && canAdd && (
            <p className="mt-2 text-sm font-semibold">
              {isSingleLiftGateLoad(quoteItems)
                ? "One pallet alone qualifies for liftgate delivery."
                : "This pallet order uses flatbed delivery."}
            </p>
          )}
          {inventory && remaining === quantity && (
            <p className="mt-1 text-xs text-stone-600">
              For more pallets, call to confirm availability.
            </p>
          )}
        </div>
      )}
      {hasOtherItems && (
        <p className="mb-3 rounded-lg bg-[#f8f5ec] p-2 text-sm">
          Your estimate includes the items already in your cart.
        </p>
      )}
      {canAdd ? (
        <DeliveryQuoteWidget
          compact
          key={cartKey}
          refreshOnMount
          initialZip={saved.zip}
          initialSemiAccess={saved.semiAccess}
          initialRoughAccess={saved.roughAccess}
          items={quoteItems}
          productSubtotal={subtotal}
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
          className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#203c29] px-2 font-bold text-white"
        >
          Add{" "}
          {pallet
            ? quantity === 1
              ? "1 pallet"
              : quantity + " pallets"
            : label === "Tote"
              ? "1 tote"
              : "load"}{" "}
          and check out <ArrowRight size={17} aria-hidden />
        </button>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t pt-3">
        <SampleLink
          productId={productId}
          volume={volume}
          source={slug + "-bulk"}
        />
        <a
          href={"/products/" + slug}
          className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4"
          onClick={() => trackEvent(event + " Bags", details)}
        >
          Shop single bags
        </a>
      </div>
      <a
        className="mt-1 inline-flex min-h-11 flex-wrap items-center gap-1 text-sm"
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
