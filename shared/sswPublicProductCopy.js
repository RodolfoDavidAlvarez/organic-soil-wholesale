/**
 * Public catalog wording for the flagship SSW products.
 * Live rows can still carry older labels; the public API rewrites them
 * before they reach product cards, detail pages, or SEO keywords.
 */

export const SSW_PUBLIC_COPY_PRODUCT_IDS = Object.freeze([134, 1000, 1001, 3000]);

const SKIP_KEY = /(?:url|image|slug|path|href|src|sku|id)$/i;

const REPLACEMENTS = [
  [/composted dairy manure/gi, "Simon's Gold dairy compost"],
  [/composted cow manure/gi, "Simon's Gold dairy compost"],
  [/aged manure compost/gi, 'aged dairy compost'],
  [/dairy manure/gi, 'dairy compost'],
  [/\bmanure\b/gi, 'dairy compost'],
  [/pure organic vermicompost/gi, 'high-quality vermicompost'],
  [/pure,?\s+omri-certified worm castings/gi, 'OMRI-certified high-quality vermicompost'],
  [/100%\s+pure worm castings/gi, 'high-quality vermicompost'],
  [/pure worm castings/gi, 'high-quality vermicompost'],
  [/premium worm castings/gi, 'high-quality vermicompost'],
  [/worm castings/gi, 'high-quality vermicompost'],
  [/worm casting\b/gi, 'high-quality vermicompost'],
  [/\bpure dairy compost\b/gi, 'dairy compost'],
  [/\bpure vermicompost\b/gi, 'high-quality vermicompost'],
  [/balanced NPK,?\s*/gi, ''],
  [/\bNPK\b[:\s]*[0-9][0-9.\-]*/gi, ''],
];

const PRODUCT_TYPE_BY_ID = Object.freeze({
  1001: 'High-quality vermicompost',
});

function rewriteText(value) {
  let next = String(value);
  for (const [pattern, replacement] of REPLACEMENTS) {
    next = next.replace(pattern, replacement);
  }
  return next.replace(/\s{2,}/g, ' ').replace(/\s+,/g, ',').trim();
}

function rewriteValue(value, key = '') {
  if (typeof value === 'string') {
    if (SKIP_KEY.test(key)) return value;
    return rewriteText(value);
  }
  if (Array.isArray(value)) return value.map((item) => rewriteValue(item, key));
  if (value && typeof value === 'object') {
    const next = {};
    for (const [childKey, childValue] of Object.entries(value)) {
      next[childKey] = rewriteValue(childValue, childKey);
    }
    return next;
  }
  return value;
}

export function sanitizeSswPublicProduct(product) {
  if (!product || typeof product !== 'object') return product;
  const id = Number(product.id);
  if (!SSW_PUBLIC_COPY_PRODUCT_IDS.includes(id)) return product;

  const rewritten = rewriteValue(product);
  rewritten.npk = null;
  if (Object.prototype.hasOwnProperty.call(rewritten, 'NPK')) rewritten.NPK = null;

  const productType = PRODUCT_TYPE_BY_ID[id];
  if (productType) {
    rewritten.productType = productType;
    rewritten.product_type = productType;
    if (!rewritten.displayTitle && !rewritten.display_title) {
      rewritten.displayTitle = productType;
    }
  }
  return rewritten;
}
