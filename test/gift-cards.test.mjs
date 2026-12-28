import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  allocateGiftCardTender,
  buildGiftCardOfferPayload,
  buildGiftCardReceiptEmail,
  buildGiftCardRecipientEmail,
  cartContainsGiftCard,
  claimEmailSend,
  commitGiftCardPurchase,
  formatGiftCardCode,
  generateGiftCardCode,
  GIFT_CARD_AMOUNT,
  GIFT_CARD_AMOUNT_ERROR,
  giftCardCopy,
  giftCardQrPayload,
  normalizeGiftCardCode,
  purchaseCapDecision,
  quoteGiftCardLoad,
  readGiftCardCodes,
  repEarningsCents,
  resolveBoothSale,
  resolveGiftCardPhase,
  resolveGiftCardView,
  giftCardPricePresentation,
  validateGiftCardPurchase,
} from '../shared/giftCardProgram.js';
import { giftCardArtId } from '../shared/giftCardCreatives.js';
import { PREVIEW_CHECKOUT_DISABLED, previewStripeDecision } from '../shared/stripePreview.js';

const at = (iso) => new Date(iso);
const promo = resolveGiftCardPhase(at('2026-12-20T12:00:00-07:00'));

test('public and booth windows follow Phoenix boundaries', () => {
  const before = resolveGiftCardPhase(at('2026-12-14T23:59:59-07:00'));
  assert.equal(before.salesOpen, false);
  assert.equal(before.theme, 'prelaunch');

  const open = resolveGiftCardPhase(at('2026-12-15T00:00:00-07:00'));
  assert.equal(open.theme, 'christmas');
  assert.equal(open.promoActive, true);

  const christmasEnd = resolveGiftCardPhase(at('2026-12-25T23:59:59-07:00'));
  assert.equal(christmasEnd.theme, 'christmas');

  const newYear = resolveGiftCardPhase(at('2026-12-26T00:00:00-07:00'));
  assert.equal(newYear.theme, 'new_year');
  assert.equal(newYear.promoActive, true);

  const promoEnd = resolveGiftCardPhase(at('2027-01-30T23:59:59-07:00'));
  assert.equal(promoEnd.theme, 'new_year');
  assert.equal(quoteGiftCardLoad(100000, promoEnd).payCents, 80000);

  const face = resolveGiftCardPhase(at('2027-01-31T00:00:00-07:00'));
  assert.equal(face.phase, 'full_value');
  assert.equal(face.theme, 'evergreen');
  assert.equal(face.promoActive, false);
  assert.equal(quoteGiftCardLoad(100000, face).payCents, 100000);

  const boothLast = resolveGiftCardPhase(at('2027-02-01T23:59:59-07:00'), undefined, { channel: 'booth' });
  assert.equal(boothLast.phase, 'show_extension');
  assert.equal(boothLast.promoActive, true);
  assert.equal(quoteGiftCardLoad(250000, boothLast).payCents, 200000);

  const publicDuringShow = resolveGiftCardPhase(at('2027-01-31T12:00:00-07:00'));
  assert.equal(publicDuringShow.phase, 'full_value');
  assert.equal(publicDuringShow.promoActive, false);

  const boothOver = resolveGiftCardPhase(at('2027-02-02T00:00:00-07:00'), undefined, { channel: 'booth' });
  assert.equal(boothOver.phase, 'full_value');
  assert.equal(boothOver.promoActive, false);

  const closed = resolveGiftCardPhase(at('2026-12-20T12:00:00-07:00'), { enabled: false, salesOpenAt: '2026-12-15T00:00:00-07:00', christmasEndsAt: '2026-12-26T00:00:00-07:00', promoEndsAt: '2027-01-31T00:00:00-07:00', showEndsAt: '2027-02-02T00:00:00-07:00' });
  assert.equal(closed.salesOpen, false);
});

test('public and booth prices flip on the boundary minute from the server clock', () => {
  const load = 100000;
  const expectPay = (iso, channel, promoActive, payCents) => {
    const phase = resolveGiftCardPhase(at(iso), undefined, { channel });
    assert.equal(phase.salesOpen, true, `${iso} ${channel} sales`);
    assert.equal(phase.promoActive, promoActive, `${iso} ${channel} promo`);
    assert.equal(quoteGiftCardLoad(load, phase).payCents, payCents, `${iso} ${channel} price`);
  };
  assert.equal(resolveGiftCardPhase(at('2026-12-14T23:59:00-07:00')).salesOpen, false);
  assert.equal(resolveGiftCardPhase(at('2026-12-15T00:00:00-07:00'), undefined, { channel: 'public' }).promoActive, true);
  expectPay('2027-01-15T23:59:00-07:00', 'public', true, 80000);
  expectPay('2027-01-30T23:59:00-07:00', 'public', true, 80000);
  expectPay('2027-01-30T23:59:59-07:00', 'public', true, 80000);
  expectPay('2027-01-31T00:00:00-07:00', 'public', false, 100000);
  expectPay('2027-01-31T00:00:00-07:00', 'booth', true, 80000);
  expectPay('2027-01-31T00:01:00-07:00', 'public', false, 100000);
  expectPay('2027-02-01T23:59:00-07:00', 'public', false, 100000);
  expectPay('2027-02-01T23:59:00-07:00', 'booth', true, 80000);
  expectPay('2027-02-01T23:59:59-07:00', 'booth', true, 80000);
  expectPay('2027-02-02T00:00:00-07:00', 'booth', false, 100000);
  expectPay('2027-02-02T00:00:00-07:00', 'public', false, 100000);
  expectPay('2027-02-02T00:01:00-07:00', 'booth', false, 100000);

  const production = resolveGiftCardView({
    now: at('2027-01-31T00:00:00-07:00'),
    previewKey: 'christmas',
    env: { VERCEL_ENV: 'production' },
    isAdmin: true,
  });
  assert.equal(quoteGiftCardLoad(load, production.pricing).payCents, 100000);
  const booth = resolveBoothSale({
    now: at('2027-02-01T23:59:00-07:00'),
    previewKey: 'full_value',
    env: { VERCEL_ENV: 'production' },
    isStaff: true,
  });
  assert.equal(quoteGiftCardLoad(load, booth.phase).payCents, 80000);
  assert.equal(resolveBoothSale({ now: at('2027-01-16T12:00:00-07:00'), env: { VERCEL_ENV: 'production' }, isStaff: false }).status, 401);
});

test('yard RPC contract is service-role only and matches the mobile app', () => {
  const sql = readFileSync(new URL('../supabase/migrations/20261215_gift_cards.sql', import.meta.url), 'utf8');
  assert.match(sql, /function public\.gift_card_lookup\(p_code text\)/);
  assert.match(sql, /function public\.gift_card_redeem\(\s*p_code text,\s*p_amount_cents integer,\s*p_idempotency_key text,\s*p_staff_id text,\s*p_order_ref text\s*\)/);
  assert.match(sql, /revoke all on function public\.gift_card_lookup\(text\) from public, anon, authenticated/);
  assert.match(sql, /revoke all on function public\.gift_card_redeem\(text, integer, text, text, text\) from public, anon, authenticated/);
  assert.match(sql, /grant execute on function public\.gift_card_lookup\(text\) to service_role/);
  assert.match(sql, /grant execute on function public\.gift_card_redeem\(text, integer, text, text, text\) to service_role/);
  assert.match(sql, /for update/);
  assert.match(sql, /idempotency_conflict/);
  assert.equal(sql.includes('000000123'), true);
  assert.equal(normalizeGiftCardCode('000000123'), null);
  assert.equal(normalizeGiftCardCode('000-000-123'), null);
});

test('face value is a $50 step from $50 to $2,500 and $50 is $40 during the promo', () => {
  assert.deepEqual(GIFT_CARD_AMOUNT, {
    minCents: 5000,
    maxCents: 250000,
    stepCents: 5000,
    quickPicksCents: [5000, 10000, 25000, 50000, 100000, 250000],
  });
  const fifty = quoteGiftCardLoad(5000, promo);
  assert.equal(fifty.ok, true);
  assert.equal(fifty.payCents, 4000);
  assert.equal(fifty.payCents * 5, 5000 * 4);
  for (const face of GIFT_CARD_AMOUNT.quickPicksCents) {
    const quoted = quoteGiftCardLoad(face, promo);
    assert.equal(quoted.ok, true, String(face));
    assert.equal(quoted.payCents * 5, face * 4);
    assert.equal(Number.isInteger(quoted.payCents), true);
  }
  assert.equal(quoteGiftCardLoad(100000, promo).payCents, 80000);
  assert.equal(quoteGiftCardLoad(250000, promo).payCents, 200000);
  const full = quoteGiftCardLoad(5000, resolveGiftCardPhase(at('2027-02-03T12:00:00-07:00')));
  assert.equal(full.payCents, 5000);
  for (const bad of [0, 2400, 2500, 4900, 7500, 10050, 255000]) {
    const rejected = quoteGiftCardLoad(bad, promo);
    assert.equal(rejected.ok, false, String(bad));
    assert.equal(rejected.status, 400);
    assert.equal(rejected.error, GIFT_CARD_AMOUNT_ERROR);
  }
  const presented = giftCardPricePresentation({ faceCents: 5000, promoActive: true, salesOpen: true, amountReady: true });
  assert.equal(presented.line, 'You pay $40 for a $50 card.');
  assert.equal(presented.payCents, 4000);
  const migration = readFileSync(new URL('../supabase/migrations/20261216_gift_card_50_increments.sql', import.meta.url), 'utf8');
  assert.match(migration, /face_value_cents between 5000 and 250000/);
  assert.match(migration, /face_value_cents % 5000 = 0/);
  assert.match(migration, /initial_value_cents % 5000 = 0/);
  assert.match(migration, /NOT APPLIED/);
  const original = readFileSync(new URL('../supabase/migrations/20261215_gift_cards.sql', import.meta.url), 'utf8');
  assert.match(original, /face_value_cents between 2500 and 250000 and face_value_cents % 100 = 0/);
});

test('booth price requires staff and ignores a public preview', () => {
  const anonymous = resolveBoothSale({
    now: at('2027-01-31T15:00:00-07:00'),
    env: { VERCEL_ENV: 'production' },
    isStaff: false,
  });
  assert.equal(anonymous.ok, false);
  assert.equal(anonymous.status, 401);

  const staff = resolveBoothSale({
    now: at('2027-01-31T15:00:00-07:00'),
    env: { VERCEL_ENV: 'production' },
    isStaff: true,
  });
  assert.equal(staff.ok, true);
  assert.equal(staff.phase.promoActive, true);

  const after = resolveBoothSale({
    now: at('2027-02-02T00:00:00-07:00'),
    env: { VERCEL_ENV: 'production' },
    isStaff: true,
  });
  assert.equal(after.phase.promoActive, false);

  const showPreview = resolveGiftCardView({
    now: at('2027-02-03T12:00:00-07:00'),
    previewKey: 'show_weekend',
    env: { VERCEL_ENV: 'production' },
    isAdmin: true,
  });
  assert.equal(showPreview.display.phase, 'show_extension');
  assert.equal(showPreview.pricing.phase, 'full_value');
  assert.equal(showPreview.pricing.promoActive, false);
});

test('production pricing ignores the preview toggle', () => {
  const now = at('2027-02-03T12:00:00-07:00');
  const production = resolveGiftCardView({
    now,
    previewKey: 'christmas',
    env: { VERCEL_ENV: 'production' },
    isAdmin: true,
  });
  assert.equal(production.pricing.promoActive, false);
  assert.equal(production.display.theme, 'christmas');
  assert.equal(production.previewControls, true);
  assert.equal(production.pricingFollowsPreview, false);

  const visitor = resolveGiftCardView({
    now: at('2026-12-20T12:00:00-07:00'),
    previewKey: 'full_value',
    env: { VERCEL_ENV: 'production' },
    isAdmin: false,
  });
  assert.equal(visitor.previewControls, false);
  assert.equal(visitor.display.theme, 'christmas');
  assert.equal(visitor.pricing.promoActive, true);

  const previewDeploy = resolveGiftCardView({
    now,
    previewKey: 'christmas',
    env: { VERCEL_ENV: 'preview' },
    isAdmin: false,
  });
  assert.equal(previewDeploy.previewControls, true);
  assert.equal(previewDeploy.pricing.promoActive, true);
  assert.equal(previewDeploy.pricingFollowsPreview, true);

  const showOnPreview = resolveGiftCardView({
    now,
    previewKey: 'show',
    env: { VERCEL_ENV: 'preview' },
  });
  assert.equal(showOnPreview.display.theme, 'show');
  assert.equal(showOnPreview.pricing.promoActive, false);
});

test('public copy states the $50 step and does not mention a $25 minimum', () => {
  for (const phase of [
    resolveGiftCardPhase(at('2026-12-14T12:00:00-07:00')),
    resolveGiftCardPhase(at('2026-12-20T12:00:00-07:00')),
    resolveGiftCardPhase(at('2027-01-05T12:00:00-07:00')),
    resolveGiftCardPhase(at('2027-01-31T15:00:00-07:00'), undefined, { channel: 'booth' }),
    resolveGiftCardPhase(at('2027-02-03T12:00:00-07:00')),
  ]) {
    const copy = JSON.stringify(giftCardCopy(phase));
    assert.equal(/\$25(?!\d)/.test(copy), false, phase.phase);
    assert.equal(copy.includes('downsell'), false);
    assert.equal(copy.includes('multiple of $50'), false, phase.phase);
    assert.equal(copy.includes('any amount'), false, phase.phase);
  }
  const christmas = giftCardCopy(resolveGiftCardPhase(at('2026-12-20T12:00:00-07:00')));
  assert.match(christmas.lede, /\$50, \$100, \$250, \$500, \$1,000, or \$2,500/);
  assert.equal(christmas.lede.includes('multiple of $50'), false);
  assert.equal(christmas.lede.includes('any amount'), false);
  assert.match(christmas.banner.body, /Pay 80% of \$50 to \$2,500/);
  const page = readFileSync(new URL('../client/src/pages/GiftCard.tsx', import.meta.url), 'utf8');
  const booth = readFileSync(new URL('../client/src/pages/GiftCardBooth.tsx', import.meta.url), 'utf8');
  assert.equal(/\$25(?!\d)/.test(page), false);
  assert.equal(/\$25(?!\d)/.test(booth), false);
  assert.match(page, /GIFT_CARD_AMOUNT/);
  assert.match(booth, /GIFT_CARD_AMOUNT/);
  assert.match(page, /grid grid-cols-3/);
  assert.match(booth, /grid grid-cols-3/);
  assert.equal(page.includes('Custom amount'), false);
  assert.equal(booth.includes('Custom amount'), false);
  assert.equal(page.includes('$50 steps'), false);
  assert.equal(booth.includes('$50 steps'), false);
  assert.equal(page.includes('type="number"'), false);
  assert.equal(booth.includes('type="number"'), false);
  assert.match(page, /useState\(10000\)/);
  assert.match(booth, /useState\(10000\)/);
  assert.match(booth, /Customer pays \$\{dollars\(payCents\)\} for a \$\{dollars\(faceCents\)\} card\./);
  const email = buildGiftCardRecipientEmail({
    theme: 'christmas',
    senderName: 'Jordan',
    recipientName: 'Alex',
    codes: ['123456789'],
    faceValueCents: 100000,
  });
  assert.equal(email.html.includes('$50'), false);
  assert.equal(email.html.includes('(602)'), false);
  assert.equal(email.html.includes('tel:+16232633386'), true);
  assert.equal(email.html.includes('123-456-789'), true);
  const receipt = buildGiftCardReceiptEmail({
    buyerName: 'Jordan',
    quantity: 1,
    totalPaidCents: 80000,
    recipientType: 'friend',
    recipientEmail: 'alex@example.com',
    codes: ['123456789'],
    reference: 'ref',
  });
  assert.equal(receipt.html.includes('123-456-789'), false);
  assert.match(email.html, /card-christmas-1280\.webp/);
  assert.equal(email.html.includes('plantpal'), false);
});

test('price line and badge agree for every phase', () => {
  const pre = buildGiftCardOfferPayload(resolveGiftCardView({
    now: at('2026-12-14T12:00:00-07:00'),
    env: { VERCEL_ENV: 'production' },
  }));
  assert.equal(pre.savingsLabel, null);
  assert.equal(pre.salesOpen, false);
  assert.equal(JSON.stringify(pre).includes('U LOVE'), false);
  const closed = giftCardPricePresentation({ faceCents: 10000, promoActive: false, salesOpen: false, amountReady: true });
  assert.equal(closed.showBadge, false);
  assert.equal(closed.line, 'Opens Dec 15, 20% off at launch.');
  assert.equal(closed.displayPayCents, 8000);
  assert.equal(closed.displaySaveCents, 2000);
  const promo = giftCardPricePresentation({ faceCents: 10000, promoActive: true, salesOpen: true, amountReady: true });
  assert.equal(promo.showBadge, true);
  assert.equal(promo.savingsLabel, '20% off');
  assert.equal(promo.line, 'You pay $80 for a $100 card.');
  assert.equal(promo.displaySaveCents, 2000);
  const full = giftCardPricePresentation({ faceCents: 10000, promoActive: false, salesOpen: true, amountReady: true });
  assert.equal(full.showBadge, false);
  assert.equal(full.line, 'You pay $100 for a $100 card.');
  assert.equal(full.displaySaveCents, 0);
  const xmas = buildGiftCardOfferPayload(resolveGiftCardView({
    now: at('2026-12-20T12:00:00-07:00'),
    env: { VERCEL_ENV: 'production' },
  }));
  assert.equal(xmas.savingsLabel, '20% off');
  assert.equal(xmas.promoActive, true);
  assert.equal(xmas.endsLabel, 'Offer ends January 30');
  assert.match(xmas.banner.body, /Offer ends January 30/);
  assert.equal(xmas.offerEndsLabel, 'January 30');
  const newYear = buildGiftCardOfferPayload(resolveGiftCardView({
    now: at('2027-01-05T12:00:00-07:00'),
    env: { VERCEL_ENV: 'production' },
  }));
  assert.equal(newYear.endsLabel, 'Offer ends January 30');
  assert.match(newYear.lede, /Offer ends January 30/);
  assert.equal(JSON.stringify(newYear).includes('January 15'), false);
  const stillPromo = resolveGiftCardPhase(at('2027-01-30T23:59:59-07:00'));
  assert.equal(stillPromo.promoActive, true);
  assert.equal(quoteGiftCardLoad(100000, stillPromo).payCents, 80000);
});

test('card art and preview Stripe stay on the safe files and keys', () => {
  assert.equal(giftCardArtId('christmas'), 'christmas');
  assert.equal(giftCardArtId('new_year'), 'neutral');
  assert.equal(giftCardArtId('show'), 'neutral');
  assert.equal(giftCardArtId('evergreen'), 'neutral');
  assert.equal(giftCardArtId('prelaunch'), 'neutral');
  const year = buildGiftCardRecipientEmail({ theme: 'new_year', codes: ['123456789'], faceValueCents: 2500 });
  assert.match(year.html, /card-neutral-1280\.webp/);
  assert.equal(year.html.includes('plantpal'), false);
  const offer = buildGiftCardOfferPayload(resolveGiftCardView({
    now: at('2026-12-20T12:00:00-07:00'),
    env: { VERCEL_ENV: 'production' },
  }));
  assert.match(offer.ogImage, /\/images\/gift-card\/og-share\.webp$/);
  assert.equal(previewStripeDecision({ VERCEL_ENV: 'preview', STRIPE_SECRET_KEY: 'sk_live_example' }).ok, false);
  assert.equal(previewStripeDecision({ VERCEL_ENV: 'preview', STRIPE_SECRET_KEY: 'sk_live_example' }).error, PREVIEW_CHECKOUT_DISABLED);
  assert.equal(previewStripeDecision({ VERCEL_ENV: 'preview', STRIPE_SECRET_KEY: 'sk_test_example' }).mode, 'test');
  assert.equal(previewStripeDecision({ VERCEL_ENV: 'preview' }).ok, false);
  assert.equal(previewStripeDecision({ VERCEL_ENV: 'production', STRIPE_SECRET_KEY: 'sk_live_example' }).ok, true);
  const api = readFileSync(new URL('../api/index.js', import.meta.url), 'utf8');
  assert.equal(api.includes('new Stripe(process.env.STRIPE_SECRET_KEY'), false);
  const creatives = readFileSync(new URL('../shared/giftCardCreatives.js', import.meta.url), 'utf8');
  assert.equal(creatives.includes('plantpal'), false);
  assert.equal(creatives.includes('$100'), false);
});

test('buyer cap counts loaded face value across cards', () => {
  assert.equal(purchaseCapDecision({ paidFaceCents: 240000, faceValueCents: 25000 }).ok, false);
  assert.equal(purchaseCapDecision({ paidFaceCents: 250000, faceValueCents: 5000 }).ok, false);
  assert.match(purchaseCapDecision({ paidFaceCents: 250000, faceValueCents: 5000 }).error, /\$2,500 gift card limit/);
  assert.equal(purchaseCapDecision({ paidFaceCents: 245000, faceValueCents: 10000 }).error, 'This customer can load $50 more before the $2,500 limit.');
  assert.equal(purchaseCapDecision({ paidFaceCents: 200000, faceValueCents: 50000 }).ok, true);
  assert.equal(purchaseCapDecision({ paidFaceCents: 0, faceValueCents: 250000 }).ok, true);
  assert.equal(purchaseCapDecision({ faceValueCents: 2400 }).error, GIFT_CARD_AMOUNT_ERROR);
  assert.equal(purchaseCapDecision({ faceValueCents: 2500 }).error, GIFT_CARD_AMOUNT_ERROR);
  assert.equal(purchaseCapDecision({ faceValueCents: 7500 }).ok, false);
  const fifty = validateGiftCardPurchase({
    amountDollars: 50,
    buyerName: 'Jordan Lee',
    buyerEmail: 'jordan@example.com',
    recipientType: 'self',
    payCents: 1,
  }, { phase: promo });
  assert.equal(fifty.ok, true);
  assert.equal(fifty.value.faceValueCents, 5000);
  assert.equal(fifty.value.unitPriceCents, 4000);
  assert.equal(fifty.value.totalPaidCents, 4000);
  const bought = validateGiftCardPurchase({
    amountDollars: 1000,
    buyerName: 'Jordan Lee',
    buyerEmail: 'jordan@example.com',
    recipientType: 'self',
    payCents: 1,
  }, { phase: promo });
  assert.equal(bought.ok, true);
  assert.equal(bought.value.totalPaidCents, 80000);
  assert.equal(bought.value.faceValueCents, 100000);
});

test('codes are 9 digits and the QR payload is the public card URL', () => {
  assert.equal(normalizeGiftCardCode('123-456-789'), '123456789');
  assert.equal(normalizeGiftCardCode('123456789'), '123456789');
  assert.equal(normalizeGiftCardCode('https://www.organicsoilwholesale.com/giftcard/c/123456789'), '123456789');
  assert.equal(normalizeGiftCardCode('SSW-PREVIEW-ONLY'), null);
  assert.equal(normalizeGiftCardCode('123456'), null);
  assert.equal(formatGiftCardCode('123456789'), '123-456-789');
  assert.equal(giftCardQrPayload('123-456-789'), 'https://www.organicsoilwholesale.com/giftcard/c/123456789');
  const code = generateGiftCardCode(() => 0);
  assert.match(code, /^\d{9}$/);
  assert.notEqual(code, '000000000');
  assert.equal(repEarningsCents(399999), 10000);
  assert.equal(repEarningsCents(200000), 10000);
  assert.equal(repEarningsCents(199999), 0);
});

test('redemption math applies after the amount due, including a card minimum', () => {
  const partial = allocateGiftCardTender({
    amountDueCents: 15000,
    cards: [{ code: '123-456-789', availableCents: 4000, status: 'active' }],
  });
  assert.equal(partial.ok, true);
  assert.equal(partial.appliedCents, 4000);
  assert.equal(partial.amountDueCents, 11000);

  const covered = allocateGiftCardTender({
    amountDueCents: 5000,
    cards: [
      { code: '123456789', availableCents: 3000, status: 'active' },
      { code: '123456780', availableCents: 8000, status: 'active' },
    ],
  });
  assert.equal(covered.amountDueCents, 0);
  assert.equal(covered.applied.length, 2);

  const duplicate = allocateGiftCardTender({
    amountDueCents: 5000,
    cards: [
      { code: '123-456-789', availableCents: 5000 },
      { code: '123456789', availableCents: 5000 },
    ],
  });
  assert.equal(duplicate.ok, false);

  const pullback = allocateGiftCardTender({
    amountDueCents: 10030,
    cards: [{ code: '123456789', availableCents: 10000, status: 'active' }],
  });
  assert.equal(pullback.ok, true);
  assert.equal(pullback.amountDueCents, 50);
  assert.equal(pullback.appliedCents, 9980);

  assert.equal(cartContainsGiftCard([{ name: "Simon's Gold" }]), false);
  assert.equal(cartContainsGiftCard([{ name: 'Holiday gift card' }]), true);
  assert.deepEqual(readGiftCardCodes({}), []);
});

test('fulfillment is idempotent and holds an over-limit purchase for staff', () => {
  const purchase = {
    id: 'p1',
    status: 'pending',
    quantity: 1,
    faceValueCents: 2500,
    buyerEmail: 'buyer@example.com',
    recipientEmail: 'buyer@example.com',
    stripeCustomerId: 'cus_same',
  };
  const first = commitGiftCardPurchase([purchase], [], {
    purchaseId: 'p1',
    codes: ['123456789'],
    now: '2026-12-20T12:00:00-07:00',
  });
  assert.equal(first.ok, true);
  assert.equal(first.shouldEmail, true);
  assert.equal(first.cards.length, 1);
  const second = commitGiftCardPurchase(
    [{ ...purchase, status: 'paid' }],
    first.cards,
    { purchaseId: 'p1', codes: ['123456780'] },
  );
  assert.equal(second.already, true);
  assert.equal(second.shouldEmail, false);

  const over = commitGiftCardPurchase(
    [purchase, { id: 'p0', status: 'paid', quantity: 1, faceValueCents: 250000, buyerEmail: 'other@example.com', stripeCustomerId: 'cus_same' }],
    [],
    { purchaseId: 'p1', codes: ['123456789'] },
  );
  assert.equal(over.overLimit, true);
  assert.equal(over.cards.length, 0);
  assert.equal(over.purchase.reviewFlag, 'over_limit');

  const forced = commitGiftCardPurchase(
    [{ ...purchase, status: 'paid', reviewFlag: 'over_limit' }],
    [],
    { purchaseId: 'p1', codes: ['123456789'], force: true },
  );
  assert.equal(forced.cards.length, 1);
  assert.equal(forced.purchase.reviewFlag, null);
  assert.equal(claimEmailSend([{ purchaseId: 'p1', kind: 'recipient', status: 'sent' }], { purchaseId: 'p1', kind: 'recipient' }).send, false);
});

test('offer payload and checkout wiring stay on the public store', () => {
  const view = resolveGiftCardView({
    now: at('2026-12-20T12:00:00-07:00'),
    env: { VERCEL_ENV: 'production' },
  });
  const payload = buildGiftCardOfferPayload(view);
  assert.equal(payload.samplePayCents, 80000);
  assert.deepEqual(payload.quickPicksCents, GIFT_CARD_AMOUNT.quickPicksCents);
  assert.equal(payload.minCents, GIFT_CARD_AMOUNT.minCents);
  assert.equal(payload.maxCents, GIFT_CARD_AMOUNT.maxCents);
  assert.equal(payload.stepCents, GIFT_CARD_AMOUNT.stepCents);
  assert.equal(payload.capCents, GIFT_CARD_AMOUNT.maxCents);
  assert.equal(payload.promoActive, true);
  assert.equal(payload.theme, 'christmas');
  assert.equal(payload.banner.title, 'Holiday gift cards');
  assert.equal(payload.previewControls, false);

  const checkout = readFileSync(new URL('../api/index.js', import.meta.url), 'utf8');
  assert.match(checkout, /if \(giftCardCodes\.length && totalCents > 0 && discountPercent < 100\)/);
  assert.match(checkout, /metadata\?\.type === 'gift_card'/);
  assert.match(checkout, /gift_card_purchase_id/);
  assert.equal(checkout.includes("metadata: {\n          type: 'gift_card'"), false);
  const publicRead = checkout.indexOf('giftCardPublicRead');
  const databaseClient = checkout.indexOf('const db = await getSupabase();', publicRead);
  assert.ok(publicRead > 0 && databaseClient > publicRead);

  const garden = readFileSync(new URL('../api/garden-offer.js', import.meta.url), 'utf8');
  assert.equal(garden.includes('giftCard'), false);
  assert.equal(garden.includes('https://sswworld.com/api/garden-bed'), true);

  const service = readFileSync(new URL('../shared/giftCardService.js', import.meta.url), 'utf8');
  assert.equal(service.includes(".from('orders')"), false);
  assert.equal(service.includes('myorganicsoil.com'), false);
  assert.match(service, /staffBooth/);
});
