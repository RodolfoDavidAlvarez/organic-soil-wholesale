/**
 * Server prices for checkout lines that are not a V5 core product or a promo
 * bundle (SuperBooster, Cultivator's Rose, specialty blends, any other DB
 * product). The browser price is never charged for these lines.
 *
 * Each line is repriced from products.size_price_options with the rules the
 * product page uses to show the price:
 *   - the row goes through the public products normalizer (V8 prices included)
 *   - a size's price is its msrp, else its price
 *   - pallets are the single bag x pack count x 0.8
 *
 * Unknown, hidden, archived, quote-only or not-pay-and-pickup products are
 * rejected with a 400.
 */

import { normalizeV5ProductRecord, PALLET_VOLUME_DISCOUNT, resolveV5ProductId } from "./oswPricing.js";
import { resolvePromoBundle } from "./promoBundles.js";
import { shouldHidePhoenixYardBulkSize } from "./phoenixYardPickup.js";

export const CATALOG_CHECKOUT_PRODUCT_COLUMNS = [
  "id",
  "name",
  "display_title",
  "size_price_options",
  "is_catalog_enabled",
  "is_pay_and_pickup_enabled",
  "product_status",
  "requires_quote",
  "is_hidden",
].join(", ");

export class CheckoutPricingError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.name = "CheckoutPricingError";
    this.status = status;
  }
}

const money = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
const cents = (value) => Math.round((Number(value) + Number.EPSILON) * 100);
const text = (value) => String(value || "").toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9]+/g, " ").trim();

const isNinePound = (value) => /(?:^| )9 ?lb(?: |$)/.test(value);
const isOneCf = (value) => value.includes("1cf") || value.includes("1 cf") || value.includes("1 cu ft");
const isTwoCf = (value) => value.includes("2cf") || value.includes("2 cf") || value.includes("2 cu ft");
const isTote = (value) => value.includes("tote") || value.includes("super sack") || value.includes("supersack");

const PALLET_PACKS = [
  { matches: isNinePound, single: "9lb Bag", qty: 144, format: "Pallet (144 x 9lb)" },
  { matches: isOneCf, single: "1CF Bag", qty: 50, format: "Pallet (50 x 1CF)" },
  { matches: isTwoCf, single: "2CF Bag", qty: 25, format: "Pallet (25 x 2CF)" },
];

// Product page cart labels ("9 lb Bag", "40 lb Bag (1 cu ft)", "Super Sack (~2,000 lb)") -> DB size keys.
const SINGLE_ALIASES = [
  { matches: isTote, key: "Tote" },
  { matches: isNinePound, key: "9lb Bag" },
  { matches: isOneCf, key: "1CF Bag" },
  { matches: isTwoCf, key: "2CF Bag" },
];

/**
 * One products.size_price_options entry in the shape the public products API
 * returns: {key, label, price, priceCents, unit, msrp, isActive, image}.
 */
export function normalizeCatalogSizeOption(s) {
  if (!s || typeof s !== "object") return null;
  const rawKey =
    (typeof s.key === "string" && s.key.trim()) ||
    (typeof s.size_key === "string" && s.size_key.trim()) ||
    (typeof s.size === "string" && s.size.trim()) ||
    (typeof s.label === "string" && s.label.trim()) ||
    "";
  const rawLabel =
    (typeof s.label === "string" && s.label.trim()) ||
    (typeof s.name === "string" && s.name.trim()) ||
    (typeof s.size === "string" && s.size.trim()) ||
    rawKey;
  if (!rawKey && !rawLabel) return null;
  const priceNum = typeof s.price === "number"
    ? s.price
    : typeof s.priceCents === "number"
      ? s.priceCents / 100
      : typeof s.price_cents === "number"
        ? s.price_cents / 100
        : Number(String(s.price ?? "").replace(/[^0-9.]/g, "")) || 0;
  let isActive = true;
  if (typeof s.is_active === "boolean") isActive = s.is_active;
  else if (typeof s.isActive === "boolean") isActive = s.isActive;
  else if (typeof s.active === "boolean") isActive = s.active;
  return {
    key: rawKey || rawLabel,
    label: rawLabel || rawKey,
    price: priceNum,
    priceCents: Math.round(priceNum * 100),
    unit: typeof s.unit === "string" ? s.unit : undefined,
    msrp: typeof s.msrp === "string" ? s.msrp : undefined,
    isActive,
    ...(typeof s.image === "string" && s.image.trim() ? { image: s.image.trim() } : {}),
  };
}

/** Pricing-relevant part of the public products row normalizer. */
export function normalizeCatalogProductRow(row) {
  if (!row) return row;
  const sizes = (Array.isArray(row.size_price_options) ? row.size_price_options : [])
    .map(normalizeCatalogSizeOption)
    .filter(Boolean);
  return normalizeV5ProductRecord({
    ...row,
    size_price_options: sizes,
    sizePriceOptions: sizes,
    displayTitle: row.display_title ?? row.displayTitle ?? row.name,
  });
}

/** Loader for a Supabase client (`db` in api/index.js, `supabase` in the Express server). */
export function supabaseCatalogProductLoader(client) {
  return async (ids) => {
    const { data, error } = await client.from("products").select(CATALOG_CHECKOUT_PRODUCT_COLUMNS).in("id", ids);
    if (error) throw error;
    return data || [];
  };
}

export function isCatalogCheckoutLine(item) {
  if (!item || resolvePromoBundle(item)) return false;
  return !resolveV5ProductId(item.productId ?? item.product_id, item.productName ?? item.name);
}

export function isCatalogProductPurchasable(row) {
  return Boolean(row)
    && row.is_catalog_enabled === true
    && row.is_pay_and_pickup_enabled === true
    && String(row.product_status || "").toLowerCase() === "active"
    && row.requires_quote !== true
    && row.is_hidden !== true;
}

function parseDollars(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string") {
    const n = parseFloat(value.replace(/[^0-9.]/g, ""));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

const optionNames = (option) => [option?.key, option?.label, option?.size].map(text).filter(Boolean);
const findOption = (options, name) => {
  const wanted = text(name);
  return wanted ? options.find((option) => optionNames(option).includes(wanted)) || null : null;
};

function isSellableOption(productId, option) {
  if (!option || option.isActive === false || option.is_active === false) return false;
  const name = String(option.label || option.key || option.size || "");
  if (/flatbed|22 pallet/i.test(name)) return false;
  return !shouldHidePhoenixYardBulkSize(productId, name);
}

/** msrp before price, as the product page shows it. */
function optionUnitPrice(option) {
  const price = parseDollars(option?.msrp) ?? parseDollars(option?.price);
  return price != null && price > 0 ? money(price) : null;
}

/**
 * Server price for one format of a normalized product, or null when the
 * format is not sold online.
 */
export function resolveCatalogFormatPricing(product, format) {
  const value = text(format);
  if (!product || !value) return null;
  const productId = Number(product.id);
  const options = product.sizePriceOptions ?? product.size_price_options ?? [];

  if (value.includes("pallet")) {
    const pack = PALLET_PACKS.find((entry) => entry.matches(value));
    const single = pack ? findOption(options, pack.single) : null;
    if (!isSellableOption(productId, single)) return null;
    const unitPrice = optionUnitPrice(single);
    if (unitPrice == null) return null;
    const listUnitPrice = money(unitPrice * pack.qty);
    const price = money(listUnitPrice * (1 - PALLET_VOLUME_DISCOUNT));
    return {
      format: pack.format,
      unitPrice: price,
      listUnitPrice,
      savingsPerUnit: money(listUnitPrice - price),
      discountPercent: Math.round(PALLET_VOLUME_DISCOUNT * 100),
      unitsPerPallet: pack.qty,
      unit: "per pallet",
    };
  }

  let option = findOption(options, format);
  if (!option) {
    const alias = SINGLE_ALIASES.find((entry) => entry.matches(value));
    option = alias ? findOption(options, alias.key) : null;
  }
  if (!isSellableOption(productId, option)) return null;
  const price = optionUnitPrice(option);
  if (price == null) return null;
  return {
    format: option.key || option.label,
    unitPrice: price,
    listUnitPrice: price,
    savingsPerUnit: 0,
    discountPercent: 0,
    unitsPerPallet: null,
    unit: option.unit || "per unit",
  };
}

/**
 * Reprice every catalog line in `items` (the output of normalizeV5CheckoutItems).
 * Core V5 lines and promo bundles pass through untouched.
 *
 * @param {Array<Record<string, any>>} items
 * @param {{ loadProducts: (ids: number[]) => Promise<any[]>, normalizeProduct?: (row: any) => any, warn?: (message: string) => void }} options
 */
export async function priceCatalogCheckoutItems(items, { loadProducts, normalizeProduct = normalizeCatalogProductRow, warn = console.warn } = {}) {
  const list = Array.isArray(items) ? items : [];
  const catalogLines = list.filter(isCatalogCheckoutLine);
  if (!catalogLines.length) return list;

  const lineLabel = (item) => String(item?.productName || item?.name || "One item").trim() || "One item";
  const ids = new Set();
  for (const item of catalogLines) {
    const productId = Number(item.productId ?? item.product_id);
    if (!Number.isInteger(productId) || productId <= 0) {
      throw new CheckoutPricingError(`${lineLabel(item)} is not available for online checkout. Remove it or call us to order.`);
    }
    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new CheckoutPricingError(`${lineLabel(item)} needs a whole-number quantity of at least 1.`);
    }
    ids.add(productId);
  }

  let rows;
  try {
    rows = await loadProducts([...ids]);
  } catch (error) {
    console.error("[checkout] catalog price lookup failed:", error?.message || error);
    throw new CheckoutPricingError("We couldn't confirm prices right now. Please try again in a minute or call us.", 503);
  }
  const products = new Map((rows || []).map((row) => [Number(row?.id), row]));

  return list.map((item) => {
    if (!isCatalogCheckoutLine(item)) return item;
    const productId = Number(item.productId ?? item.product_id);
    const row = products.get(productId);
    if (!isCatalogProductPurchasable(row)) {
      throw new CheckoutPricingError(`${lineLabel(item)} is not available for online checkout. Remove it or call us to order.`);
    }
    const product = normalizeProduct(row);
    const name = String(product?.displayTitle || product?.display_title || product?.name || row.name || "").trim() || lineLabel(item);
    const requestedFormat = item.sizeOption ?? item.format ?? item.size;
    const pricing = resolveCatalogFormatPricing(product, requestedFormat);
    if (!pricing) {
      throw new CheckoutPricingError(`${name} (${String(requestedFormat || "no size").trim()}) is not available for online checkout. Remove it or call us to order.`);
    }
    const clientPrice = Number(item.price ?? item.unitPrice);
    if (!Number.isFinite(clientPrice) || Math.abs(cents(clientPrice) - cents(pricing.unitPrice)) > 1) {
      warn(`[checkout] repriced ${name} ${pricing.format} (product ${productId}): client ${item.price ?? item.unitPrice} -> server ${pricing.unitPrice}`);
    }
    return {
      ...item,
      productId,
      productName: name,
      name,
      format: pricing.format,
      sizeOption: pricing.format,
      price: pricing.unitPrice,
      unitPrice: pricing.unitPrice,
      listUnitPrice: pricing.listUnitPrice,
      savingsPerUnit: pricing.savingsPerUnit,
      discountPercent: pricing.discountPercent,
      unitsPerPallet: pricing.unitsPerPallet,
      unit: pricing.unit,
    };
  });
}
