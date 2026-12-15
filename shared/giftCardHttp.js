/**
 * HTTP adapter shared by the Express server and api/index.js.
 * The handler sends the response and returns true when the path is a gift card route.
 */

import { createHash } from 'node:crypto';
import { previewStripeDecision } from './stripePreview.js';
import jwt from 'jsonwebtoken';
import {
  GIFT_CARD_REPS,
  buildGiftCardOfferPayload,
  publicSiteOrigin,
  buildGiftCardReceiptEmail,
  buildGiftCardRecipientEmail,
  normalizeRepSlug,
  quoteGiftCardLoad,
  readPreviewKeyFromRequest,
  resolveBoothSale,
  resolveGiftCardView,
} from './giftCardProgram.js';
import {
  adminGiftCardReport,
  assignGiftCardRep,
  confirmGiftCardSession,
  createGiftCardCheckout,
  issueFlaggedGiftCard,
  publicGiftCardBalance,
  quoteCheckoutGiftCards,
  redeemGiftCardAtYard,
  resendGiftCardEmails,
  seedTestGiftCard,
  staffGiftCardLookup,
  staffGiftCardRedeem,
} from './giftCardService.js';

const hits = new Map();

function clientIp(req) {
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return forwarded || req.socket?.remoteAddress || 'unknown';
}

function allow(key, limit, windowMs) {
  const now = Date.now();
  const recent = (hits.get(key) || []).filter((stamp) => now - stamp < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}

async function readAdmin(req, db) {
  if (req.admin?.email && req.admin?.id) return req.admin;
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  if (!token || !process.env.JWT_SECRET || !db) return null;
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded?.id) return null;
    const { data, error } = await db
      .from('admin_users')
      .select('id, email, role, is_active, full_name')
      .eq('id', decoded.id)
      .maybeSingle();
    if (error || !data || data.is_active === false) return null;
    return data;
  } catch {
    return null;
  }
}

const STAFF_ROLES = new Set(['admin', 'super_admin', 'staff']);

function repSlugFromName(name) {
  const text = String(name || '').trim().toLowerCase();
  if (!text) return null;
  const hit = GIFT_CARD_REPS.find((rep) => text.includes(rep.name.toLowerCase()) || text.includes(rep.slug));
  return hit?.slug || null;
}

async function repSlugForEmail(db, email, name) {
  try {
    const { data } = await db.from('representatives').select('slug').ilike('email', email).maybeSingle();
    const slug = normalizeRepSlug(data?.slug);
    if (slug) return slug;
  } catch { /* The representatives table is optional for attribution. */ }
  return repSlugFromName(name);
}

async function readPortalStaff(req, db) {
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  if (!token || !process.env.JWT_SECRET || !db) return null;
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: 'ssw',
      audience: 'ssw-portal',
    });
  } catch {
    return null;
  }
  if (!payload?.userId || payload.authVersion == null || !payload.jti) return null;
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const now = Date.now();
  const idleMs = payload.sessionType === 'mobile' ? 30 * 24 * 60 * 60 * 1000 : 30 * 60 * 1000;
  const [{ data: session }, { data: user }] = await Promise.all([
    db.from('sp_auth_sessions').select('user_id, auth_version, audience, revoked_at, expires_at, last_seen_at').eq('token_hash', tokenHash).maybeSingle(),
    db.from('sp_users').select('id, email, role, full_name, auth_version, is_active, is_yard_rep, must_reset_password').eq('id', payload.userId).maybeSingle(),
  ]);
  if (!session || !user?.is_active || user.must_reset_password) return null;
  if (session.audience !== 'portal' || session.revoked_at) return null;
  if (String(session.user_id) !== String(user.id)) return null;
  if (String(session.auth_version) !== String(user.auth_version)) return null;
  if (String(payload.authVersion) !== String(user.auth_version)) return null;
  if (!(Date.parse(session.expires_at) > now) || !(Date.parse(session.last_seen_at) > now - idleMs)) return null;
  const allowed = ['admin', 'super_admin'].includes(user.role) || user.is_yard_rep === true;
  if (!allowed) return null;
  const { data: touched } = await db.from('sp_auth_sessions')
    .update({ last_seen_at: new Date(now).toISOString() })
    .eq('token_hash', tokenHash)
    .is('revoked_at', null)
    .gt('last_seen_at', new Date(now - idleMs).toISOString())
    .select('token_hash')
    .maybeSingle();
  if (!touched) return null;
  return {
    userId: String(user.id),
    email: user.email,
    role: user.role,
    repSlug: await repSlugForEmail(db, user.email, user.full_name),
    source: 'portal',
  };
}

async function readStaff(req, db) {
  const admin = await readAdmin(req, db);
  if (admin && STAFF_ROLES.has(admin.role)) {
    return {
      userId: String(admin.id),
      email: admin.email,
      role: admin.role,
      repSlug: await repSlugForEmail(db, admin.email, admin.full_name),
      source: 'admin',
    };
  }
  return readPortalStaff(req, db);
}

function requestAssetOrigin(req) {
  const forwardedHost = String(req.headers?.['x-forwarded-host'] || '').split(',')[0].trim();
  const host = forwardedHost || req.headers?.host;
  const proto = String(req.headers?.['x-forwarded-proto'] || 'https').split(',')[0].trim();
  return publicSiteOrigin(host ? `${proto}://${host}` : '');
}

function previewKey(req, url) {
  return readPreviewKeyFromRequest(url, req.headers.cookie) || readPreviewKeyFromRequest(url, null);
}

export async function handleGiftCardHttp({ req, res, path, url, db }) {
  const giftRoute = path.startsWith('/api/gift-cards') || path.startsWith('/api/admin/gift-cards');
  if (!giftRoute) return false;
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex');

  try {
    if (path === '/api/gift-cards/offer' && req.method === 'GET') {
      const isAdmin = Boolean(req.headers.authorization && await readAdmin(req, db));
      const view = resolveGiftCardView({
        previewKey: previewKey(req, url),
        env: process.env,
        isAdmin,
      });
      const stripe = previewStripeDecision();
      return json(res, 200, {
        ...buildGiftCardOfferPayload(view),
        checkoutEnabled: stripe.ok,
        checkoutNotice: stripe.notice,
      });
    }

    if (path === '/api/gift-cards/email-preview' && req.method === 'GET') {
      const isAdmin = Boolean(req.headers.authorization && await readAdmin(req, db));
      const view = resolveGiftCardView({
        previewKey: previewKey(req, url),
        env: process.env,
        isAdmin,
      });
      if (!view.previewControls) return json(res, 404, { error: 'Not found' });
      const theme = view.display.theme === 'closed' ? 'prelaunch' : view.display.theme;
      const sample = quoteGiftCardLoad(100000, view.display);
      const recipient = buildGiftCardRecipientEmail({
        theme,
        recipientName: 'Alex Rivera',
        senderName: 'Jordan Lee',
        message: 'Wishing you a season of growing.',
        codes: ['111111111'],
        faceValueCents: 100000,
        preview: true,
        assetOrigin: requestAssetOrigin(req),
      });
      const receipt = buildGiftCardReceiptEmail({
        theme,
        buyerName: 'Jordan Lee',
        quantity: 1,
        totalPaidCents: sample.payCents || 100000,
        recipientEmail: 'alex@example.com',
        recipientType: 'friend',
        reference: 'preview',
        preview: true,
        assetOrigin: requestAssetOrigin(req),
      });
      return json(res, 200, {
        theme,
        recipientSubject: recipient.subject,
        recipientHtml: recipient.html,
        receiptSubject: receipt.subject,
        receiptHtml: receipt.html,
      });
    }

    if (path === '/api/gift-cards/checkout' && req.method === 'POST') {
      if (!allow(`checkout:${clientIp(req)}`, 15, 15 * 60 * 1000)) {
        return json(res, 429, { error: 'Too many gift card attempts. Please wait a few minutes.' });
      }
      const wantsBooth = (req.body || {}).staffBooth === true;
      const isAdmin = Boolean(req.headers.authorization && await readAdmin(req, db));
      const staff = wantsBooth ? await readStaff(req, db) : null;
      const origin = req.headers.origin || req.headers.referer || '';
      const result = await createGiftCardCheckout({
        db,
        body: req.body || {},
        origin,
        previewKey: (req.body || {}).gcPreview || previewKey(req, url),
        env: process.env,
        isAdmin,
        staff,
      });
      if (!result.ok) return json(res, result.status || 400, { error: result.error });
      return json(res, 200, {
        url: result.url || null,
        purchaseId: result.purchaseId,
        alreadyPaid: Boolean(result.alreadyPaid),
      });
    }

    if (path === '/api/gift-cards/confirm' && req.method === 'POST') {
      const result = await confirmGiftCardSession(db, req.body?.sessionId || req.body?.session_id);
      if (!result.ok) return json(res, result.status || 400, { error: result.error });
      return json(res, 200, result);
    }

    if (path === '/api/gift-cards/balance' && req.method === 'POST') {
      if (!allow(`balance:${clientIp(req)}`, 8, 15 * 60 * 1000)) {
        return json(res, 429, { error: 'Too many balance checks. Please wait a few minutes or call us.' });
      }
      const result = await publicGiftCardBalance(db, {
        code: req.body?.code,
        email: req.body?.email,
        lastName: req.body?.lastName,
        ip: clientIp(req),
      });
      if (!result.ok) return json(res, result.status || 404, { error: result.error });
      return json(res, 200, result);
    }

    if (path === '/api/gift-cards/booth-offer' && req.method === 'GET') {
      const staff = await readStaff(req, db);
      if (!staff) return json(res, 401, { error: 'Staff sign-in is required.' });
      const sale = resolveBoothSale({ previewKey: previewKey(req, url), env: process.env, isStaff: true });
      if (!sale.ok) return json(res, sale.status || 403, { error: sale.error });
      const view = resolveGiftCardView({ previewKey: 'show', env: process.env, isAdmin: true });
      const payload = buildGiftCardOfferPayload({ ...view, pricing: sale.phase, display: sale.phase });
      const stripe = previewStripeDecision();
      return json(res, 200, {
        ...payload,
        promoActive: sale.phase.promoActive,
        checkoutEnabled: stripe.ok,
        checkoutNotice: stripe.notice,
        staff: { email: staff.email, repSlug: staff.repSlug },
      });
    }

    if ((path === '/api/gift-cards/staff/lookup' && req.method === 'POST') || (path === '/api/gift-cards/lookup' && req.method === 'GET')) {
      const staff = await readStaff(req, db);
      if (!staff) return json(res, 401, { error: 'Staff sign-in is required.' });
      const result = await staffGiftCardLookup(db, req.body?.code || url.searchParams.get('code'));
      if (!result.ok) {
        return json(res, result.status || 404, {
          error: result.error || 'not_found',
          message: result.error === 'not_found' ? 'No gift card uses that code.' : undefined,
          balance_cents: result.body?.balance_cents,
          status: result.body?.status,
        });
      }
      return json(res, 200, { card: result.body.card });
    }

    if ((path === '/api/gift-cards/staff/redeem' || path === '/api/gift-cards/redeem') && req.method === 'POST') {
      const staff = await readStaff(req, db);
      if (!staff) return json(res, 401, { error: 'unauthorized' });
      const result = await staffGiftCardRedeem(db, {
        code: req.body?.code,
        amountCents: req.body?.amount_cents ?? req.body?.amountCents,
        idempotencyKey: req.body?.idempotency_key || req.body?.idempotencyKey,
        staffUserId: staff.userId,
        orderReference: req.body?.order_ref ?? req.body?.orderReference,
      });
      if (!result.ok) {
        return json(res, result.status || 400, {
          error: result.error,
          balance_cents: result.body?.balance_cents,
          status: result.body?.status,
          message: result.error === 'insufficient_balance' ? 'That amount is more than the card balance.' : undefined,
        });
      }
      return json(res, 200, result.body);
    }

    if (path === '/api/gift-cards/seed-test' && req.method === 'POST') {
      const result = await seedTestGiftCard(db, process.env);
      if (!result.ok) return json(res, result.status || 404, { error: result.error });
      return json(res, 200, result);
    }

    if (path === '/api/gift-cards/preview-redemption' && req.method === 'POST') {
      if (!allow(`redeem-preview:${clientIp(req)}`, 30, 15 * 60 * 1000)) {
        return json(res, 429, { error: 'Too many gift card checks. Please wait a few minutes.' });
      }
      const totalCents = Math.round(Number(req.body?.amountCents) || 0);
      const result = await quoteCheckoutGiftCards({
        db,
        body: req.body || {},
        items: [],
        totalCents,
        discountPercent: 0,
      });
      if (!result.active) return json(res, 400, { error: 'Enter a gift card code.' });
      if (!result.ok) return json(res, result.status || 400, { error: result.error });
      return json(res, 200, {
        applied: result.applied,
        appliedCents: result.appliedCents,
        amountDueCents: result.amountDueCents,
      });
    }

    if (!path.startsWith('/api/admin/gift-cards')) return json(res, 404, { error: 'Not found' });
    const admin = await readAdmin(req, db);
    if (!admin) return json(res, 401, { error: 'Unauthorized' });

    if (path === '/api/admin/gift-cards' && req.method === 'GET') {
      return json(res, 200, await adminGiftCardReport(db));
    }
    if (path === '/api/admin/gift-cards/rep' && req.method === 'POST') {
      const result = await assignGiftCardRep(db, req.body?.purchaseId, req.body?.repSlug || null);
      if (!result.ok) return json(res, result.status || 400, { error: result.error });
      return json(res, 200, result);
    }
    if (path === '/api/admin/gift-cards/resend' && req.method === 'POST') {
      const result = await resendGiftCardEmails(db, req.body?.purchaseId);
      if (!result.ok) return json(res, result.status || 400, { error: result.error });
      return json(res, 200, result);
    }
    if (path === '/api/admin/gift-cards/issue' && req.method === 'POST') {
      const result = await issueFlaggedGiftCard(db, req.body?.purchaseId);
      if (!result.ok) return json(res, result.status || 400, { error: result.error });
      return json(res, 200, result);
    }
    if (path === '/api/admin/gift-cards/redeem' && req.method === 'POST') {
      const result = await redeemGiftCardAtYard(db, {
        code: req.body?.code,
        amountCents: req.body?.amountCents,
        note: req.body?.note,
      });
      if (!result.ok) return json(res, result.status || 400, { error: result.error, availableCents: result.availableCents });
      return json(res, 200, result);
    }
    return json(res, 404, { error: 'Not found' });
  } catch (error) {
    console.error('[gift-card]', error?.message || error);
    const unavailable = error?.unavailable || /gift_card_|schema cache|PGRST202|42P01/i.test(String(error?.message || ''));
    return json(res, unavailable ? 503 : 500, {
      error: unavailable ? 'Gift cards are not available yet. Please try again shortly.' : 'Gift card request failed.',
    });
  }
}

function json(res, status, body) {
  res.status(status).json(body);
  return true;
}
