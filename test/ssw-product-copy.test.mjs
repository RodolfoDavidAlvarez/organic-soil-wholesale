import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { GIFT_CARD_PROGRAM, giftCardCopy, resolveGiftCardPhase } from '../shared/giftCardProgram.js';
import { sanitizeSswPublicProduct } from '../shared/sswPublicProductCopy.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

const pageFiles = {
  mulch: 'client/src/pages/PremiumMulch.tsx',
  dairy: 'client/src/pages/DairyCompost.tsx',
  vermicompost: 'client/src/pages/BulkCastings.tsx',
};

const cardFiles = [
  'client/src/data/payPickupProductContent.ts',
  'client/src/data/featuredProducts.ts',
  'client/src/data/catalogSeo.json',
  'client/src/components/PayPickupCard.tsx',
  'client/src/pages/Products.tsx',
  'client/src/data/amazonReviews.ts',
  'client/src/components/gift-card/GiftCardBanner.tsx',
];

function sliceBetween(source, startNeedle, endNeedle) {
  const start = source.indexOf(startNeedle);
  const end = source.indexOf(endNeedle, start + startNeedle.length);
  assert.ok(start >= 0, `missing ${startNeedle}`);
  assert.ok(end > start, `missing ${endNeedle} after ${startNeedle}`);
  return source.slice(start, end);
}

test('gift card public offer ends January 30, 2027 in Phoenix', () => {
  assert.equal(GIFT_CARD_PROGRAM.publicOfferEndsLabel, 'January 30');
  assert.equal(GIFT_CARD_PROGRAM.promoEndsAt, '2027-01-31T00:00:00-07:00');
  const lastMinute = resolveGiftCardPhase(new Date('2027-01-30T23:59:59-07:00'));
  assert.equal(lastMinute.promoActive, true);
  const after = resolveGiftCardPhase(new Date('2027-01-31T00:00:00-07:00'));
  assert.equal(after.promoActive, false);
  const copy = giftCardCopy(lastMinute);
  assert.equal(copy.endsLabel, 'Offer ends January 30');
  assert.match(copy.banner.body, /Offer ends January 30/);
  assert.doesNotMatch(read('client/src/components/gift-card/GiftCardBanner.tsx'), /truncate/);
  const program = read('shared/giftCardProgram.js');
  assert.equal(program.includes('January 15'), false);
  assert.equal(program.includes('Offer ends January 15'), false);
});

test('Nature\'s Blanket Premium mulch page uses high-quality vermicompost wording', () => {
  const page = read(pageFiles.mulch);
  assert.match(page, /high-quality vermicompost/);
  assert.doesNotMatch(page, /worm castings/i);
  const seo = read('client/scripts/generate-seo-pages.mjs');
  const route = sliceBetween(seo, 'path: "/premium-mulch"', 'path: "/bulk-dairy-compost"');
  const body = sliceBetween(seo, "route.path === '/premium-mulch'", "route.path === '/bulk-worm-castings'");
  assert.doesNotMatch(route, /worm castings/i);
  assert.doesNotMatch(body, /worm castings/i);
  assert.match(body, /high-quality vermicompost/);
  assert.doesNotMatch(seo.slice(seo.indexOf('const localBusinessSchema'), seo.indexOf('const productSchema')), /worm castings/i);
});

test('Simon\'s Gold dairy compost page never uses manure or public salt claims', () => {
  const page = read(pageFiles.dairy);
  assert.match(page, /Simon’s Gold dairy compost/);
  assert.doesNotMatch(page, /\bmanure\b/i);
  assert.doesNotMatch(page, /soluble salts/i);
  assert.doesNotMatch(page, /heavy\s+metals/i);
  assert.doesNotMatch(page, /pathogens?/i);
  const seo = read('client/scripts/generate-seo-pages.mjs');
  const body = sliceBetween(seo, "route.path === '/bulk-dairy-compost'", "route.path === '/faq'");
  assert.doesNotMatch(body, /\bmanure\b/i);
  assert.doesNotMatch(body, /salinity|soluble salts|heavy metals|pathogens?/i);
});

test('Mikey\'s Worm Poop bulk page keeps the slug and uses vermicompost wording', () => {
  const page = read(pageFiles.vermicompost);
  assert.match(page, /canonical="https:\/\/www\.organicsoilwholesale\.com\/bulk-worm-castings"/);
  assert.match(page, /high-quality vermicompost/);
  assert.match(page, /Mikey’s Worm Poop/);
  assert.doesNotMatch(page, /worm castings/i);
  assert.doesNotMatch(page, /\bpure\b/i);
  assert.doesNotMatch(page, /100%/);
  const app = read('client/src/App.tsx');
  assert.match(app, /path="\/bulk-worm-castings"/);
  const seo = read('client/scripts/generate-seo-pages.mjs');
  const route = sliceBetween(seo, 'path: "/bulk-worm-castings"', 'path: "/premium-mulch"');
  const body = sliceBetween(seo, "route.path === '/bulk-worm-castings'", "route.path === '/bulk-dairy-compost'");
  assert.match(route, /\/bulk-worm-castings/);
  assert.doesNotMatch(route, /worm castings/i);
  assert.doesNotMatch(body, /worm castings/i);
  assert.doesNotMatch(route, /\bpure\b/i);
  assert.doesNotMatch(body, /\bpure\b/i);
  assert.doesNotMatch(route, /100%/);
  assert.doesNotMatch(body, /100%/);
});

test('product cards and catalog data for the three flagship products follow SSW wording', () => {
  const payPickup = read('client/src/data/payPickupProductContent.ts');
  const cards = [
    sliceBetween(payPickup, '1000:', '1001:'),
    sliceBetween(payPickup, '1001:', '111:'),
    sliceBetween(payPickup, '3000:', '1034:'),
    sliceBetween(payPickup, '134:', '};'),
  ].join('\n');
  const featured = read('client/src/data/featuredProducts.ts');
  const mikeys = sliceBetween(featured, 'slug: "worm-castings"', 'slug: "dairy-compost"');
  const simons = sliceBetween(featured, 'slug: "dairy-compost"', 'slug: "amendments"');
  const premiumMulch = sliceBetween(featured, 'slug: "natures-blanket-premium"', '];');
  const catalog = JSON.parse(read('client/src/data/catalogSeo.json'));
  const catalogCopy = JSON.stringify(catalog.products.filter((product) => [1000, 1001, 3000].includes(product.id)));
  const amendment = JSON.parse(read('client/src/data/json/Amendment Products.json'));
  const mulch = JSON.parse(read('client/src/data/json/Mulch Products.json'));
  const stories = JSON.parse(read('client/src/data/json/product_stories_and_overview.json'));
  const flagshipStories = stories.filter((story) => (
    /^(dairy compost|mikey's worm poop|nature's blanket)/i.test(story['Product name'] || '')
    || /high-quality vermicompost and dairy compost/i.test(story['Product name'] || '')
  ));
  const flagshipProducts = [
    amendment.find((product) => product['Product name'] === "Simon's Gold"),
    amendment.find((product) => product['Product name'] === "Mikey's Worm Poop"),
    mulch.find((product) => product['Product name'] === "Nature's Blanket Premium"),
    mulch.find((product) => product['Product name'] === "Nature's Blanket"),
  ];
  for (const product of flagshipProducts) {
    assert.equal(String(product.NPK || '').trim(), '', `${product['Product name']} must not publish an NPK value`);
  }
  const flagshipJson = JSON.stringify(flagshipProducts.map(({ NPK, ...rest }) => rest));
  const reviews = read('client/src/data/amazonReviews.ts');
  const mikeysReviews = reviews.slice(reviews.indexOf('productIds: [1001]'), reviews.indexOf('productIds: [1000]'));
  const haystack = [cards, mikeys, simons, premiumMulch, catalogCopy, flagshipJson, JSON.stringify(flagshipStories), mikeysReviews, read('client/src/pages/Products.tsx')].join('\n');
  for (const pattern of [/\bNPK\b/i, /\bmanure\b/i, /\bpure\b/i, /worm castings/i]) {
    assert.doesNotMatch(haystack, pattern, `flagship catalog copy must not match ${pattern}`);
  }
  assert.doesNotMatch(mikeys, /100%/);
  assert.match(cards, /High-quality vermicompost/);
  assert.match(cards, /Simon's Gold dairy compost/);
  for (const file of cardFiles) {
    assert.equal(read(file).includes('Composted dairy manure'), false, file);
  }
});

test('public catalog sanitizer strips forbidden flagship wording and NPK', () => {
  const mikeys = sanitizeSswPublicProduct({
    id: 1001,
    product_type: 'Worm Castings',
    productType: 'Worm Castings',
    description: 'Worm Castings',
    npk: '1.8-0.5-0.8',
    seo_keywords: 'worm castings, vermicompost',
    slug: 'mikeys-worm-poop',
  });
  assert.equal(mikeys.productType, 'High-quality vermicompost');
  assert.equal(mikeys.product_type, 'High-quality vermicompost');
  assert.equal(mikeys.npk, null);
  assert.equal(mikeys.slug, 'mikeys-worm-poop');
  assert.doesNotMatch(JSON.stringify(mikeys), /worm castings/i);
  assert.doesNotMatch(JSON.stringify(mikeys), /\bpure\b/i);

  const simons = sanitizeSswPublicProduct({
    id: 1000,
    description: 'Dairy Compost',
    npk: '1.5-1.2-1.4',
    seo_keywords: 'dairy compost, aged manure compost, composted cow manure',
    features: 'Made from aged dairy manure composted for optimal nutrient availability',
  });
  assert.equal(simons.npk, null);
  assert.doesNotMatch(JSON.stringify(simons), /\bmanure\b/i);

  const mulch = sanitizeSswPublicProduct({
    id: 3000,
    description: 'Premium healthy soil mulch made with wood fiber, worm castings, and dairy compost',
    npk: '0.8-0.3-0.5',
  });
  assert.equal(mulch.npk, null);
  assert.match(mulch.description, /high-quality vermicompost/);
  assert.doesNotMatch(mulch.description, /worm castings/i);
});
