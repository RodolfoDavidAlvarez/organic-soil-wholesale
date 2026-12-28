/**
 * SSW Holiday Gift Card — dates, price, codes, redemption math, and email HTML.
 *
 * Phoenix (America/Phoenix, UTC-7, no DST) is the only clock that matters.
 * Public discount: 2026-12-15 00:00 through 2027-01-30 23:59 Phoenix.
 * From 2027-01-31 00:00 the public price is the loaded face value.
 * Signed-in staff may keep the 80% booth price through 2027-02-01 23:59 Phoenix.
 * Buyers pick $50, $100, $250, $500, $1,000, or $2,500. The server still
 * accepts any multiple of $50 from $50 to $2,500. The customer pays 80%
 * during a promo phase and face value otherwise. The server computes the price.
 * A $50 card is $40.00 during the promo.
 *
 * QR payload (exact): https://www.organicsoilwholesale.com/giftcard/c/<9 digits>
 * Example: https://www.organicsoilwholesale.com/giftcard/c/123456789
 * The human-readable form is 123-456-789. Storage is the 9 digits.
 *
 * Production checkout price always uses the real server time. A preview key
 * can change the theme (and, on a non-production deploy, the displayed price).
 * It cannot change what production charges.
 */

import { GIFT_CARD_OG_PATH, giftCardCreativeUrl } from './giftCardCreatives.js';

export const GIFT_CARD_MIN_CENTS = 5000;
export const GIFT_CARD_STEP_CENTS = 5000;
export const GIFT_CARD_CAP_CENTS = 250000;
export const GIFT_CARD_QUICK_PICKS_CENTS = Object.freeze([5000, 10000, 25000, 50000, 100000, 250000]);
/** Single amount rule. Clients and `/api/gift-cards/offer` read this object. */
export const GIFT_CARD_AMOUNT = Object.freeze({
  minCents: GIFT_CARD_MIN_CENTS,
  maxCents: GIFT_CARD_CAP_CENTS,
  stepCents: GIFT_CARD_STEP_CENTS,
  quickPicksCents: GIFT_CARD_QUICK_PICKS_CENTS,
});
export const GIFT_CARD_AMOUNT_ERROR = 'Choose a multiple of $50 from $50 to $2,500.';
export const GIFT_CARD_PICK_LABEL = '$50, $100, $250, $500, $1,000, or $2,500';

export function isAllowedGiftCardFaceCents(faceCents) {
  const face = Number(faceCents);
  return Number.isInteger(face)
    && face >= GIFT_CARD_AMOUNT.minCents
    && face <= GIFT_CARD_AMOUNT.maxCents
    && face % GIFT_CARD_AMOUNT.stepCents === 0;
}
export const GIFT_CARD_REP_CASH_STEP_CENTS = 200000;
export const GIFT_CARD_REP_EARN_CENTS = 10000;
export const GIFT_CARD_MESSAGE_MAX = 250;
export const GIFT_CARD_MAX_PER_ORDER = 5;
export const STRIPE_MINIMUM_CHARGE_CENTS = 50;
/** @deprecated Fixed $100 cards were replaced by a variable load. */
export const GIFT_CARD_FACE_CENTS = 10000;
export const GIFT_CARD_PROMO_CENTS = 8000;
export const GIFT_CARD_PUBLIC_PHONE_DISPLAY = '(623) 263-3386';
export const GIFT_CARD_PUBLIC_PHONE_TEL = 'tel:+16232633386';
export const GIFT_CARD_YARD = '1634 N 19th Ave, Phoenix, AZ 85009';
export const GIFT_CARD_SITE = 'https://www.organicsoilwholesale.com';
export const GIFT_CARD_PREVIEW_COOKIE = 'osw_gc_preview';

export const GIFT_CARD_PROGRAM = Object.freeze({
  timeZone: 'America/Phoenix',
  salesOpenAt: '2026-12-15T00:00:00-07:00',
  christmasEndsAt: '2026-12-26T00:00:00-07:00',
  promoEndsAt: '2027-01-31T00:00:00-07:00',
  showEndsAt: '2027-02-02T00:00:00-07:00',
  publicOfferEndsLabel: 'January 30',
  showEndsLabel: 'February 1',
  enabled: true,
});

/** Known yard reps. Unknown slugs are ignored, not rejected. */
export const GIFT_CARD_REPS = Object.freeze([
  { slug: 'sabrina', name: 'Sabrina Moses' },
  { slug: 'astrid', name: 'Astrid Lopez' },
  { slug: 'rodolfo', name: 'Rodolfo Alvarez' },
  { slug: 'jonathan', name: 'Jonathan Carrasco' },
  { slug: 'vanessa', name: 'Vanessa Martinez' },
]);

const PREVIEW_INSTANTS = Object.freeze({
  prelaunch: '2026-12-14T12:00:00-07:00',
  christmas: '2026-12-20T12:00:00-07:00',
  new_year: '2027-01-05T12:00:00-07:00',
  show: '2027-01-31T15:00:00-07:00',
  full_value: '2027-02-03T12:00:00-07:00',
});

const toMs = (value) => (value instanceof Date ? value.getTime() : new Date(value).getTime());

export function isProductionPricingEnv(env = defaultEnv()) {
  const vercel = String(env?.VERCEL_ENV || '').trim().toLowerCase();
  if (vercel === 'production') return true;
  if (vercel === 'preview' || vercel === 'development') return false;
  return String(env?.NODE_ENV || '').trim().toLowerCase() === 'production';
}

/** Theme preview is allowed on Vercel preview/dev and for a verified admin. */
export function canPreviewGiftCardTheme(env = defaultEnv(), isAdmin = false) {
  if (isAdmin) return true;
  return !isProductionPricingEnv(env);
}

function defaultEnv() {
  return (typeof process !== 'undefined' && process.env) || {};
}

function phaseShell(extra) {
  return {
    salesOpen: false,
    promoActive: false,
    channel: 'public',
    ...extra,
  };
}

export function resolveGiftCardPhase(now = new Date(), program = GIFT_CARD_PROGRAM, options = {}) {
  const channel = options.channel === 'booth' ? 'booth' : 'public';
  const t = toMs(now);
  const closed = phaseShell({
    phase: 'prelaunch',
    theme: 'prelaunch',
    channel,
  });
  if (!program.enabled || !Number.isFinite(t)) return { ...closed, phase: 'closed' };
  if (t < Date.parse(program.salesOpenAt)) return closed;
  if (t < Date.parse(program.christmasEndsAt)) {
    return phaseShell({ phase: 'christmas', theme: 'christmas', salesOpen: true, promoActive: true, channel });
  }
  if (t < Date.parse(program.promoEndsAt)) {
    return phaseShell({ phase: 'new_year', theme: 'new_year', salesOpen: true, promoActive: true, channel });
  }
  if (channel === 'booth' && t < Date.parse(program.showEndsAt)) {
    return phaseShell({
      phase: 'show_extension',
      theme: 'show',
      salesOpen: true,
      promoActive: true,
      channel: 'booth',
    });
  }
  return phaseShell({
    phase: 'full_value',
    theme: 'evergreen',
    salesOpen: true,
    promoActive: false,
    channel,
  });
}

export function normalizePreviewKey(value) {
  const key = String(value || '').trim().toLowerCase().replace(/-/g, '_');
  if (key === 'after_sale' || key === 'aftersale' || key === 'evergreen') return 'full_value';
  if (key === 'newyear') return 'new_year';
  if (key === 'show_weekend' || key === 'booth' || key === 'garden_show' || key === 'home_garden') return 'show';
  if (Object.prototype.hasOwnProperty.call(PREVIEW_INSTANTS, key)) return key;
  return null;
}

export function previewInstant(key) {
  const normalized = normalizePreviewKey(key);
  if (!normalized) return null;
  return new Date(PREVIEW_INSTANTS[normalized]);
}

/**
 * Display follows the preview key only when the caller is allowed to preview.
 * Money in production always follows `now`, even for an admin preview.
 */
export function resolveGiftCardView({
  now = new Date(),
  previewKey = null,
  env = defaultEnv(),
  isAdmin = false,
  program = GIFT_CARD_PROGRAM,
} = {}) {
  const real = resolveGiftCardPhase(now, program, { channel: 'public' });
  const productionPricing = isProductionPricingEnv(env);
  const previewControls = canPreviewGiftCardTheme(env, isAdmin);
  const key = previewControls ? normalizePreviewKey(previewKey) : null;
  const previewNow = key ? previewInstant(key) : null;
  const display = previewNow
    ? resolveGiftCardPhase(previewNow, program, { channel: key === 'show' ? 'booth' : 'public' })
    : real;
  const publicDisplay = display.phase === 'show_extension'
    ? resolveGiftCardPhase(previewNow || now, program, { channel: 'public' })
    : display;
  const pricing = productionPricing ? real : publicDisplay;
  return {
    real,
    display,
    pricing,
    previewControls,
    previewKey: key,
    previewActive: Boolean(key),
    pricingFollowsPreview: !productionPricing && Boolean(key),
    productionPricing,
  };
}

export function quoteGiftCardLoad(faceCents, phase) {
  const face = Math.round(Number(faceCents) || 0);
  if (!isAllowedGiftCardFaceCents(face)) {
    return { ok: false, status: 400, error: GIFT_CARD_AMOUNT_ERROR };
  }
  const payCents = phase?.promoActive ? (face * 4) / 5 : face;
  return { ok: true, faceCents: face, payCents, promoActive: Boolean(phase?.promoActive) };
}

export function repEarningsCents(cashCollectedCents) {
  const cash = Math.max(0, Math.round(Number(cashCollectedCents) || 0));
  return Math.floor(cash / GIFT_CARD_REP_CASH_STEP_CENTS) * GIFT_CARD_REP_EARN_CENTS;
}

export function giftCardQrPayload(code) {
  const digits = normalizeGiftCardCode(code);
  if (!digits) return null;
  return `${GIFT_CARD_SITE}/giftcard/c/${digits}`;
}

export function formatGiftCardCode(code) {
  const digits = normalizeGiftCardCode(code);
  if (!digits) return '';
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6, 9)}`;
}

export function resolveBoothSale({ now = new Date(), previewKey = null, env = defaultEnv(), isStaff = false, program = GIFT_CARD_PROGRAM } = {}) {
  if (!isStaff) return { ok: false, status: 401, error: 'Staff sign-in is required for the booth price.' };
  const productionPricing = isProductionPricingEnv(env);
  if (productionPricing) {
    const phase = resolveGiftCardPhase(now, program, { channel: 'booth' });
    if (!phase.salesOpen) return { ok: false, status: 403, error: 'Gift cards go on sale December 15.' };
    return { ok: true, phase, pricingFollowsPreview: false };
  }
  const key = normalizePreviewKey(previewKey);
  const when = key ? previewInstant(key) : now;
  const phase = resolveGiftCardPhase(when, program, { channel: key === 'show' || !key ? 'booth' : 'public' });
  if (!phase.salesOpen) return { ok: false, status: 403, error: 'Gift cards go on sale December 15.' };
  return { ok: true, phase, pricingFollowsPreview: Boolean(key) };
}

export function moneyLabel(cents) {
  const amount = Math.round(Number(cents) || 0) / 100;
  const whole = Number.isInteger(amount);
  return amount.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  });
}

/** The badge, the price line, and the summary use one result so they cannot disagree. */
export function giftCardPricePresentation({
  faceCents = 0,
  promoActive = false,
  salesOpen = false,
  amountReady = false,
} = {}) {
  const face = Math.round(Number(faceCents) || 0);
  const ready = Boolean(amountReady) && isAllowedGiftCardFaceCents(face);
  const open = Boolean(salesOpen);
  const promo = open && Boolean(promoActive);
  const payCents = ready ? (promo ? (face * 4) / 5 : face) : 0;
  const saveCents = ready && promo ? face - payCents : 0;
  const launchPayCents = ready ? (face * 4) / 5 : 0;
  const launchSaveCents = ready ? face - launchPayCents : 0;
  let line = GIFT_CARD_AMOUNT_ERROR;
  if (!open) line = 'Opens Dec 15, 20% off at launch.';
  else if (ready) line = `You pay ${moneyLabel(payCents)} for a ${moneyLabel(face)} card.`;
  return {
    showBadge: promo,
    savingsLabel: promo ? '20% off' : null,
    line,
    payCents,
    saveCents,
    launchPayCents,
    launchSaveCents,
    displayPayCents: !open ? launchPayCents : payCents,
    displaySaveCents: !open ? launchSaveCents : saveCents,
  };
}

export function formatUsd(cents) {
  const amount = Math.round(Number(cents) || 0) / 100;
  return amount.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}

export function giftCardCopy(phase) {
  const sample = quoteGiftCardLoad(100000, { promoActive: phase.promoActive || phase.theme === 'prelaunch' });
  const samplePay = moneyLabel(sample.payCents || 100000);
  if (phase.theme === 'prelaunch' || phase.phase === 'closed') {
    return {
      eyebrow: 'Opens December 15',
      headline: 'A gift that grows.',
      offerTitle: 'Gift card',
      savingsLabel: null,
      endsLabel: null,
      lede: `A gift card for the ones you love. Opens December 15, with 20% off at launch. Choose ${GIFT_CARD_PICK_LABEL}.`,
      button: 'Available December 15',
      banner: null,
    };
  }
  if (phase.theme === 'christmas') {
    return {
      eyebrow: 'Merry Christmas',
      headline: 'A gift that grows.',
      offerTitle: 'Pay 80% of the card you pick',
      savingsLabel: '20% off',
      endsLabel: `Offer ends ${GIFT_CARD_PROGRAM.publicOfferEndsLabel}`,
      lede: `A gift card for the ones you love. Load $1,000, pay ${samplePay}. Choose ${GIFT_CARD_PICK_LABEL}.`,
      button: 'Buy gift card',
      banner: {
        title: 'Holiday gift cards',
        body: `Pay 80% of $50 to $2,500. Offer ends ${GIFT_CARD_PROGRAM.publicOfferEndsLabel}.`,
      },
    };
  }
  if (phase.theme === 'new_year') {
    return {
      eyebrow: 'Happy New Year',
      headline: 'A gift that grows.',
      offerTitle: 'Pay 80% of the card you pick',
      savingsLabel: '20% off',
      endsLabel: `Offer ends ${GIFT_CARD_PROGRAM.publicOfferEndsLabel}`,
      lede: `Start the year in the garden. Load $1,000, pay ${samplePay}. Choose ${GIFT_CARD_PICK_LABEL}. Offer ends ${GIFT_CARD_PROGRAM.publicOfferEndsLabel}.`,
      button: 'Buy gift card',
      banner: {
        title: 'New Year gift cards',
        body: `Pay 80% of $50 to $2,500. Offer ends ${GIFT_CARD_PROGRAM.publicOfferEndsLabel}.`,
      },
    };
  }
  if (phase.theme === 'show') {
    return {
      eyebrow: 'Home & Garden Show',
      headline: 'A gift that grows.',
      offerTitle: 'Staff booth price: pay 80%',
      savingsLabel: '20% off',
      endsLabel: `Booth price ends ${GIFT_CARD_PROGRAM.showEndsLabel}`,
      lede: `Signed-in staff choose ${GIFT_CARD_PICK_LABEL} at 80% through ${GIFT_CARD_PROGRAM.showEndsLabel}. Load $1,000, pay ${samplePay}. The public price is face value.`,
      button: 'Sell gift card',
      banner: {
        title: 'Show weekend',
        body: `Staff booth price is 80% through ${GIFT_CARD_PROGRAM.showEndsLabel}.`,
      },
    };
  }
  return {
    eyebrow: 'Soil Seed & Water',
    headline: 'A gift that grows.',
    offerTitle: 'Gift card',
    savingsLabel: null,
    endsLabel: null,
    lede: `Choose ${GIFT_CARD_PICK_LABEL}. Buy it online and it arrives by email. No expiration.`,
    button: 'Buy gift card',
    banner: null,
  };
}

export function buildGiftCardOfferPayload(view) {
  const priceCopy = giftCardCopy(view.pricing);
  const displayCopy = giftCardCopy(view.display);
  const sample = quoteGiftCardLoad(100000, view.pricing);
  const pricingNote = view.display.phase === 'show_extension'
    ? 'Show weekend is a staff booth price. Public checkout charges face value from January 31.'
    : view.previewActive && !view.pricingFollowsPreview
      ? `Previewing the ${labelForTheme(view.display.theme)} look. Live public checkout uses today's price.`
      : view.pricingFollowsPreview
        ? 'Preview deployment: the public price shown is the price this phase would charge. Nothing is sent from the email preview.'
        : null;
  return {
    salesOpen: view.pricing.salesOpen,
    theme: view.display.theme,
    phase: view.pricing.phase,
    displayPhase: view.display.phase,
    promoActive: view.pricing.promoActive,
    minCents: GIFT_CARD_AMOUNT.minCents,
    maxCents: GIFT_CARD_AMOUNT.maxCents,
    capCents: GIFT_CARD_AMOUNT.maxCents,
    stepCents: GIFT_CARD_AMOUNT.stepCents,
    quickPicksCents: GIFT_CARD_AMOUNT.quickPicksCents,
    sampleFaceCents: 100000,
    samplePayCents: sample.payCents,
    offerEndsLabel: view.pricing.promoActive ? GIFT_CARD_PROGRAM.publicOfferEndsLabel : null,
    eyebrow: displayCopy.eyebrow,
    headline: displayCopy.headline,
    offerTitle: priceCopy.offerTitle,
    savingsLabel: view.pricing.promoActive && view.pricing.salesOpen ? '20% off' : null,
    endsLabel: priceCopy.endsLabel,
    lede: view.pricingFollowsPreview || !view.previewActive ? displayCopy.lede : priceCopy.lede,
    buttonLabel: view.pricing.salesOpen ? priceCopy.button : 'Available December 15',
    banner: view.display.promoActive && view.display.theme !== 'show' ? displayCopy.banner : null,
    artTheme: view.display.theme,
    previewControls: view.previewControls,
    previewActive: view.previewActive,
    previewKey: view.previewKey,
    pricingFollowsPreview: view.pricingFollowsPreview,
    pricingNote,
    reps: GIFT_CARD_REPS.map((rep) => ({ slug: rep.slug, name: rep.name })),
    phoneDisplay: GIFT_CARD_PUBLIC_PHONE_DISPLAY,
    phoneTel: GIFT_CARD_PUBLIC_PHONE_TEL,
    yard: GIFT_CARD_YARD,
    ogImage: `${GIFT_CARD_SITE}${GIFT_CARD_OG_PATH}`,
  };
}

function labelForTheme(theme) {
  if (theme === 'prelaunch') return 'pre-launch';
  if (theme === 'christmas') return 'Christmas';
  if (theme === 'new_year') return 'New Year';
  if (theme === 'show') return 'Show weekend';
  return 'after-sale';
}

export function normalizeEmail(value) {
  const email = String(value || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) return null;
  return email;
}

export function oneLine(value, max) {
  return String(value || '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

export function normalizeRepSlug(value) {
  const slug = String(value || '').trim().toLowerCase();
  if (!GIFT_CARD_REPS.some((rep) => rep.slug === slug)) return null;
  return slug;
}

export function normalizeGiftCardCode(input) {
  const raw = String(input || '').trim();
  if (!raw || /preview/i.test(raw)) return null;
  const fromUrl = raw.match(/\/giftcard\/c\/(\d{9})(?:\b|\/|$)/i);
  const digits = (fromUrl ? fromUrl[1] : raw).replace(/\D/g, '');
  if (!/^\d{9}$/.test(digits) || digits === '000000000' || digits === '000000123') return null;
  return digits;
}

export function readGiftCardCodes(body) {
  if (!body || typeof body !== 'object') return [];
  const raw = body.giftCardCodes ?? body.giftCardCode ?? body.gift_card_code;
  const list = Array.isArray(raw) ? raw : raw == null || raw === '' ? [] : [raw];
  return list.map(normalizeGiftCardCode).filter(Boolean);
}

function randomIndex(max) {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.getRandomValues) {
    throw new Error('A cryptographic random source is required to create gift card codes.');
  }
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  let value = 0;
  do {
    cryptoApi.getRandomValues(buf);
    value = buf[0];
  } while (value >= limit);
  return value % max;
}

export function generateGiftCardCode(randomInt = randomIndex) {
  let value = randomInt(1000000000);
  if (value === 0 || value === 123) value = randomInt(999999876) + 124;
  return String(value).padStart(9, '0');
}

export function generateGiftCardCodes(quantity, randomInt = randomIndex) {
  const codes = new Set();
  while (codes.size < quantity) codes.add(generateGiftCardCode(randomInt));
  return [...codes];
}

export function purchaseCapDecision({
  paidFaceCents = 0,
  faceValueCents,
  capCents = GIFT_CARD_CAP_CENTS,
} = {}) {
  const requested = Math.round(Number(faceValueCents) || 0);
  if (!isAllowedGiftCardFaceCents(requested) || requested > capCents) {
    return { ok: false, status: 400, error: GIFT_CARD_AMOUNT_ERROR };
  }
  const paid = Math.max(0, Math.round(Number(paidFaceCents) || 0));
  const remaining = capCents - paid;
  if (requested > remaining) {
    const canBuy = Math.max(0, Math.floor(Math.max(0, remaining) / faceValueCents));
    const loadable = Math.floor(Math.max(0, remaining) / GIFT_CARD_AMOUNT.stepCents) * GIFT_CARD_AMOUNT.stepCents;
    return {
      ok: false,
      status: 400,
      remainingCents: Math.max(0, remaining),
      canBuy,
      error: loadable < GIFT_CARD_AMOUNT.minCents
        ? 'This customer is already at the $2,500 gift card limit.'
        : `This customer can load ${moneyLabel(loadable)} more before the $2,500 limit.`,
    };
  }
  return { ok: true, requestedCents: requested, remainingAfterCents: remaining - requested };
}

export function cartContainsGiftCard(items) {
  return (Array.isArray(items) ? items : []).some((item) => (
    /gift\s*card|giftcard|e-?gift/i.test(`${item?.name || ''} ${item?.productName || ''} ${item?.format || ''} ${item?.sizeOption || ''}`)
  ));
}

export function allocateGiftCardTender({ amountDueCents, cards } = {}) {
  const due = Math.round(Number(amountDueCents) || 0);
  if (!Number.isInteger(due) || due <= 0) {
    return { ok: false, status: 400, error: 'This order does not need a gift card.' };
  }
  if (!Array.isArray(cards) || cards.length === 0) {
    return { ok: false, status: 400, error: 'Enter a gift card code.' };
  }
  if (cards.length > GIFT_CARD_MAX_PER_ORDER) {
    return { ok: false, status: 400, error: `Use up to ${GIFT_CARD_MAX_PER_ORDER} gift cards on an order.` };
  }
  const seen = new Set();
  const normalized = [];
  for (const card of cards) {
    const code = normalizeGiftCardCode(card?.code ?? card);
    if (!code) return { ok: false, status: 400, error: 'Check the gift card code and try again.' };
    if (seen.has(code)) return { ok: false, status: 400, error: 'Enter each gift card once.' };
    seen.add(code);
    if (card?.status && card.status !== 'active') {
      return { ok: false, status: 400, error: 'This gift card cannot be used.' };
    }
    const availableCents = Math.round(Number(card?.availableCents ?? card?.balanceCents) || 0);
    if (!Number.isInteger(availableCents) || availableCents < 0) {
      return { ok: false, status: 400, error: 'Gift card balance is not valid.' };
    }
    normalized.push({ code, availableCents });
  }

  let remaining = due;
  const applied = [];
  for (const card of normalized) {
    if (remaining === 0) {
      return { ok: false, status: 400, error: 'That order is already covered. Remove the extra gift card.' };
    }
    if (card.availableCents <= 0) {
      return { ok: false, status: 400, error: 'That gift card has no balance left.' };
    }
    const take = Math.min(card.availableCents, remaining);
    applied.push({ code: card.code, amountCents: take, balanceAfterCents: card.availableCents - take });
    remaining -= take;
  }

  if (remaining > 0 && remaining < STRIPE_MINIMUM_CHARGE_CENTS) {
    const last = applied[applied.length - 1];
    const shortfall = STRIPE_MINIMUM_CHARGE_CENTS - remaining;
    if (!last || last.amountCents <= shortfall) {
      return {
        ok: false,
        status: 400,
        error: 'The remaining balance is below the card payment minimum. Call the yard and we will finish the order.',
      };
    }
    last.amountCents -= shortfall;
    last.balanceAfterCents += shortfall;
    remaining += shortfall;
  }

  const usable = applied.filter((row) => row.amountCents > 0);
  if (!usable.length) return { ok: false, status: 400, error: 'That gift card has no balance left.' };
  const appliedCents = usable.reduce((sum, row) => sum + row.amountCents, 0);
  return { ok: true, applied: usable, appliedCents, amountDueCents: due - appliedCents };
}

export function giftCardTenderNote(applied) {
  const lines = (applied || []).map((row) => (
    `Gift card tender: ${row.code} applied ${formatUsd(row.amountCents)}; remaining card balance ${formatUsd(row.balanceAfterCents)}.`
  ));
  return lines.join('\n');
}

export function combinedCheckoutCouponParams(amountCents, giftCardCents) {
  const amount = Math.round(Number(amountCents) || 0);
  const gift = Math.round(Number(giftCardCents) || 0);
  if (amount <= 0 || gift <= 0 || gift > amount) {
    throw new Error('Gift card coupon amount is not valid.');
  }
  return {
    amount_off: amount,
    currency: 'usd',
    duration: 'once',
    max_redemptions: 1,
    name: amount === gift ? 'Gift card' : 'Discounts and gift card',
    metadata: {
      purpose: 'gift_card',
      gift_card_cents: String(gift),
      other_cents: String(amount - gift),
    },
  };
}

export function loadCentsFromBody(body) {
  if (body?.faceValueCents != null && body.faceValueCents !== '') return Math.round(Number(body.faceValueCents));
  if (body?.loadCents != null && body.loadCents !== '') return Math.round(Number(body.loadCents));
  if (body?.amountDollars != null && body.amountDollars !== '') return Math.round(Number(body.amountDollars) * 100);
  return NaN;
}

export function lastNameOf(name) {
  const parts = oneLine(name, 80).toLowerCase().split(' ').filter(Boolean);
  return parts.at(-1) || '';
}

export function balanceChallengeMatches(purchase, { email, lastName } = {}) {
  const wantedEmail = normalizeEmail(email);
  const wantedLast = oneLine(lastName, 40).toLowerCase();
  if (!wantedEmail && !wantedLast) return false;
  if (wantedEmail && wantedEmail === normalizeEmail(purchase?.buyerEmail || purchase?.buyer_email)) return true;
  const actual = lastNameOf(purchase?.buyerName || purchase?.buyer_name);
  return Boolean(wantedLast && actual && wantedLast === actual);
}

export function validateGiftCardPurchase(body, { phase, repSlug } = {}) {
  if (!phase?.salesOpen) {
    return { ok: false, status: 403, error: 'Gift cards go on sale December 15.' };
  }
  const quoted = quoteGiftCardLoad(loadCentsFromBody(body), phase);
  if (!quoted.ok) return quoted;
  const cap = purchaseCapDecision({ faceValueCents: quoted.faceCents });
  if (!cap.ok) return cap;
  const buyerName = oneLine(body?.buyerName, 80);
  const buyerEmail = normalizeEmail(body?.buyerEmail);
  if (!buyerName) return { ok: false, status: 400, error: 'Enter the buyer name.' };
  if (!buyerEmail) return { ok: false, status: 400, error: 'Enter a valid buyer email.' };
  const buyerPhone = oneLine(body?.buyerPhone, 40);
  if (buyerPhone && !/^[0-9+().\-\s]{7,40}$/.test(buyerPhone)) {
    return { ok: false, status: 400, error: 'Enter a valid phone number or leave it blank.' };
  }
  const recipientType = body?.recipientType === 'friend' ? 'friend' : body?.recipientType === 'self' ? 'self' : null;
  if (!recipientType) return { ok: false, status: 400, error: 'Choose who this gift card is for.' };
  let recipientName = buyerName;
  let recipientEmail = buyerEmail;
  let senderName = buyerName;
  let message = oneLine(body?.message, GIFT_CARD_MESSAGE_MAX + 1);
  if (message.length > GIFT_CARD_MESSAGE_MAX) {
    return { ok: false, status: 400, error: 'Keep the message to 250 characters.' };
  }
  if (recipientType === 'friend') {
    recipientName = oneLine(body?.recipientName, 80);
    recipientEmail = normalizeEmail(body?.recipientEmail);
    senderName = oneLine(body?.senderName, 80);
    if (!recipientName) return { ok: false, status: 400, error: 'Enter the recipient name.' };
    if (!recipientEmail) return { ok: false, status: 400, error: 'Enter a valid recipient email.' };
    if (!senderName) return { ok: false, status: 400, error: 'Enter your name so the recipient knows who it is from.' };
  } else {
    message = '';
  }
  return {
    ok: true,
    value: {
      buyerName,
      buyerEmail,
      buyerLastName: lastNameOf(buyerName),
      buyerPhone: buyerPhone || null,
      quantity: 1,
      faceValueCents: quoted.faceCents,
      unitPriceCents: quoted.payCents,
      totalPaidCents: quoted.payCents,
      phase: phase.phase,
      theme: phase.theme,
      recipientType,
      recipientName,
      recipientEmail,
      senderName,
      message: message || null,
      repSlug: normalizeRepSlug(repSlug ?? body?.repSlug),
    },
  };
}

export function maskEmail(email) {
  const normalized = normalizeEmail(email);
  if (!normalized) return 'the recipient';
  const [user, domain] = normalized.split('@');
  return `${user.slice(0, 1)}***@${domain}`;
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function readPreviewKeyFromRequest(url, cookieHeader) {
  const fromQuery = normalizePreviewKey(url?.searchParams?.get('gc_preview') || url?.searchParams?.get('preview'));
  if (fromQuery) return fromQuery;
  const cookies = String(cookieHeader || '').split(';');
  for (const part of cookies) {
    const [name, ...rest] = part.trim().split('=');
    if (name === GIFT_CARD_PREVIEW_COOKIE) return normalizePreviewKey(decodeURIComponent(rest.join('=')));
  }
  return null;
}

export function publicSiteOrigin(candidate) {
  const fallback = GIFT_CARD_SITE;
  try {
    const url = new URL(String(candidate || ''));
    const host = url.hostname.toLowerCase();
    const local = host === 'localhost' || host === '127.0.0.1';
    if (url.protocol !== 'https:' && !local) return fallback;
    if (
      host === 'organicsoilwholesale.com'
      || host === 'www.organicsoilwholesale.com'
      || local
      || host.endsWith('.vercel.app')
    ) {
      return url.origin;
    }
  } catch { /* use the public site */ }
  return fallback;
}

const THEME_EMAIL = {
  prelaunch: { band: '#183a23', accent: '#b38a58', paper: '#f7f3ea', ink: '#183a23', wash: '#efe6d4', kicker: 'Opens December 15' },
  christmas: { band: '#6f2430', accent: '#e8d3a8', paper: '#fbf6ee', ink: '#3a1720', wash: '#f3e1e4', kicker: 'Merry Christmas' },
  new_year: { band: '#10261c', accent: '#e8d3a8', paper: '#f6f3ea', ink: '#10261c', wash: '#e7efe4', kicker: 'Happy New Year' },
  evergreen: { band: '#183a23', accent: '#c6a15b', paper: '#f7f4ee', ink: '#183a23', wash: '#e7f0e6', kicker: 'Soil Seed & Water' },
  show: { band: '#183a23', accent: '#b38a58', paper: '#f7f3ea', ink: '#183a23', wash: '#efe6d4', kicker: 'Home & Garden Show' },
};

export function buildGiftCardRecipientEmail({
  theme = 'evergreen',
  recipientName,
  senderName,
  message,
  codes,
  faceValueCents = 10000,
  qrDataUrl = '',
  preview = false,
  assetOrigin = GIFT_CARD_SITE,
}) {
  const palette = THEME_EMAIL[theme] || THEME_EMAIL.evergreen;
  const cardArt = `<img src="${escapeHtml(giftCardCreativeUrl(theme, assetOrigin))}" width="560" alt="Soil Seed and Water gift card. A gift that grows." style="display:block;width:100%;max-width:560px;height:auto;border:0;" />`;
  const codeBlocks = (codes || []).map((code) => (
    `<p style="margin:14px 0 0;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:28px;letter-spacing:2px;font-weight:700;color:${palette.ink};">${escapeHtml(formatGiftCardCode(code) || code)}</p>`
  )).join('');
  const qr = qrDataUrl
    ? `<p style="margin:18px 0 0;"><img src="${escapeHtml(qrDataUrl)}" width="220" height="220" alt="Gift card QR code" style="display:block;width:220px;height:220px;" /></p>`
    : '';
  const note = message
    ? `<p style="margin:16px 0 0;font-size:16px;line-height:1.5;color:${palette.ink};">“${escapeHtml(message)}”</p>`
    : '';
  const subject = theme === 'christmas'
    ? 'A Christmas gift that grows'
    : theme === 'new_year'
      ? 'A New Year gift that grows'
      : 'A gift that grows';
  const html = emailShell({
    palette,
    preview,
    title: 'A gift that grows.',
    body: `
      ${cardArt}
      <p style="margin:16px 0 8px;font-size:13px;letter-spacing:.14em;text-transform:uppercase;color:${palette.band};font-weight:700;">${escapeHtml(palette.kicker)}</p>
      <h1 style="margin:0;font-size:32px;line-height:1.15;color:${palette.ink};">A gift that grows.</h1>
      <p style="margin:14px 0 0;font-size:16px;line-height:1.55;color:${palette.ink};">${escapeHtml(senderName || 'Someone')} sent you a ${escapeHtml(formatUsd(faceValueCents))} Soil Seed &amp; Water gift card.</p>
      ${note}
      <p style="margin:18px 0 0;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:${palette.band};font-weight:700;">Gift card code</p>
      ${codeBlocks}
      ${qr}
      <p style="margin:8px 0 0;font-size:13px;line-height:1.45;color:${palette.ink};">Staff scan the QR code or type the 9-digit number.</p>
      <p style="margin:18px 0 0;font-size:15px;line-height:1.5;color:${palette.ink};">No expiration. Redeem it online at organicsoilwholesale.com or at the yard, ${escapeHtml(GIFT_CARD_YARD)}.</p>
      <p style="margin:18px 0 0;"><a href="${GIFT_CARD_SITE}/giftcard/balance" style="display:inline-block;background:${palette.band};color:#fff;text-decoration:none;font-weight:700;border-radius:999px;padding:14px 22px;">Check your balance</a></p>
    `,
  });
  return { subject: preview ? `[Preview] ${subject}` : subject, html };
}

export function buildGiftCardReceiptEmail({
  theme = 'evergreen',
  buyerName,
  quantity,
  totalPaidCents,
  recipientEmail,
  recipientType,
  codes,
  reference,
  preview = false,
  overLimit = false,
  assetOrigin = GIFT_CARD_SITE,
}) {
  const palette = THEME_EMAIL[theme] || THEME_EMAIL.evergreen;
  const cardArt = `<img src="${escapeHtml(giftCardCreativeUrl(theme, assetOrigin))}" width="560" alt="Soil Seed and Water gift card. A gift that grows." style="display:block;width:100%;max-width:560px;height:auto;border:0;" />`;
  const who = recipientType === 'friend' ? escapeHtml(recipientEmail) : 'you';
  const codeBlock = recipientType === 'self' && codes?.length
    ? `<p style="margin:12px 0 0;font-size:14px;line-height:1.5;">Your code: ${codes.map((code) => escapeHtml(formatGiftCardCode(code) || code)).join(', ')}</p>`
    : '';
  const review = overLimit
    ? '<p style="margin:12px 0 0;font-size:15px;line-height:1.5;">We received your payment. A teammate will confirm the $2,500 limit before the card is emailed.</p>'
    : '';
  const html = emailShell({
    palette,
    preview,
    title: 'Gift card receipt',
    body: `
      ${cardArt}
      <h1 style="margin:16px 0 0;font-size:28px;line-height:1.2;color:${palette.ink};">Your gift card receipt</h1>
      <p style="margin:12px 0 0;font-size:16px;line-height:1.55;color:${palette.ink};">${escapeHtml(buyerName || 'Hello')}, we received ${escapeHtml(formatUsd(totalPaidCents))} for ${quantity} digital gift card${quantity === 1 ? '' : 's'}.</p>
      <p style="margin:12px 0 0;font-size:16px;line-height:1.55;color:${palette.ink};">Sent to ${who}. Reference ${escapeHtml(reference || '')}.</p>
      ${codeBlock}
      ${review}
      <p style="margin:12px 0 0;font-size:15px;line-height:1.5;color:${palette.ink};">Gift cards have no expiration.</p>
    `,
  });
  return { subject: preview ? '[Preview] Your Soil Seed & Water gift card receipt' : 'Your Soil Seed & Water gift card receipt', html };
}

export function buildGiftCardStaffEmail({ buyerEmail, quantity, totalPaidCents, faceValueCents = 0, repSlug, phase, reference, overLimit }) {
  const html = `<p>A gift card purchase was paid on organicsoilwholesale.com.</p>
    <ul>
      <li>Buyer: ${escapeHtml(buyerEmail)}</li>
      <li>Cards: ${quantity}</li>
      <li>Paid: ${escapeHtml(formatUsd(totalPaidCents))}</li>
      <li>Face value: ${escapeHtml(formatUsd(quantity * faceValueCents))}</li>
      <li>Rep: ${escapeHtml(repSlug || 'unassigned')}</li>
      <li>Phase: ${escapeHtml(phase || '')}</li>
      <li>Reference: ${escapeHtml(reference || '')}</li>
      ${overLimit ? '<li>Needs review: over the $2,500 limit. Cards were not issued.</li>' : ''}
    </ul>`;
  return { subject: overLimit ? 'Gift card needs review' : 'Gift card sold', html };
}

function emailShell({ palette, preview, title, body }) {
  const watermark = preview
    ? `<p style="margin:0 0 16px;padding:10px 12px;background:#fff4cc;border:1px solid #e0c36a;border-radius:8px;font-size:13px;font-weight:700;color:#5c4810;">Preview only. This email was not sent.</p>`
    : '';
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title></head>
  <body style="margin:0;padding:0;background:${palette.wash};">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${palette.wash};">
      <tr><td align="center" style="padding:24px 12px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${palette.paper};border-radius:18px;overflow:hidden;">
          <tr><td style="height:8px;background:${palette.band};font-size:0;line-height:0;">&nbsp;</td></tr>
          <tr><td style="padding:28px 24px 8px;font-family:Georgia,'Times New Roman',serif;">
            ${watermark}
            <p style="margin:0 0 18px;font-family:Arial,sans-serif;font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:${palette.accent};font-weight:700;">Soil Seed &amp; Water</p>
            ${body}
          </td></tr>
          <tr><td style="padding:8px 24px 28px;font-family:Arial,sans-serif;font-size:13px;line-height:1.5;color:#5c675f;">
            Questions? Call <a href="${GIFT_CARD_PUBLIC_PHONE_TEL}" style="color:${palette.band};">${GIFT_CARD_PUBLIC_PHONE_DISPLAY}</a>.
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body></html>`;
}

/** Pure issuance rules. Production applies the same rules inside gift_card_commit_purchase. */
export function commitGiftCardPurchase(purchases, cards, input) {
  const purchase = (purchases || []).find((row) => row.id === input.purchaseId);
  if (!purchase) return { ok: false, error: 'not_found' };
  const mine = (cards || []).filter((card) => card.purchaseId === purchase.id);
  const issuedEnough = mine.length >= purchase.quantity;
  if (purchase.status === 'paid' && issuedEnough) {
    return { ok: true, already: true, purchase, cards: mine, shouldEmail: false };
  }
  if (purchase.status === 'paid' && purchase.reviewFlag === 'over_limit' && !input.force) {
    return { ok: true, already: true, overLimit: true, purchase, cards: mine, shouldEmail: false };
  }
  if (input.force && purchase.reviewFlag !== 'over_limit') {
    return { ok: false, error: 'not_flagged' };
  }
  if (purchase.status !== 'pending' && !(purchase.status === 'paid' && input.force && purchase.reviewFlag === 'over_limit')) {
    return { ok: false, error: 'bad_status' };
  }
  const face = purchase.quantity * purchase.faceValueCents;
  const paidOther = (purchases || [])
    .filter((row) => row.id !== purchase.id && row.status === 'paid' && (
      row.buyerEmail === purchase.buyerEmail
      || (purchase.stripeCustomerId && row.stripeCustomerId === purchase.stripeCustomerId)
    ))
    .reduce((sum, row) => sum + row.quantity * row.faceValueCents, 0);
  const over = paidOther + face > GIFT_CARD_CAP_CENTS;
  if (over && !input.force) {
    return {
      ok: true,
      overLimit: true,
      shouldEmail: true,
      purchase: { ...purchase, status: 'paid', reviewFlag: 'over_limit', paidAt: input.now },
      cards: [],
    };
  }
  if (!Array.isArray(input.codes) || input.codes.length !== purchase.quantity) {
    return { ok: false, retry: true, error: 'code_count' };
  }
  const issued = input.codes.map((code) => ({
    code,
    purchaseId: purchase.id,
    initialValueCents: purchase.faceValueCents,
    balanceCents: purchase.faceValueCents,
    status: 'active',
    recipientEmail: purchase.recipientEmail,
  }));
  return {
    ok: true,
    already: false,
    overLimit: false,
    shouldEmail: true,
    purchase: { ...purchase, status: 'paid', reviewFlag: null, paidAt: input.now },
    cards: issued,
  };
}

export function claimEmailSend(log, { purchaseId, kind, now = Date.now() }) {
  const existing = (log || []).find((row) => row.purchaseId === purchaseId && row.kind === kind);
  if (existing?.status === 'sent') return { send: false, reason: 'sent' };
  if (existing?.status === 'sending' && now - Number(existing.startedAt || 0) < 120000) {
    return { send: false, reason: 'in_flight' };
  }
  return { send: true };
}
