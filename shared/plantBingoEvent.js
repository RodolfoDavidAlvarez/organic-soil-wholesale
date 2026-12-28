/**
 * Plant Bingo Night RSVP — Nurturing Nature storefront grand opening.
 * Reuses public.sp_event_registrations. Garden Class #1 interest is stored in
 * customer_type so the existing schema can persist the opt-in without a
 * destructive migration. Every valid RSVP is saved as confirmed.
 */

import { sswFrom, SSW_EMAIL_REPLY_TO } from './sswEmailFrom.js';
import {
  getNewsletterAdminRecipients,
  staffAlertThreadingHeaders,
} from './newsletterNotifications.js';

export const PLANT_BINGO_EVENT = Object.freeze({
  key: 'plant-bingo-2027-01-23',
  name: 'Plant Bingo Night',
  startsAt: '2027-01-23T17:00:00-07:00',
  endsAt: '2027-01-23T20:00:00-07:00',
  canonicalUrl: 'https://www.organicsoilwholesale.com/plant-bingo',
  locationName: 'Nurturing Nature storefront',
  locationAddress: '4750 N Central Ave, Suite 100, Phoenix, AZ',
  mapsUrl:
    'https://www.google.com/maps/dir/?api=1&destination=4750+N+Central+Ave%2C+Suite+100%2C+Phoenix%2C+AZ',
});

export const PLANT_BINGO_GUEST_TYPE = 'plant-bingo';
export const PLANT_BINGO_GARDEN_CLASS_TYPE = 'garden-class-1';
export const GARDEN_CLASS_INTEREST_EVENT = Object.freeze({
  key: 'ssw-garden-classes-2027',
  name: 'SSW Garden Classes 2027',
  startsAt: '2027-02-06T10:00:00-07:00',
});
export const PLANT_BINGO_UTM_KEYS = Object.freeze([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
]);
export const STAFF_PLANT_BINGO_SUBJECT = 'New Plant Bingo Night RSVP';
export const STAFF_PLANT_BINGO_THREAD_ID = '<ssw-staff-plant-bingo@soilseedandwater.com>';
export const GUEST_PLANT_BINGO_SUBJECT = "You're on the list for Plant Bingo Night";

export function plantBingoCustomerType(gardenClassInterest) {
  return gardenClassInterest ? PLANT_BINGO_GARDEN_CLASS_TYPE : PLANT_BINGO_GUEST_TYPE;
}

export function hasGardenClassInterest(customerType) {
  return String(customerType || '') === PLANT_BINGO_GARDEN_CLASS_TYPE;
}

function trimUtm(value) {
  return String(value || '').trim().slice(0, 140) || null;
}

export function normalizePlantBingoAttribution(input = {}) {
  const nested = input.attribution && typeof input.attribution === 'object' ? input.attribution : {};
  const attribution = {};
  for (const key of PLANT_BINGO_UTM_KEYS) {
    attribution[key] = trimUtm(input[key] || nested[key]);
  }
  return attribution;
}

export function compactPlantBingoSource(base, attribution = {}) {
  const parts = [String(base || 'plant-bingo-rsvp').trim() || 'plant-bingo-rsvp'];
  const short = {
    utm_source: 's',
    utm_medium: 'm',
    utm_campaign: 'c',
    utm_content: 'n',
    utm_term: 't',
  };
  for (const key of PLANT_BINGO_UTM_KEYS) {
    if (attribution[key]) parts.push(`${short[key]}:${attribution[key]}`);
  }
  return parts.join('|').slice(0, 120);
}

export function serializePlantBingoAttribution(attribution = {}) {
  const payload = {};
  for (const key of PLANT_BINGO_UTM_KEYS) {
    if (attribution[key]) payload[key] = attribution[key];
  }
  return Object.keys(payload).length ? JSON.stringify(payload) : null;
}

export function normalizePlantBingoRegistration(input = {}) {
  const attribution = normalizePlantBingoAttribution(input);
  const baseSource = String(input.source || 'plant-bingo-rsvp').trim().slice(0, 80);
  return {
    fullName: String(input.fullName || input.name || '').trim().slice(0, 120),
    email: String(input.email || '').trim().toLowerCase().slice(0, 254),
    phone: String(input.phone || '').trim().slice(0, 30),
    source: compactPlantBingoSource(baseSource, attribution),
    attribution,
    attributionJson: serializePlantBingoAttribution(attribution),
    eventUpdatesConsent: input.eventUpdatesConsent === true,
    marketingConsent: input.marketingConsent === true,
    gardenClassInterest: input.gardenClassInterest === true || input.gardenClassOptIn === true,
    website: String(input.website || '').trim(),
    kind: String(input.kind || 'rsvp').trim() === 'class-interest' ? 'class-interest' : 'rsvp',
  };
}

export function validatePlantBingoRegistration(input = {}) {
  const registration = normalizePlantBingoRegistration(input);
  if (registration.website) return { ok: true, bot: true, registration };
  if (registration.fullName.length < 2) return { ok: false, error: 'Please enter your full name.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(registration.email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (registration.phone.replace(/\D/g, '').length < 10) {
    return { ok: false, error: 'Please enter a valid phone number.' };
  }
  if (!registration.eventUpdatesConsent) {
    return { ok: false, error: 'Please confirm that we may email you about Plant Bingo Night.' };
  }
  return { ok: true, bot: false, registration };
}

export function plantBingoStatusPayload() {
  return {
    open: true,
    eventKey: PLANT_BINGO_EVENT.key,
    eventStartsAt: PLANT_BINGO_EVENT.startsAt,
  };
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function findCustomer(db, email) {
  const { data, error } = await db
    .from('sp_customers')
    .select('id')
    .ilike('email', email)
    .maybeSingle();
  if (error) throw error;
  return data || null;
}

export async function getPlantBingoStatus() {
  return plantBingoStatusPayload();
}

function isMissingPlantBingoRpc(error) {
  const text = `${error?.code || ''} ${error?.message || ''} ${error?.details || ''}`;
  return /PGRST202|42883|could not find the function|does not exist|schema cache/i.test(text);
}

async function savePlantBingoRegistrationViaRpc(db, registration) {
  if (typeof db?.rpc !== 'function') return null;
  const customer = await findCustomer(db, registration.email);
  const { data, error } = await db.rpc('plant_bingo_register', {
    p_full_name: registration.fullName,
    p_email: registration.email,
    p_phone: registration.phone,
    p_customer_type: plantBingoCustomerType(registration.gardenClassInterest),
    p_source: registration.source,
    p_marketing_consent: registration.marketingConsent,
    p_attribution: registration.attributionJson,
    p_customer_id: customer?.id || null,
  });
  if (error) {
    if (isMissingPlantBingoRpc(error)) return null;
    throw new Error(error.message || 'Plant Bingo RSVP was not saved.');
  }
  const payload = typeof data === 'string' ? JSON.parse(data) : data;
  const saved = payload?.registration || payload;
  if (!saved?.id) return null;
  return { registration: saved, created: Boolean(payload?.created) };
}

export async function savePlantBingoRegistration({ db, registration }) {
  const rpcSaved = await savePlantBingoRegistrationViaRpc(db, registration);
  if (rpcSaved) return rpcSaved;

  const now = new Date().toISOString();
  const { data: existing, error: existingError } = await db
    .from('sp_event_registrations')
    .select('id, created_at, status, customer_type, admin_notification_status, full_name, email, phone')
    .eq('event_key', PLANT_BINGO_EVENT.key)
    .eq('email_normalized', registration.email)
    .maybeSingle();
  if (existingError) throw existingError;

  if (existing?.id) {
    const nextType = registration.gardenClassInterest
      ? PLANT_BINGO_GARDEN_CLASS_TYPE
      : existing.customer_type || PLANT_BINGO_GUEST_TYPE;
    if (registration.gardenClassInterest && existing.customer_type !== PLANT_BINGO_GARDEN_CLASS_TYPE) {
      const { data: updated, error: updateError } = await db
        .from('sp_event_registrations')
        .update({
          customer_type: nextType,
          full_name: registration.fullName || existing.full_name,
          phone: registration.phone || existing.phone,
          updated_at: now,
        })
        .eq('id', existing.id)
        .select()
        .single();
      if (updateError) throw updateError;
      return { registration: updated || { ...existing, customer_type: nextType }, created: false };
    }
    return { registration: existing, created: false };
  }

  const customer = await findCustomer(db, registration.email);

  const row = {
    event_key: PLANT_BINGO_EVENT.key,
    event_name: PLANT_BINGO_EVENT.name,
    event_starts_at: PLANT_BINGO_EVENT.startsAt,
    full_name: registration.fullName,
    email: registration.email,
    email_normalized: registration.email,
    phone: registration.phone,
    customer_type: plantBingoCustomerType(registration.gardenClassInterest),
    source: registration.source,
    event_updates_consent: true,
    event_updates_consented_at: now,
    marketing_consent: registration.marketingConsent,
    marketing_consented_at: registration.marketingConsent ? now : null,
    marketing_sync_status: registration.marketingConsent ? 'pending' : 'not_requested',
    marketing_sync_error: null,
    customer_id: customer?.id || null,
    status: 'confirmed',
    admin_notification_status: 'pending',
  };
  if (registration.attributionJson) row.attribution = registration.attributionJson;

  let insertResult = await db
    .from('sp_event_registrations')
    .insert(row)
    .select()
    .single();
  if (insertResult.error && /attribution/i.test(String(insertResult.error.message || ''))) {
    delete row.attribution;
    insertResult = await db
      .from('sp_event_registrations')
      .insert(row)
      .select()
      .single();
  }
  const { data: saved, error: saveError } = insertResult;

  if (saveError) {
    const duplicate = String(saveError.code || '') === '23505'
      || /duplicate|unique/i.test(String(saveError.message || ''));
    if (duplicate) {
      const { data: raced, error: racedError } = await db
        .from('sp_event_registrations')
        .select('*')
        .eq('event_key', PLANT_BINGO_EVENT.key)
        .eq('email_normalized', registration.email)
        .maybeSingle();
      if (racedError) throw racedError;
      if (raced?.id) return { registration: raced, created: false };
    }
    throw new Error(saveError.message || 'Plant Bingo RSVP was not saved.');
  }
  if (!saved?.id) throw new Error('Plant Bingo RSVP was not saved.');

  return { registration: saved, created: true };
}

function guestEmailHtml({ registration }) {
  const firstName = escapeHtml(String(registration.full_name || '').split(/\s+/)[0] || 'there');
  const heading = 'Your Plant Bingo Night RSVP is saved';
  const intro = 'Free entry is reserved with this RSVP. Please arrive at 5:00 PM for check-in.';
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;background:#f4f0e3;font-family:Arial,Helvetica,sans-serif;color:#1d3326;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f0e3;padding:24px 12px;">
      <tr><td align="center">
        <table role="presentation" width="100%" style="max-width:560px;background:#ffffff;border-radius:18px;overflow:hidden;">
          <tr><td style="background:#1d3b2a;color:#f6e7c1;padding:22px 24px;">
            <p style="margin:0;letter-spacing:.16em;font-size:11px;font-weight:700;">SOIL SEED &amp; WATER × NURTURING NATURE</p>
            <h1 style="margin:10px 0 0;font-size:26px;line-height:1.2;color:#ffffff;">${heading}</h1>
          </td></tr>
          <tr><td style="padding:24px;">
            <p style="margin:0 0 14px;font-size:16px;line-height:1.6;">Hi ${firstName},</p>
            <p style="margin:0 0 14px;font-size:16px;line-height:1.6;">${intro}</p>
            <p style="margin:0 0 8px;font-size:15px;line-height:1.6;"><strong>Saturday, January 23, 2027</strong><br>5:00 PM – 8:00 PM Phoenix time</p>
            <p style="margin:0 0 14px;font-size:15px;line-height:1.6;"><strong>Nurturing Nature storefront</strong><br>4750 N Central Ave, Suite 100, Phoenix, AZ</p>
            <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">First 3 bingo sheets are complimentary. Additional sheets are $3. Bingo daubers are $3. Stickers are complimentary.</p>
            <p style="margin:0 0 18px;font-size:15px;line-height:1.6;">11 rounds. Prizes include plants, Sabrina Kills Bugs, and Mikey's Worm Poop — high-quality vermicompost.</p>
            <p style="margin:0 0 10px;"><a href="${PLANT_BINGO_EVENT.mapsUrl}" style="color:#1d3b2a;font-weight:700;">Get directions</a></p>
            <p style="margin:0;"><a href="${PLANT_BINGO_EVENT.canonicalUrl}" style="color:#1d3b2a;font-weight:700;">View the event page</a></p>
          </td></tr>
          <tr><td style="padding:16px 24px;background:#f7f4ea;color:#5d6b60;font-size:12px;">Questions? Call (623) 263-3386</td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
}

function staffEmailHtml(registration) {
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;background:#eef2ed;font-family:Arial,Helvetica,sans-serif;color:#243229;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px;">
      <tr><td align="center">
        <table role="presentation" width="100%" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;">
          <tr><td style="background:#1d3b2a;color:#ffffff;padding:20px 24px;">
            <h1 style="margin:0;font-size:22px;">Plant Bingo confirmed RSVP</h1>
          </td></tr>
          <tr><td style="padding:20px 24px;font-size:15px;line-height:1.6;">
            <p style="margin:0 0 8px;"><strong>Name:</strong> ${escapeHtml(registration.full_name)}</p>
            <p style="margin:0 0 8px;"><strong>Email:</strong> ${escapeHtml(registration.email)}</p>
            <p style="margin:0 0 8px;"><strong>Phone:</strong> ${escapeHtml(registration.phone)}</p>
            <p style="margin:0 0 8px;"><strong>Status:</strong> ${escapeHtml(registration.status)}</p>
            <p style="margin:0 0 8px;"><strong>Garden Class #1 interest:</strong> ${hasGardenClassInterest(registration.customer_type) ? 'Yes' : 'No'}</p>
            <p style="margin:0;"><strong>Source:</strong> ${escapeHtml(registration.source)}</p>
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
}

export async function sendPlantBingoGuestEmail({ resend, registration }) {
  if (!resend || !registration?.email) return { status: 'skipped' };
  const subject = GUEST_PLANT_BINGO_SUBJECT;
  const result = await resend.emails.send({
    from: sswFrom('Soil Seed & Water'),
    to: [registration.email],
    replyTo: SSW_EMAIL_REPLY_TO,
    subject,
    html: guestEmailHtml({ registration }),
  });
  if (result?.error) throw new Error(result.error.message || 'Guest confirmation email failed.');
  return { status: 'sent', id: result?.data?.id || result?.id || null, subject };
}

export async function sendPlantBingoAdminNotification({
  db,
  resend,
  registration,
  recipients = getNewsletterAdminRecipients(),
}) {
  const { data: claimed, error: claimError } = await db
    .from('sp_event_registrations')
    .update({ admin_notification_status: 'sending', admin_notification_error: null })
    .eq('id', registration.id)
    .in('admin_notification_status', ['pending', 'failed'])
    .select()
    .maybeSingle();
  if (claimError) throw claimError;
  if (!claimed) return { status: 'already_processed', staffEmails: [] };

  if (!recipients.length || !resend) {
    await db.from('sp_event_registrations').update({
      admin_notification_status: 'failed',
      admin_notification_error: 'Plant Bingo staff alert was not sent because email delivery was unavailable.',
    }).eq('id', claimed.id);
    return { status: 'failed', staffEmails: [] };
  }

  const staffEmails = [];
  try {
    for (const recipient of recipients) {
      const result = await resend.emails.send({
        from: sswFrom('Soil Seed & Water'),
        to: [recipient.email],
        replyTo: SSW_EMAIL_REPLY_TO,
        subject: STAFF_PLANT_BINGO_SUBJECT,
        html: staffEmailHtml(claimed),
        headers: staffAlertThreadingHeaders(STAFF_PLANT_BINGO_THREAD_ID),
      });
      if (result?.error) throw new Error(result.error.message || 'Staff alert was not accepted.');
      staffEmails.push({
        to: recipient.email,
        subject: STAFF_PLANT_BINGO_SUBJECT,
        id: result?.data?.id || result?.id || null,
      });
    }
    await db.from('sp_event_registrations').update({
      admin_notification_status: 'sent',
      admin_notification_provider_id: staffEmails[0]?.id || null,
      admin_notification_sent_at: new Date().toISOString(),
      admin_notification_error: null,
    }).eq('id', claimed.id);
    return { status: 'sent', staffEmails };
  } catch (error) {
    const messageText = String(error?.message || 'Notification failed').slice(0, 500);
    await db.from('sp_event_registrations').update({
      admin_notification_status: 'failed',
      admin_notification_error: messageText,
    }).eq('id', claimed.id);
    throw error;
  }
}

export async function saveGardenClassInterest({ db, registration }) {
  const now = new Date().toISOString();
  const { data: existing, error: existingError } = await db
    .from('sp_event_registrations')
    .select('id, created_at, status, customer_type, admin_notification_status, full_name, email, phone')
    .eq('event_key', GARDEN_CLASS_INTEREST_EVENT.key)
    .eq('email_normalized', registration.email)
    .maybeSingle();
  if (existingError) throw existingError;
  if (existing?.id) return { registration: existing, created: false };

  const customer = await findCustomer(db, registration.email);
  const row = {
    event_key: GARDEN_CLASS_INTEREST_EVENT.key,
    event_name: GARDEN_CLASS_INTEREST_EVENT.name,
    event_starts_at: GARDEN_CLASS_INTEREST_EVENT.startsAt,
    full_name: registration.fullName,
    email: registration.email,
    email_normalized: registration.email,
    phone: registration.phone,
    customer_type: PLANT_BINGO_GARDEN_CLASS_TYPE,
    source: compactPlantBingoSource('plant-bingo-class-interest', registration.attribution),
    event_updates_consent: true,
    event_updates_consented_at: now,
    marketing_consent: registration.marketingConsent,
    marketing_consented_at: registration.marketingConsent ? now : null,
    marketing_sync_status: registration.marketingConsent ? 'pending' : 'not_requested',
    customer_id: customer?.id || null,
    status: 'confirmed',
    admin_notification_status: 'skipped',
  };
  if (registration.attributionJson) row.attribution = registration.attributionJson;

  let insertResult = await db.from('sp_event_registrations').insert(row).select().single();
  if (insertResult.error && /attribution/i.test(String(insertResult.error.message || ''))) {
    delete row.attribution;
    insertResult = await db.from('sp_event_registrations').insert(row).select().single();
  }
  if (insertResult.error) {
    const duplicate = String(insertResult.error.code || '') === '23505'
      || /duplicate|unique/i.test(String(insertResult.error.message || ''));
    if (duplicate) {
      const { data: raced } = await db
        .from('sp_event_registrations')
        .select('*')
        .eq('event_key', GARDEN_CLASS_INTEREST_EVENT.key)
        .eq('email_normalized', registration.email)
        .maybeSingle();
      if (raced?.id) return { registration: raced, created: false };
    }
    throw new Error(insertResult.error.message || 'Class interest was not saved.');
  }
  return { registration: insertResult.data, created: true };
}

export async function submitPlantBingoRegistration({
  db,
  input,
  subscribeNewsletterContact,
  resend,
  recipients = getNewsletterAdminRecipients(),
}) {
  const validation = validatePlantBingoRegistration(input);
  if (!validation.ok) return { ok: false, status: 400, error: validation.error };
  if (validation.bot) return { ok: true, bot: true };

  if (validation.registration.kind === 'class-interest') {
    const savedInterest = await saveGardenClassInterest({
      db,
      registration: { ...validation.registration, gardenClassInterest: true },
    });
    return {
      ok: true,
      bot: false,
      created: savedInterest.created,
      alreadyRegistered: !savedInterest.created,
      classInterest: true,
      registration: savedInterest.registration,
      message: savedInterest.created
        ? "You're on the Garden Class interest list."
        : "You're already on the Garden Class interest list!",
    };
  }

  const saved = await savePlantBingoRegistration({
    db,
    registration: validation.registration,
  });

  let marketingSyncStatus = saved.registration.marketing_sync_status;
  if (
    saved.created
    && validation.registration.marketingConsent
    && typeof subscribeNewsletterContact === 'function'
  ) {
    try {
      const result = await subscribeNewsletterContact(db, {
        email: validation.registration.email,
        name: validation.registration.fullName,
        phone: validation.registration.phone,
        customerCategory: 'home-gardener',
        source: validation.registration.source.slice(0, 100),
      });
      marketingSyncStatus = result.status === 'opted_out' ? 'opted_out' : 'subscribed';
      await db.from('sp_event_registrations').update({
        marketing_sync_status: marketingSyncStatus,
        marketing_sync_error: null,
      }).eq('id', saved.registration.id);
    } catch (error) {
      marketingSyncStatus = 'failed';
      await db.from('sp_event_registrations').update({
        marketing_sync_status: 'failed',
        marketing_sync_error: String(error?.message || 'Newsletter sync failed').slice(0, 500),
      }).eq('id', saved.registration.id);
    }
  }

  let notificationStatus = saved.registration.admin_notification_status;
  if (saved.created) {
    try {
      const notification = await sendPlantBingoAdminNotification({
        db,
        resend,
        registration: saved.registration,
        recipients,
      });
      notificationStatus = notification.status;
    } catch (error) {
      notificationStatus = 'failed';
      console.error('[Plant Bingo RSVP] Admin notification error:', error?.message || error);
    }
    try {
      await sendPlantBingoGuestEmail({ resend, registration: saved.registration });
    } catch (error) {
      console.error('[Plant Bingo RSVP] Guest email error:', error?.message || error);
    }
  }

  const alreadyRegistered = !saved.created;
  const message = alreadyRegistered
    ? "You're already on the list!"
    : "You're on the list for Plant Bingo Night.";

  return {
    ok: true,
    bot: false,
    created: saved.created,
    alreadyRegistered,
    registration: saved.registration,
    marketingSyncStatus,
    notificationStatus,
    message,
  };
}
