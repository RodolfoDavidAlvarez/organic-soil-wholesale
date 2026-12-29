/**
 * Plant Bingo Night RSVP — Nurturing Nature storefront.
 * Reuses public.sp_event_registrations. Multi-event RSVPs save one confirmed
 * row per selected catalog event_key. Plant Bingo is split into two 50-guest
 * sessions. Existing rows without a session_key count toward Session 2.
 */

import { sswFrom, SSW_EMAIL_REPLY_TO } from './sswEmailFrom.js';
import {
  DEFAULT_PLANT_BINGO_RSVP_KEYS,
  PLANT_BINGO_SESSIONS,
  getPlantBingoSession,
  getSswEvent,
  listSswEvents,
  normalizePlantBingoSessionKey,
  normalizeSelectedEventKeys,
  publicEventSummary,
} from './sswEventCatalog.js';
import {
  intakeColumns,
  isMissingColumnError,
  normalizeEventIntake,
  validateEventIntake,
} from './eventIntake.js';
import {
  getEventStaffRecipients,
  sendEventStaffNotifications,
} from './eventStaffNotifications.js';
import { subscribeEventMarketingContact } from './eventMarketingGuard.js';

export const PLANT_BINGO_EVENT = Object.freeze({
  key: 'plant-bingo-2027-01-23',
  name: 'Plant Bingo Night',
  startsAt: '2027-01-23T14:00:00-07:00',
  endsAt: '2027-01-23T20:00:00-07:00',
  canonicalUrl: 'https://www.organicsoilwholesale.com/plant-bingo',
  locationName: 'Nurturing Nature storefront',
  locationAddress: '4750 N Central Ave, Suite 100, Phoenix, AZ',
  mapsUrl:
    'https://www.google.com/maps/dir/?api=1&destination=4750+N+Central+Ave%2C+Suite+100%2C+Phoenix%2C+AZ',
});

export const PLANT_BINGO_GUEST_TYPE = 'plant-bingo';
export const PLANT_BINGO_GARDEN_CLASS_TYPE = 'garden-class-1';
export const PLANT_BINGO_SESSION_CAPACITY = 50;
export const GARDEN_CLASS_INTEREST_EVENT = Object.freeze({
  key: 'spring-soil-garden-class-2027-02-06',
  name: 'Garden Class #1: Soil Health & Spring Prep',
  startsAt: '2027-02-06T10:00:00-07:00',
});
export {
  PLANT_BINGO_FEATURED_PRIZES,
  PLANT_BINGO_PAGE_EVENT_KEYS,
  PLANT_BINGO_VARIETY_NOTE,
  listSswEvents,
  publicEventSummary,
} from './sswEventCatalog.js';
export const PLANT_BINGO_UTM_KEYS = Object.freeze([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
]);
export const STAFF_PLANT_BINGO_SUBJECT = 'New SSW event signup';
export const STAFF_PLANT_BINGO_THREAD_ID = '<ssw-staff-event-signup@soilseedandwater.com>';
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

export function resolvedPlantBingoSessionKey(row = {}) {
  const stored = normalizePlantBingoSessionKey(row.session_key || row.sessionKey);
  if (stored) return stored;
  if (String(row.event_key || PLANT_BINGO_EVENT.key) === PLANT_BINGO_EVENT.key) return 'session-2';
  return '';
}

export function normalizePlantBingoRegistration(input = {}) {
  const attribution = normalizePlantBingoAttribution(input);
  const baseSource = String(input.source || 'plant-bingo-rsvp').trim().slice(0, 80);
  const intake = normalizeEventIntake(input);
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
    selectedEventKeys: normalizeSelectedEventKeys(input),
    sessionKey: normalizePlantBingoSessionKey(input.sessionKey || input.session),
    ...intake,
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
  const intakeCheck = validateEventIntake(registration);
  if (!intakeCheck.ok) return { ok: false, error: intakeCheck.error };
  if (!registration.eventUpdatesConsent) {
    return { ok: false, error: 'Please confirm that we may email you about the events you selected.' };
  }
  if (!registration.selectedEventKeys.length) {
    return { ok: false, error: 'Please select at least one event.' };
  }
  if (
    registration.selectedEventKeys.includes(PLANT_BINGO_EVENT.key)
    && !registration.sessionKey
  ) {
    return { ok: false, error: 'Please choose Session 1 or Session 2.' };
  }
  return { ok: true, bot: false, registration };
}

export function emptyPlantBingoSessions() {
  return PLANT_BINGO_SESSIONS.map((session) => ({
    ...session,
    confirmed: 0,
    remaining: session.capacity,
    full: false,
  }));
}

export function plantBingoStatusPayload(sessions = emptyPlantBingoSessions()) {
  return {
    open: true,
    eventKey: PLANT_BINGO_EVENT.key,
    eventStartsAt: PLANT_BINGO_EVENT.startsAt,
    events: listSswEvents().map(publicEventSummary),
    defaultSelectedEventKeys: [...DEFAULT_PLANT_BINGO_RSVP_KEYS],
    sessions,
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

export async function countPlantBingoSessions(db) {
  const sessions = emptyPlantBingoSessions();
  if (!db) return sessions;
  const { data, error } = await db
    .from('sp_event_registrations')
    .select('id, session_key, status, event_key')
    .eq('event_key', PLANT_BINGO_EVENT.key)
    .eq('status', 'confirmed');
  if (error) {
    if (isMissingColumnError(error, 'session_key')) {
      const fallback = await db
        .from('sp_event_registrations')
        .select('id, status, event_key')
        .eq('event_key', PLANT_BINGO_EVENT.key)
        .eq('status', 'confirmed');
      if (fallback.error) throw fallback.error;
      const confirmed = (fallback.data || []).length;
      return sessions.map((session) => (
        session.key === 'session-2'
          ? { ...session, confirmed, remaining: Math.max(session.capacity - confirmed, 0), full: confirmed >= session.capacity }
          : session
      ));
    }
    throw error;
  }
  const counts = { 'session-1': 0, 'session-2': 0 };
  for (const row of data || []) {
    const key = resolvedPlantBingoSessionKey(row);
    if (counts[key] != null) counts[key] += 1;
  }
  return sessions.map((session) => {
    const confirmed = counts[session.key] || 0;
    return {
      ...session,
      confirmed,
      remaining: Math.max(session.capacity - confirmed, 0),
      full: confirmed >= session.capacity,
    };
  });
}

export async function getPlantBingoStatus(db) {
  const sessions = await countPlantBingoSessions(db);
  return plantBingoStatusPayload(sessions);
}

function isMissingPlantBingoRpc(error) {
  const text = `${error?.code || ''} ${error?.message || ''} ${error?.details || ''}`;
  return /PGRST202|42883|could not find the function|does not exist|schema cache/i.test(text);
}

async function savePlantBingoRegistrationViaRpc(db, registration) {
  if (typeof db?.rpc !== 'function') return null;
  const customer = await findCustomer(db, registration.email);
  const { data, error } = await db.rpc('plant_bingo_register_session', {
    p_full_name: registration.fullName,
    p_email: registration.email,
    p_phone: registration.phone,
    p_customer_type: registration.customerType,
    p_source: registration.source,
    p_marketing_consent: registration.marketingConsent,
    p_attribution: registration.attributionJson,
    p_customer_id: customer?.id || null,
    p_session_key: registration.sessionKey,
    p_zip_code: registration.zipCode,
    p_heard_about: registration.heardAbout || null,
    p_gardening_focus: registration.gardeningFocus || null,
  });
  if (error) {
    if (isMissingPlantBingoRpc(error)) return null;
    if (/session is full/i.test(String(error.message || ''))) {
      const fullError = new Error('This Plant Bingo session is full. Please choose the other session.');
      fullError.status = 409;
      throw fullError;
    }
    throw new Error(error.message || 'Plant Bingo RSVP was not saved.');
  }
  const payload = typeof data === 'string' ? JSON.parse(data) : data;
  const saved = payload?.registration || payload;
  if (!saved?.id) return null;
  return { registration: saved, created: Boolean(payload?.created) };
}

function registrationRow({ registration, event, now, customerId, session }) {
  const startsAt = session?.startsAt || event.startsAt;
  const eventName = session ? `${event.name} · ${session.name}` : event.name;
  const row = {
    event_key: event.key,
    event_name: eventName,
    event_starts_at: startsAt,
    full_name: registration.fullName,
    email: registration.email,
    email_normalized: registration.email,
    phone: registration.phone,
    source: registration.source,
    event_updates_consent: true,
    event_updates_consented_at: now,
    marketing_consent: registration.marketingConsent,
    marketing_consented_at: registration.marketingConsent ? now : null,
    marketing_sync_status: registration.marketingConsent ? 'pending' : 'not_requested',
    marketing_sync_error: null,
    customer_id: customerId,
    status: 'confirmed',
    admin_notification_status: event.key === PLANT_BINGO_EVENT.key ? 'pending' : 'skipped',
    ...intakeColumns(registration),
  };
  if (session?.key) row.session_key = session.key;
  if (registration.attributionJson) row.attribution = registration.attributionJson;
  return row;
}

async function insertRegistrationRow(db, row) {
  let insertResult = await db.from('sp_event_registrations').insert(row).select().single();
  if (insertResult.error && /attribution|zip_code|heard_about|gardening_focus|session_key/i.test(String(insertResult.error.message || ''))) {
    const fallback = { ...row };
    delete fallback.attribution;
    delete fallback.zip_code;
    delete fallback.heard_about;
    delete fallback.gardening_focus;
    delete fallback.session_key;
    insertResult = await db.from('sp_event_registrations').insert(fallback).select().single();
  }
  return insertResult;
}

export async function savePlantBingoRegistration({ db, registration }) {
  const rpcSaved = await savePlantBingoRegistrationViaRpc(db, registration);
  if (rpcSaved) return rpcSaved;

  const session = getPlantBingoSession(registration.sessionKey) || getPlantBingoSession('session-2');
  const now = new Date().toISOString();
  const { data: existing, error: existingError } = await db
    .from('sp_event_registrations')
    .select('id, created_at, status, customer_type, admin_notification_status, full_name, email, phone, session_key, event_key')
    .eq('event_key', PLANT_BINGO_EVENT.key)
    .eq('email_normalized', registration.email)
    .maybeSingle();
  if (existingError && !isMissingColumnError(existingError, 'session_key')) throw existingError;
  const existingRow = existingError
    ? (await db
      .from('sp_event_registrations')
      .select('id, created_at, status, customer_type, admin_notification_status, full_name, email, phone, event_key')
      .eq('event_key', PLANT_BINGO_EVENT.key)
      .eq('email_normalized', registration.email)
      .maybeSingle()).data
    : existing;

  if (existingRow?.id) {
    return { registration: existingRow, created: false };
  }

  const sessions = await countPlantBingoSessions(db);
  const selected = sessions.find((item) => item.key === session.key);
  if (selected?.full) {
    const fullError = new Error('This Plant Bingo session is full. Please choose the other session.');
    fullError.status = 409;
    throw fullError;
  }

  const customer = await findCustomer(db, registration.email);
  const row = registrationRow({
    registration,
    event: getSswEvent(PLANT_BINGO_EVENT.key),
    now,
    customerId: customer?.id || null,
    session,
  });
  const insertResult = await insertRegistrationRow(db, row);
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

export async function saveCatalogEventRegistration({ db, registration, event }) {
  if (!event?.key) throw new Error('Event was not saved.');
  if (event.key === PLANT_BINGO_EVENT.key) {
    return savePlantBingoRegistration({ db, registration });
  }

  const now = new Date().toISOString();
  const { data: existing, error: existingError } = await db
    .from('sp_event_registrations')
    .select('id, created_at, status, customer_type, admin_notification_status, full_name, email, phone, event_key, event_name')
    .eq('event_key', event.key)
    .eq('email_normalized', registration.email)
    .maybeSingle();
  if (existingError) throw existingError;
  if (existing?.id) return { registration: existing, created: false };

  const customer = await findCustomer(db, registration.email);
  const row = registrationRow({
    registration,
    event,
    now,
    customerId: customer?.id || null,
  });
  const insertResult = await insertRegistrationRow(db, row);
  if (insertResult.error) {
    const duplicate = String(insertResult.error.code || '') === '23505'
      || /duplicate|unique/i.test(String(insertResult.error.message || ''));
    if (duplicate) {
      const { data: raced, error: racedError } = await db
        .from('sp_event_registrations')
        .select('*')
        .eq('event_key', event.key)
        .eq('email_normalized', registration.email)
        .maybeSingle();
      if (racedError) throw racedError;
      if (raced?.id) return { registration: raced, created: false };
    }
    throw new Error(insertResult.error.message || `${event.name} RSVP was not saved.`);
  }
  if (!insertResult.data?.id) throw new Error(`${event.name} RSVP was not saved.`);
  return { registration: insertResult.data, created: true };
}

function guestEmailHtml({ registration, selectedEvents = [] }) {
  const firstName = escapeHtml(String(registration.full_name || '').split(/\s+/)[0] || 'there');
  const session = getPlantBingoSession(resolvedPlantBingoSessionKey(registration));
  const heading = 'Your RSVP is saved';
  const intro = session
    ? `Free entry is reserved with this RSVP. Please arrive at ${session.label.split('–')[0].trim()} for ${session.name} check-in if Plant Bingo Night is on your list.`
    : 'Your selected Soil Seed & Water events are saved.';
  const eventItems = (selectedEvents.length ? selectedEvents : [publicEventSummary(getSswEvent(PLANT_BINGO_EVENT.key))])
    .map((event) => `<li style="margin:0 0 8px;"><strong>${escapeHtml(event.name)}</strong><br>${escapeHtml(event.whenLabel)}${event.tentative ? ' · Tentative' : ''}</li>`)
    .join('');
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
            <p style="margin:0 0 8px;font-size:15px;line-height:1.6;"><strong>Events on your RSVP</strong></p>
            <ul style="margin:0 0 14px;padding-left:18px;font-size:15px;line-height:1.6;">${eventItems}</ul>
            <p style="margin:0 0 8px;font-size:15px;line-height:1.6;"><strong>Saturday, January 23, 2027</strong><br>${escapeHtml(session ? `${session.name} · ${session.label}` : '2:00–5:00 PM and 5:00–8:00 PM')} Phoenix time</p>
            <p style="margin:0 0 14px;font-size:15px;line-height:1.6;"><strong>Nurturing Nature storefront</strong><br>4750 N Central Ave, Suite 100, Phoenix, AZ</p>
            <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">First 3 bingo cards are complimentary. Additional cards are $3. Bingo daubers are $3. Stickers are complimentary.</p>
            <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">There is no tiebreaker. If two verified players bingo in the same round, both win a plant. The first person to call bingo gets first pick.</p>
            <p style="margin:0 0 18px;font-size:15px;line-height:1.6;">11 rounds. Prizes include lush plants in a semi-hydroponic setup, Sabrina Kills Bugs, and Mikey's Worm Poop — high-quality vermicompost.</p>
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

export async function sendPlantBingoGuestEmail({ resend, registration, selectedEvents = [] }) {
  if (!resend || !registration?.email) return { status: 'skipped' };
  const subject = GUEST_PLANT_BINGO_SUBJECT;
  const result = await resend.emails.send({
    from: sswFrom('Soil Seed & Water'),
    to: [registration.email],
    replyTo: SSW_EMAIL_REPLY_TO,
    subject,
    html: guestEmailHtml({ registration, selectedEvents }),
  });
  if (result?.error) throw new Error(result.error.message || 'Guest confirmation email failed.');
  return { status: 'sent', id: result?.data?.id || result?.id || null, subject };
}

export async function sendPlantBingoAdminNotification({
  db,
  resend,
  registration,
  selectedEvents = [],
  recipients = getEventStaffRecipients(),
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
      admin_notification_error: 'Event staff alert was not sent because email delivery was unavailable.',
    }).eq('id', claimed.id);
    return { status: 'failed', staffEmails: [] };
  }

  try {
    const results = await sendEventStaffNotifications({
      resend,
      registration: claimed,
      selectedEvents,
      recipients,
    });
    const failures = results.filter((result) => result.status === 'rejected');
    const sent = results.filter((result) => result.status === 'fulfilled');
    if (!sent.length) {
      throw new Error(failures[0]?.reason?.message || 'Staff alert was not accepted.');
    }
    await db.from('sp_event_registrations').update({
      admin_notification_status: 'sent',
      admin_notification_provider_id: sent[0].value?.id || null,
      admin_notification_sent_at: new Date().toISOString(),
      admin_notification_error: failures.length
        ? String(failures[0].reason?.message || 'Some staff copies failed').slice(0, 500)
        : null,
    }).eq('id', claimed.id);
    return {
      status: 'sent',
      staffEmails: sent.map((result) => ({
        to: result.value?.recipient?.email,
        subject: result.value?.subject || STAFF_PLANT_BINGO_SUBJECT,
        id: result.value?.id || null,
      })),
    };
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
  return saveCatalogEventRegistration({
    db,
    registration: {
      ...registration,
      source: compactPlantBingoSource('plant-bingo-class-interest', registration.attribution),
    },
    event: getSswEvent(GARDEN_CLASS_INTEREST_EVENT.key),
  });
}

export async function submitPlantBingoRegistration({
  db,
  input,
  subscribeNewsletterContact,
  resend,
  recipients = getEventStaffRecipients(),
}) {
  const validation = validatePlantBingoRegistration(input);
  if (!validation.ok) return { ok: false, status: 400, error: validation.error };
  if (validation.bot) return { ok: true, bot: true };

  const selectedEvents = validation.registration.selectedEventKeys
    .map((key) => getSswEvent(key))
    .filter(Boolean);
  const savedResults = [];
  try {
    for (const event of selectedEvents) {
      savedResults.push(await saveCatalogEventRegistration({
        db,
        registration: validation.registration,
        event,
      }));
    }
  } catch (error) {
    if (error?.status === 409) {
      return { ok: false, status: 409, error: error.message };
    }
    throw error;
  }

  const createdResults = savedResults.filter((result) => result.created);
  const primary = savedResults.find((result) => result.registration?.event_key === PLANT_BINGO_EVENT.key)
    || savedResults[0];
  const saved = primary;
  const created = createdResults.length > 0;
  const alreadyRegistered = !created;
  const session = getPlantBingoSession(validation.registration.sessionKey);
  const selectedSummaries = selectedEvents.map((event) => {
    const summary = publicEventSummary(event);
    if (event.key === PLANT_BINGO_EVENT.key && session) {
      summary.whenLabel = `Saturday, January 23, 2027 · ${session.name} · ${session.label}`;
    }
    return summary;
  });

  let marketingSyncStatus = saved.registration.marketing_sync_status;
  if (
    created
    && validation.registration.marketingConsent
    && typeof subscribeNewsletterContact === 'function'
  ) {
    try {
      const result = await subscribeEventMarketingContact(db, subscribeNewsletterContact, {
        email: validation.registration.email,
        name: validation.registration.fullName,
        phone: validation.registration.phone,
        customerCategory: validation.registration.customerType || 'home-gardener',
        source: validation.registration.source.slice(0, 100),
        zipCode: validation.registration.zipCode,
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
  const notifyTarget = createdResults.find((result) => result.registration?.event_key === PLANT_BINGO_EVENT.key)
    || createdResults[0];
  if (notifyTarget?.registration?.id) {
    if (notifyTarget.registration.admin_notification_status === 'skipped') {
      await db.from('sp_event_registrations').update({
        admin_notification_status: 'pending',
      }).eq('id', notifyTarget.registration.id);
      notifyTarget.registration.admin_notification_status = 'pending';
    }
    try {
      const notification = await sendPlantBingoAdminNotification({
        db,
        resend,
        registration: notifyTarget.registration,
        selectedEvents: selectedSummaries,
        recipients,
      });
      notificationStatus = notification.status;
    } catch (error) {
      notificationStatus = 'failed';
      console.error('[Plant Bingo RSVP] Admin notification error:', error?.message || error);
    }
    try {
      await sendPlantBingoGuestEmail({
        resend,
        registration: notifyTarget.registration,
        selectedEvents: selectedSummaries,
      });
    } catch (error) {
      console.error('[Plant Bingo RSVP] Guest email error:', error?.message || error);
    }
  }

  const message = alreadyRegistered
    ? "You're already on the list!"
    : selectedEvents.length > 1
      ? "You're on the list for your selected events."
      : session
        ? `You're on the list for Plant Bingo Night, ${session.name} (${session.label}).`
        : `You're on the list for ${selectedEvents[0]?.name || 'Plant Bingo Night'}.`;

  return {
    ok: true,
    bot: false,
    created,
    alreadyRegistered,
    classInterest: validation.registration.kind === 'class-interest',
    registration: saved.registration,
    registrations: savedResults.map((result) => result.registration),
    selectedEvents: selectedSummaries,
    sessionKey: validation.registration.sessionKey || resolvedPlantBingoSessionKey(saved.registration),
    marketingSyncStatus,
    notificationStatus,
    message,
  };
}
