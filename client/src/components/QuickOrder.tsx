import { useState } from "react";
import { useLocation } from "wouter";
import { useQuoteCart } from "@/contexts/QuoteCartContext";
import { trackEvent } from "@/lib/analytics";
import type { V5CartPricing } from "@shared/oswPricing.js";
import { stockForLine, type StockMap } from "@shared/inventoryStock.js";
import type { PayPickupProduct } from "./PayPickupCard";

export function QuickOrder({
  product,
  image,
  variants,
  stockMap,
  onMore,
  selected,
  onFormat,
  labelFor,
}: {
  labelFor: (format: string) => string;
  selected: V5CartPricing;
  onFormat: (format: string) => void;
  product: PayPickupProduct;
  image?: string;
  variants: V5CartPricing[];
  stockMap?: StockMap | null;
  onMore: () => void;
}) {
  const [, navigate] = useLocation();
  const { items, addItem, openDrawer } = useQuoteCart();
  const [quantity, setQuantity] = useState("1");

  const stock = stockForLine(stockMap, selected);
  const inCart = items.find((i) => i.productId === product.id && i.format === selected.format)?.quantity ?? 0;
  const remaining = stock ? Math.max(0, stock.available - inCart) : Infinity;
  const count = Number(quantity);
  const valid = Number.isSafeInteger(count) && count > 0 && count <= remaining;
  const order = (checkout: boolean) => {
    if (!valid) return;
    addItem({
      ...selected,
      productSlug: product.slug || String(product.id),
      imageUrl: image,
      quantity: count,
      mode: "pay",
    });
    trackEvent(checkout ? "Buy Now Clicked" : "Add To Cart Clicked", {
      product_id: product.id,
      format: selected.format,
      quantity: count,
      source: "products-grid",
    });
    if (checkout) navigate("/checkout");
    else openDrawer();
  };

  return (
    <div className="mt-auto cursor-default space-y-3 pt-2" onClick={(event) => event.stopPropagation()}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1" role="group" aria-label="Size">
          {variants.length === 1 ? (
            <span className="inline-flex min-h-11 items-center text-sm font-semibold text-stone-800">
              {labelFor(selected.format)}
            </span>
          ) : (
            variants.map((b) => (
              <button
                key={b.format}
                type="button"
                aria-pressed={b.format === selected.format}
                onClick={() => {
                  onFormat(b.format);
                  setQuantity("1");
                  trackEvent("Product Size Selected", {
                    product_id: product.id,
                    format: b.format,
                    source: "products-grid",
                  });
                }}
                className="min-h-11 rounded-lg border border-stone-300 px-2 text-xs font-semibold text-stone-700 aria-pressed:border-[#264027] aria-pressed:bg-[#eef5e9] aria-pressed:text-[#264027]"
              >
                {labelFor(b.format)}
              </button>
            ))
          )}
        </div>
        {count > 1 && <div className="text-sm text-stone-600">${selected.unitPrice.toFixed(2)} each</div>}
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center rounded-lg border border-stone-300 text-stone-900">
          <button
            type="button"
            className="h-11 w-11 text-xl disabled:opacity-40"
            aria-label="Remove one"
            disabled={count <= 1}
            onClick={() => setQuantity(String(count - 1))}
          >
            −
          </button>
          <input
            aria-label={`Quantity of ${product.name}`}
            className="h-11 w-11 bg-transparent text-center text-base font-bold"
            inputMode="numeric"
            value={quantity}
            onChange={(e) => {
              if (/^\d*$/.test(e.target.value) && Number.isSafeInteger(Number(e.target.value)))
                setQuantity(e.target.value);
            }}
            onBlur={() => setQuantity(String(count || 1))}
          />
          <button
            type="button"
            className="h-11 w-11 text-xl disabled:opacity-40"
            aria-label="Add one"
            disabled={count >= remaining || count >= Number.MAX_SAFE_INTEGER}
            onClick={() => setQuantity(String(count + 1))}
          >
            +
          </button>
        </div>
        <div className="text-right" aria-live="polite">
          {valid ? (
            <strong className="text-xl tabular-nums text-stone-900">${(count * selected.unitPrice).toFixed(2)}</strong>
          ) : (
            <span className="text-sm text-red-800">
              {!remaining
                ? inCart
                  ? "All in cart"
                  : "Sold out"
                : count > remaining
                  ? `Only ${remaining} available`
                  : "Enter quantity"}
            </span>
          )}
          {stock && valid && <p className="text-xs text-stone-600">{remaining} available</p>}
        </div>
      </div>
      <div className="grid grid-cols-[2fr_3fr] gap-2">
        <button
          type="button"
          className="min-h-12 rounded-lg border border-[#264027] bg-white text-sm font-bold text-[#264027] disabled:opacity-50"
          disabled={!valid}
          onClick={() => order(false)}
        >
          Add to cart
        </button>
        <button
          type="button"
          className="min-h-12 rounded-lg bg-[#264027] text-sm font-bold text-white hover:bg-[#17331f] disabled:opacity-50"
          disabled={!valid}
          onClick={() => order(true)}
        >
          Buy now
        </button>
      </div>
      <button
        type="button"
        className="block min-h-9 w-full text-center text-sm font-semibold text-[#264027] underline underline-offset-4"
        onClick={onMore}
      >
        {product.id === 1034 ? "Product details & directions" : "Pallets, bulk & all sizes"}
      </button>
    </div>
  );
}
