/**
 * Gift card persistence, Stripe purchase sessions, email delivery, and
 * checkout holds. Pricing decisions stay in giftCardProgram.js.
 * Purchases are never inserted into public.orders.
 */

import { createHash } from 'node:crypto';
import { previewStripeDecision } from './stripePreview.js';
import {
  GIFT_CARD_CAP_CENTS,
  allocateGiftCardTender,
  balanceChallengeMatches,
  buildGiftCardReceiptEmail,
  buildGiftCardRecipientEmail,
  buildGiftCardStaffEmail,
  cartContainsGiftCard,
  claimEmailSend,
  escapeHtml,
  formatGiftCardCode,
  formatUsd,
  generateGiftCardCodes,
  giftCardQrPayload,
  giftCardTenderNote,
  isProductionPricingEnv,
  maskEmail,
  normalizeEmail,
  normalizeGiftCardCode,
  oneLine,
  publicSiteOrigin,
  purchaseCapDecision,
  readGiftCardCodes,
  repEarningsCents,
  resolveBoothSale,
  resolveGiftCardPhase,
  resolveGiftCardView,
  validateGiftCardPurchase,
  GIFT_CARD_REPS,
} from './giftCardProgram.js';
import { guardResend, resolveSswFrom, SSW_EMAIL_REPLY_TO } from './sswEmailFrom.js';
import { resolveCustomerEmail, devModeSubject, isOswDeveloperMode } from './developerMode.js';

const UNAVAILABLE = 'Gift cards are not available yet. Please try again shortly.';

function dbUnavailable(error) {
  const text = `${error?.code || ''} ${error?.message || ''} ${error?.details || ''}`;
  return /gift_card_|PGRST202|42883|42P01|schema cache|Could not find the function/i.test(text);
}

async function rpc(db, name, args) {
  const { data, error } = await db.rpc(name, args);
  if (error) {
    const wrapped = new Error(error.message || 'Gift card request failed');
    wrapped.cause = error;
    wrapped.unavailable = dbUnavailable(error);
    throw wrapped;
  }
  return data;
}

export async function paidFaceCents(db, buyerEmail, exceptPurchaseId = null, stripeCustomerId = null) {
  const load = async (column, value) => {
    let query = db
      .from('gift_card_purchases')
      .select('id, quantity, face_value_cents')
      .eq(column, value)
      .eq('status', 'paid');
    if (exceptPurchaseId) query = query.neq('id', exceptPurchaseId);
    const { data, error } = await query;
    if (error) {
      if (dbUnavailable(error)) {
        const wrapped = new Error(UNAVAILABLE);
        wrapped.unavailable = true;
        throw wrapped;
      }
      throw error;
    }
    return data || [];
  };
  const rows = await load('buyer_email', buyerEmail);
  if (stripeCustomerId) {
    for (const row of await load('stripe_customer_id', stripeCustomerId)) {
      if (!rows.some((existing) => existing.id === row.id)) rows.push(row);
    }
  }
  return rows.reduce((sum, row) => sum + Number(row.quantity || 0) * Number(row.face_value_cents || 0), 0);
}

export async function quoteCheckoutGiftCards({ db, body, items, totalCents, discountPercent }) {
  const codes = readGiftCardCodes(body);
  if (!codes.length) return { active: false };
  if (discountPercent >= 100 || !(totalCents > 0)) return { active: false };
  if (cartContainsGiftCard(items)) {
    return { active: true, ok: false, status: 400, error: 'A gift card cannot be used to buy a gift card.' };
  }
  const cards = [];
  for (const code of codes) {
    let balance;
    try {
      balance = await rpc(db, 'gift_card_balance', { p_code: code });
    } catch (error) {
      if (error.unavailable) return { active: true, ok: false, status: 503, error: UNAVAILABLE };
      throw error;
    }
    if (!balance?.found) return { active: true, ok: false, status: 400, error: 'Gift card not found.' };
    cards.push({
      code,
      status: balance.status,
      availableCents: balance.available_cents,
    });
  }
  const plan = allocateGiftCardTender({ amountDueCents: totalCents, cards });
  if (!plan.ok) return { active: true, ...plan };
  return { active: true, ok: true, ...plan };
}

export async function holdQuotedGiftCards(db, { orderId, applied }) {
  const held = [];
  for (const row of applied) {
    const result = await rpc(db, 'gift_card_hold', {
      p_code: row.code,
      p_amount_cents: row.amountCents,
      p_order_id: orderId,
      p_session_id: null,
    });
    if (!result?.ok) {
      await releaseCheckoutGiftCards(db, { orderId }).catch(() => {});
      return { ok: false, status: 409, error: result?.error || 'Gift card balance changed. Please try again.' };
    }
    held.push(row);
  }
  return { ok: true, applied: held };
}

export async function bindGiftCardSession(db, orderId, sessionId) {
  return rpc(db, 'gift_card_bind_session', { p_order_id: orderId, p_session_id: sessionId });
}

export async function captureCheckoutGiftCards(db, { sessionId = null, orderId = null } = {}) {
  try {
    const result = await rpc(db, 'gift_card_capture', {
      p_session_id: sessionId,
      p_order_id: orderId,
    });
    return result?.ok ? { ok: true, ...result } : { ok: false, error: result?.error || 'Gift card capture failed' };
  } catch (error) {
    if (error.unavailable) return { ok: false, error: UNAVAILABLE };
    return { ok: false, error: error.message || 'Gift card capture failed' };
  }
}

export async function releaseCheckoutGiftCards(db, { sessionId = null, orderId = null } = {}) {
  try {
    return await rpc(db, 'gift_card_release', { p_session_id: sessionId, p_order_id: orderId });
  } catch (error) {
    if (error.unavailable) return { ok: true, skipped: true };
    throw error;
  }
}

export function orderNeedsGiftCardCapture(order, session) {
  if (session?.metadata?.gift_card_hold === '1') return true;
  return String(order?.notes || '').includes('Gift card tender:');
}

function assertStripeKeyAllowed() {
  const decision = previewStripeDecision();
  if (decision.ok) return;
  const error = new Error(decision.error);
  error.status = 403;
  error.code = 'preview_checkout_disabled';
  throw error;
}

export function shouldSendGiftCardEmail(env = process.env) {
  const vercel = String(env.VERCEL_ENV || '').toLowerCase();
  if (vercel === 'preview' || vercel === 'development') return false;
  if (!vercel && String(env.NODE_ENV || '').toLowerCase() !== 'production') return false;
  return true;
}

async function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    const error = new Error('Stripe is not configured');
    error.status = 503;
    throw error;
  }
  assertStripeKeyAllowed();
  const Stripe = (await import('stripe')).default;
  return new Stripe(key, {
    httpClient: Stripe.createFetchHttpClient(),
    maxNetworkRetries: 2,
  });
}

async function getResend() {
  const { Resend } = await import('resend');
  return guardResend(new Resend(process.env.RESEND_API_KEY));
}

async function stripeCustomerFor(stripe, email, name) {
  const listed = await stripe.customers.list({ email, limit: 1 });
  if (listed?.data?.[0]?.id) return listed.data[0].id;
  const created = await stripe.customers.create({ email, name });
  return created.id;
}

async function qrDataUrl(code) {
  const payload = giftCardQrPayload(code);
  if (!payload) return '';
  const QRCode = (await import('qrcode')).default;
  return QRCode.toDataURL(payload, { margin: 1, width: 440, errorCorrectionLevel: 'M' });
}

function paymentIntentId(session) {
  if (!session?.payment_intent) return null;
  return typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent.id;
}

export async function createGiftCardCheckout({ db, body, origin, previewKey, env, isAdmin, staff = null }) {
  const stripeGate = previewStripeDecision();
  if (!stripeGate.ok) return { ok: false, status: 403, error: stripeGate.error };
  const booth = body?.staffBooth === true;
  if (booth && !staff) return { ok: false, status: 401, error: 'Staff sign-in is required for the booth price.' };
  let phase;
  if (booth) {
    const sale = resolveBoothSale({ previewKey, env, isStaff: true });
    if (!sale.ok) return sale;
    phase = sale.phase;
  } else {
    phase = resolveGiftCardView({ previewKey, env, isAdmin }).pricing;
  }
  const validated = validateGiftCardPurchase(body, { phase, repSlug: booth ? staff.repSlug : body?.repSlug });
  if (!validated.ok) return validated;
  const purchase = validated.value;
  const idempotencyKey = String(body?.idempotencyKey || '').trim().slice(0, 80);
  if (idempotencyKey) {
    const { data: existing, error } = await db
      .from('gift_card_purchases')
      .select('id, status, stripe_checkout_session_id, recipient_email')
      .eq('idempotency_key', idempotencyKey)
      .maybeSingle();
    if (error && !dbUnavailable(error)) throw error;
    if (existing?.status === 'paid') {
      return { ok: true, alreadyPaid: true, purchaseId: existing.id };
    }
    if (existing?.stripe_checkout_session_id && existing.status === 'pending') {
      const stripe = await getStripe();
      const session = await stripe.checkout.sessions.retrieve(existing.stripe_checkout_session_id);
      if (session?.url && session.status === 'open') {
        return { ok: true, url: session.url, purchaseId: existing.id };
      }
    }
  }

  let paid = 0;
  let stripeCustomer = null;
  try {
    const stripe = await getStripe();
    stripeCustomer = await stripeCustomerFor(stripe, purchase.buyerEmail, purchase.buyerName);
    paid = await paidFaceCents(db, purchase.buyerEmail, null, stripeCustomer);
  } catch (error) {
    if (error.unavailable) return { ok: false, status: 503, error: UNAVAILABLE };
    if (error.status === 403 || error.status === 503) return { ok: false, status: error.status, error: error.message };
    throw error;
  }
  const cap = purchaseCapDecision({ paidFaceCents: paid, faceValueCents: purchase.faceValueCents });
  if (!cap.ok) return cap;

  const { data: row, error: insertError } = await db
    .from('gift_card_purchases')
    .insert({
      buyer_name: purchase.buyerName,
      buyer_email: purchase.buyerEmail,
      buyer_last_name: purchase.buyerLastName,
      buyer_phone: purchase.buyerPhone,
      quantity: purchase.quantity,
      face_value_cents: purchase.faceValueCents,
      unit_price_cents: purchase.unitPriceCents,
      total_paid_cents: purchase.totalPaidCents,
      phase: purchase.phase,
      recipient_type: purchase.recipientType,
      recipient_name: purchase.recipientName,
      recipient_email: purchase.recipientEmail,
      sender_name: purchase.senderName,
      message: purchase.message,
      rep_slug: purchase.repSlug,
      staff_user_id: booth ? staff.userId : null,
      staff_email: booth ? staff.email : null,
      stripe_customer_id: stripeCustomer,
      idempotency_key: idempotencyKey || null,
      status: 'pending',
    })
    .select('id')
    .single();
  if (insertError) {
    if (dbUnavailable(insertError)) return { ok: false, status: 503, error: UNAVAILABLE };
    if (insertError.code === '23505' && idempotencyKey) {
      return { ok: false, status: 409, error: 'That gift card purchase is already in progress. Please wait a moment and try again.' };
    }
    throw insertError;
  }

  const site = publicSiteOrigin(origin);
  const stripe = await getStripe();
  const faceLabel = formatUsd(purchase.faceValueCents);
  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      customer_email: purchase.buyerEmail,
      line_items: [{
        quantity: purchase.quantity,
        price_data: {
          currency: 'usd',
          unit_amount: purchase.unitPriceCents,
          product_data: {
            name: `Soil Seed & Water gift card (${faceLabel})`,
            description: 'Digital gift card. No expiration. Redeem online or at the Phoenix yard.',
          },
        },
      }],
      success_url: `${site}/giftcard/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${site}/giftcard?canceled=1`,
      metadata: {
        type: 'gift_card',
        gift_card_purchase_id: row.id,
      },
      payment_intent_data: {
        metadata: {
          type: 'gift_card',
          gift_card_purchase_id: row.id,
        },
      },
    }, { idempotencyKey: `gc_purchase_${row.id}` });
    await db.from('gift_card_purchases').update({ stripe_checkout_session_id: session.id }).eq('id', row.id);
    return { ok: true, url: session.url, purchaseId: row.id };
  } catch (error) {
    await db.from('gift_card_purchases').update({ status: 'failed', idempotency_key: null }).eq('id', row.id);
    throw error;
  }
}

async function loadPurchase(db, purchaseId) {
  const { data, error } = await db.from('gift_card_purchases').select('*').eq('id', purchaseId).maybeSingle();
  if (error) throw error;
  return data;
}

async function loadCards(db, purchaseId) {
  const { data, error } = await db.from('gift_cards').select('code, balance_cents, initial_value_cents, recipient_email').eq('purchase_id', purchaseId);
  if (error) throw error;
  return data || [];
}

async function claimAndSend(db, resend, { purchaseId, kind, to, subject, html }) {
  const { data: existing } = await db
    .from('gift_card_email_log')
    .select('status, created_at')
    .eq('purchase_id', purchaseId)
    .eq('kind', kind)
    .maybeSingle();
  const decision = claimEmailSend(
    existing ? [{ purchaseId, kind, status: existing.status, startedAt: Date.parse(existing.created_at) }] : [],
    { purchaseId, kind },
  );
  if (!decision.send) return { sent: false, reason: decision.reason };
  if (!existing) {
    const { error } = await db.from('gift_card_email_log').insert({
      purchase_id: purchaseId,
      to_email: to,
      kind,
      status: 'sending',
    });
    if (error?.code === '23505') return { sent: false, reason: 'in_flight' };
  } else {
    await db.from('gift_card_email_log').update({ status: 'sending', error: null }).eq('purchase_id', purchaseId).eq('kind', kind);
  }
  if (!shouldSendGiftCardEmail() || !process.env.RESEND_API_KEY) {
    await db.from('gift_card_email_log').update({
      status: 'sent',
      error: shouldSendGiftCardEmail() ? 'Email is not configured' : 'preview_suppressed',
    }).eq('purchase_id', purchaseId).eq('kind', kind);
    return { sent: false, reason: shouldSendGiftCardEmail() ? 'no_mailer' : 'preview_suppressed' };
  }
  const result = await resend.emails.send({
    from: resolveSswFrom('Soil Seed & Water <soilseedandwater@bettersystems.ai>', 'Soil Seed & Water'),
    replyTo: SSW_EMAIL_REPLY_TO,
    to: resolveCustomerEmail(to),
    subject: devModeSubject(subject),
    html,
  });
  if (result?.error) {
    await db.from('gift_card_email_log').update({ status: 'failed', error: String(result.error.message || result.error).slice(0, 500) }).eq('purchase_id', purchaseId).eq('kind', kind);
    return { sent: false, reason: 'provider' };
  }
  await db.from('gift_card_email_log').update({
    status: 'sent',
    provider_id: result?.data?.id || result?.id || null,
    sent_at: new Date().toISOString(),
    error: null,
  }).eq('purchase_id', purchaseId).eq('kind', kind);
  return { sent: true };
}

async function staffRecipients(db) {
  if (isOswDeveloperMode()) return ['ralvarez@soilseedandwater.com'];
  const { data, error } = await db
    .from('admin_notifications')
    .select('email')
    .eq('active', true)
    .eq('notify_new_orders', true);
  if (error || !data?.length) return ['ralvarez@soilseedandwater.com'];
  return data.map((row) => row.email).filter(Boolean);
}

export async function deliverGiftCardEmails(db, purchase, cards, { overLimit = false } = {}) {
  const resend = process.env.RESEND_API_KEY ? await getResend() : null;
  const send = async (payload) => {
    if (!resend) return { sent: false, reason: 'no_mailer' };
    return claimAndSend(db, resend, payload);
  };
  if (!overLimit && cards.length) {
    const recipient = buildGiftCardRecipientEmail({
      theme: themeForPhase(purchase.phase),
      recipientName: purchase.recipient_name,
      senderName: purchase.sender_name,
      message: purchase.message,
      codes: cards.map((card) => card.code),
      faceValueCents: purchase.face_value_cents,
      qrDataUrl: cards[0] ? await qrDataUrl(cards[0].code) : '',
    });
    await send({
      purchaseId: purchase.id,
      kind: 'recipient',
      to: purchase.recipient_email,
      subject: recipient.subject,
      html: recipient.html,
    });
  }
  const receipt = buildGiftCardReceiptEmail({
    theme: themeForPhase(purchase.phase),
    buyerName: purchase.buyer_name,
    quantity: purchase.quantity,
    totalPaidCents: purchase.total_paid_cents,
    recipientEmail: purchase.recipient_email,
    recipientType: purchase.recipient_type,
    codes: purchase.recipient_type === 'self' ? cards.map((card) => card.code) : [],
    reference: purchase.id,
    overLimit,
  });
  await send({
    purchaseId: purchase.id,
    kind: 'receipt',
    to: purchase.buyer_email,
    subject: receipt.subject,
    html: receipt.html,
  });
  const staff = buildGiftCardStaffEmail({
    buyerEmail: purchase.buyer_email,
    quantity: purchase.quantity,
    totalPaidCents: purchase.total_paid_cents,
    faceValueCents: purchase.face_value_cents,
    repSlug: purchase.rep_slug,
    phase: purchase.phase,
    reference: purchase.id,
    overLimit,
  });
  const recipients = await staffRecipients(db);
  if (resend && shouldSendGiftCardEmail()) {
    const { data: existing } = await db.from('gift_card_email_log').select('status').eq('purchase_id', purchase.id).eq('kind', 'staff').maybeSingle();
    if (existing?.status !== 'sent') {
      if (!existing) {
        await db.from('gift_card_email_log').insert({
          purchase_id: purchase.id,
          to_email: recipients.join(','),
          kind: 'staff',
          status: 'sending',
        });
      }
      const result = await resend.emails.send({
        from: resolveSswFrom('Soil Seed & Water <soilseedandwater@bettersystems.ai>', 'Soil Seed & Water'),
        replyTo: SSW_EMAIL_REPLY_TO,
        to: recipients,
        subject: devModeSubject(staff.subject),
        html: staff.html,
      });
      await db.from('gift_card_email_log').update({
        status: result?.error ? 'failed' : 'sent',
        error: result?.error ? String(result.error.message || result.error).slice(0, 500) : null,
        sent_at: result?.error ? null : new Date().toISOString(),
      }).eq('purchase_id', purchase.id).eq('kind', 'staff');
    }
  }
}

function themeForPhase(phase) {
  if (phase === 'christmas') return 'christmas';
  if (phase === 'new_year') return 'new_year';
  if (phase === 'show_extension') return 'show';
  return 'evergreen';
}

export async function fulfillGiftCardPurchase(db, session) {
  if (session?.metadata?.type !== 'gift_card') return { ok: false, error: 'not_gift_card' };
  if (session.payment_status !== 'paid') return { ok: false, pending: true };
  const purchaseId = session.metadata.gift_card_purchase_id;
  if (!purchaseId) return { ok: false, error: 'missing_purchase' };
  const purchase = await loadPurchase(db, purchaseId);
  if (!purchase) return { ok: false, error: 'not_found' };
  if (purchase.stripe_checkout_session_id && purchase.stripe_checkout_session_id !== session.id) {
    return { ok: false, error: 'session_mismatch' };
  }

  let committed = null;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const codes = generateGiftCardCodes(purchase.quantity);
    committed = await rpc(db, 'gift_card_commit_purchase', {
      p_purchase_id: purchaseId,
      p_codes: codes,
      p_payment_intent: paymentIntentId(session),
      p_force: false,
    });
    if (committed?.retry) continue;
    break;
  }
  if (!committed?.ok) return { ok: false, retry: true, error: committed?.error || 'commit_failed' };
  const fresh = await loadPurchase(db, purchaseId);
  const cards = await loadCards(db, purchaseId);
  if (committed.should_email) {
    try {
      await deliverGiftCardEmails(db, fresh, cards, { overLimit: Boolean(committed.over_limit) });
    } catch (error) {
      console.error('[gift-card email]', error?.message || error);
    }
  }
  return { ok: true, already: Boolean(committed.already), purchase: fresh, cards };
}

export async function confirmGiftCardSession(db, sessionId) {
  if (!/^cs_(?:live|test)_[A-Za-z0-9]+$/.test(String(sessionId || ''))) {
    return { ok: false, status: 400, error: 'The checkout session is required.' };
  }
  const stripe = await getStripe();
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  if (session?.metadata?.type !== 'gift_card') {
    return { ok: false, status: 404, error: 'That payment is not a gift card purchase.' };
  }
  if (session.payment_status !== 'paid') {
    return { ok: true, pending: true };
  }
  const result = await fulfillGiftCardPurchase(db, session);
  if (!result.ok) return { ok: false, status: 503, error: 'We could not finish this gift card yet. Please refresh in a moment.' };
  const card = result.cards?.[0];
  return {
    ok: true,
    pending: false,
    quantity: result.purchase?.quantity || 0,
    faceValueCents: result.purchase?.face_value_cents || 0,
    paidCents: result.purchase?.total_paid_cents || 0,
    recipientMasked: maskEmail(result.purchase?.recipient_email),
    theme: themeForPhase(result.purchase?.phase),
    code: card?.code || null,
    formattedCode: card ? formatGiftCardCode(card.code) : null,
    qrPayload: card ? giftCardQrPayload(card.code) : null,
    qrDataUrl: card ? await qrDataUrl(card.code) : null,
  };
}

export async function giftCardBalance(db, code) {
  const result = await rpc(db, 'gift_card_balance', { p_code: code });
  if (!result?.found) return { ok: false, status: 404, error: 'We could not find that gift card. Check the code and try again.' };
  return {
    ok: true,
    status: result.status,
    balanceCents: result.status === 'active' ? result.balance_cents : 0,
    initialValueCents: result.initial_value_cents,
    availableCents: result.status === 'active' ? result.available_cents : 0,
  };
}

export async function adminGiftCardReport(db) {
  const { data: purchases, error } = await db
    .from('gift_card_purchases')
    .select('id, buyer_name, buyer_email, quantity, face_value_cents, unit_price_cents, total_paid_cents, phase, rep_slug, status, review_flag, recipient_email, recipient_type, created_at, paid_at')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  const paid = (purchases || []).filter((row) => row.status === 'paid');
  const reps = GIFT_CARD_REPS.map((rep) => {
    const rows = paid.filter((row) => row.rep_slug === rep.slug);
    const faceCents = rows.reduce((sum, row) => sum + row.quantity * row.face_value_cents, 0);
    const cashCents = rows.reduce((sum, row) => sum + Number(row.total_paid_cents || 0), 0);
    return {
      slug: rep.slug,
      name: rep.name,
      faceCents,
      cashCents,
      earningsCents: repEarningsCents(cashCents),
      cardCount: rows.reduce((sum, row) => sum + row.quantity, 0),
      goalCents: 250000,
      rank: 0,
    };
  }).sort((a, b) => b.cashCents - a.cashCents || b.faceCents - a.faceCents || a.name.localeCompare(b.name));
  reps.forEach((rep, index) => { rep.rank = index + 1; });
  const byEmail = new Map();
  for (const row of paid) {
    const current = byEmail.get(row.buyer_email) || { email: row.buyer_email, faceCents: 0 };
    current.faceCents += row.quantity * row.face_value_cents;
    byEmail.set(row.buyer_email, current);
  }
  return {
    reps,
    purchases: purchases || [],
    customers: [...byEmail.values()].sort((a, b) => b.faceCents - a.faceCents),
    capCents: GIFT_CARD_CAP_CENTS,
    goalCents: 250000,
  };
}

export async function assignGiftCardRep(db, purchaseId, repSlug) {
  const slug = repSlug ? (GIFT_CARD_REPS.some((rep) => rep.slug === repSlug) ? repSlug : null) : null;
  if (repSlug && !slug) return { ok: false, status: 400, error: 'Unknown representative.' };
  const { error } = await db.from('gift_card_purchases').update({ rep_slug: slug }).eq('id', purchaseId);
  if (error) throw error;
  return { ok: true };
}

export async function resendGiftCardEmails(db, purchaseId) {
  const purchase = await loadPurchase(db, purchaseId);
  if (!purchase || purchase.status !== 'paid') return { ok: false, status: 400, error: 'That purchase is not paid.' };
  await db.from('gift_card_email_log').delete().eq('purchase_id', purchaseId);
  const cards = await loadCards(db, purchaseId);
  await deliverGiftCardEmails(db, purchase, cards, { overLimit: purchase.review_flag === 'over_limit' && cards.length === 0 });
  return { ok: true };
}

export async function issueFlaggedGiftCard(db, purchaseId) {
  const purchase = await loadPurchase(db, purchaseId);
  if (!purchase) return { ok: false, status: 404, error: 'Purchase not found.' };
  let committed = null;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    committed = await rpc(db, 'gift_card_commit_purchase', {
      p_purchase_id: purchaseId,
      p_codes: generateGiftCardCodes(purchase.quantity),
      p_payment_intent: purchase.stripe_payment_intent_id,
      p_force: true,
    });
    if (committed?.retry) continue;
    break;
  }
  if (!committed?.ok) return { ok: false, status: 400, error: 'Those cards could not be issued.' };
  const fresh = await loadPurchase(db, purchaseId);
  const cards = await loadCards(db, purchaseId);
  await db.from('gift_card_email_log').delete().eq('purchase_id', purchaseId);
  await deliverGiftCardEmails(db, fresh, cards, { overLimit: false });
  return { ok: true };
}

export async function redeemGiftCardAtYard(db, { code, amountCents, note }) {
  const result = await rpc(db, 'gift_card_redeem_manual', {
    p_code: code,
    p_amount_cents: Math.round(Number(amountCents) || 0),
    p_note: String(note || 'Yard redemption').slice(0, 200),
  });
  if (!result?.ok) return { ok: false, status: 400, error: result?.error || 'Could not redeem that card.', availableCents: result?.available_cents };
  return { ok: true, balanceCents: result.balance_cents };
}

export async function publicGiftCardBalance(db, { code, email, lastName, ip }) {
  const normalized = normalizeGiftCardCode(code);
  if (!normalized) return { ok: false, status: 400, error: 'Enter the 9-digit gift card code.' };
  if (!normalizeEmail(email) && !oneLine(lastName, 40)) {
    return { ok: false, status: 400, error: 'Enter the buyer email or last name.' };
  }
  const codeHash = createHash('sha256').update(normalized).digest('hex');
  const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const { count } = await db
    .from('gift_card_lookup_attempts')
    .select('id', { count: 'exact', head: true })
    .eq('code_hash', codeHash)
    .eq('success', false)
    .gte('created_at', since);
  if ((count || 0) >= 8) {
    return { ok: false, status: 429, error: 'Too many tries for that code. Wait a few minutes and try again.' };
  }
  let found = false;
  let purchase = null;
  let balance = null;
  try {
    balance = await rpc(db, 'gift_card_balance', { p_code: normalized });
  } catch (error) {
    if (error.unavailable) return { ok: false, status: 503, error: UNAVAILABLE };
    throw error;
  }
  if (balance?.found) {
    const { data: card } = await db.from('gift_cards').select('purchase_id').eq('code', normalized).maybeSingle();
    if (card?.purchase_id) {
      const { data } = await db
        .from('gift_card_purchases')
        .select('buyer_email, buyer_name')
        .eq('id', card.purchase_id)
        .maybeSingle();
      purchase = data;
    }
    found = balanceChallengeMatches(purchase, { email, lastName });
  }
  await db.from('gift_card_lookup_attempts').insert({
    ip_hash: createHash('sha256').update(String(ip || 'unknown')).digest('hex'),
    code_hash: codeHash,
    success: found,
  });
  if (!found) {
    return { ok: false, status: 404, error: 'We could not find that gift card. Check the code and the buyer email or last name.' };
  }
  return {
    ok: true,
    status: balance.status,
    balanceCents: balance.status === 'active' ? balance.balance_cents : 0,
    initialValueCents: balance.initial_value_cents,
    availableCents: balance.status === 'active' ? balance.available_cents : 0,
    formattedCode: formatGiftCardCode(normalized),
    qrPayload: giftCardQrPayload(normalized),
    qrDataUrl: await qrDataUrl(normalized),
  };
}

function staffRpcStatus(result) {
  if (result?.error === 'not_found') return 404;
  if (result?.error === 'insufficient_balance' || result?.error === 'not_redeemable' || result?.error === 'idempotency_conflict') return 409;
  if (result?.error === 'invalid_request') return 400;
  return 400;
}

export async function staffGiftCardLookup(db, raw) {
  try {
    const result = await rpc(db, 'gift_card_lookup', { p_code: String(raw || '') });
    if (!result?.ok) return { ok: false, status: staffRpcStatus(result), error: result?.error || 'not_found', body: result };
    return { ok: true, body: result };
  } catch (error) {
    if (error.unavailable) return { ok: false, status: 503, error: UNAVAILABLE };
    throw error;
  }
}

export async function staffGiftCardRedeem(db, { code, amountCents, idempotencyKey, staffUserId, orderReference }) {
  try {
    const result = await rpc(db, 'gift_card_redeem', {
      p_code: String(code || ''),
      p_amount_cents: Math.round(Number(amountCents) || 0),
      p_idempotency_key: String(idempotencyKey || '').slice(0, 80),
      p_staff_id: String(staffUserId || ''),
      p_order_ref: orderReference ? String(orderReference).slice(0, 80) : null,
    });
    if (!result?.ok) return { ok: false, status: staffRpcStatus(result), error: result?.error || 'Could not redeem that card.', body: result };
    return { ok: true, body: result };
  } catch (error) {
    if (error.unavailable) return { ok: false, status: 503, error: UNAVAILABLE };
    throw error;
  }
}

export async function seedTestGiftCard(db, env = process.env) {
  if (isProductionPricingEnv(env)) return { ok: false, status: 404, error: 'Not found.' };
  const key = 'osw-gift-card-scan-test';
  const { data: existing } = await db.from('gift_card_purchases').select('id, status').eq('idempotency_key', key).maybeSingle();
  if (existing?.id) {
    const cards = await loadCards(db, existing.id);
    const code = cards[0]?.code;
    return { ok: true, code, formattedCode: formatGiftCardCode(code), qrPayload: giftCardQrPayload(code) };
  }
  const { data: row, error } = await db.from('gift_card_purchases').insert({
    buyer_name: 'Scan Test',
    buyer_email: 'giftcard-scan-test@organicsoilwholesale.com',
    buyer_last_name: 'test',
    quantity: 1,
    face_value_cents: 5000,
    unit_price_cents: 4000,
    total_paid_cents: 4000,
    phase: 'full_value',
    recipient_type: 'self',
    recipient_name: 'Scan Test',
    recipient_email: 'giftcard-scan-test@organicsoilwholesale.com',
    sender_name: 'Scan Test',
    idempotency_key: key,
    status: 'pending',
  }).select('id').single();
  if (error) throw error;
  const committed = await rpc(db, 'gift_card_commit_purchase', {
    p_purchase_id: row.id,
    p_codes: generateGiftCardCodes(1),
    p_payment_intent: null,
    p_force: false,
  });
  if (!committed?.ok) return { ok: false, status: 500, error: 'The test card could not be created.' };
  const cards = await loadCards(db, row.id);
  const code = cards[0]?.code;
  return { ok: true, code, formattedCode: formatGiftCardCode(code), qrPayload: giftCardQrPayload(code) };
}

export function giftCardPhaseForPricing(env) {
  return resolveGiftCardPhase(new Date(), undefined);
}

export { escapeHtml, normalizeEmail, readGiftCardCodes, giftCardTenderNote };
