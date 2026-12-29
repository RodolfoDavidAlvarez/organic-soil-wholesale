/**
 * Generic 2027 event signup used by /events landing pages.
 * Plant Bingo keeps its dedicated /plant-bingo flow and session caps.
 */

import {
  getSswEvent,
  getSswEventBySlug,
  listEventsHub,
  publicEventSummary,
} from './sswEventCatalog.js';
import {
  intakeColumns,
  normalizeEventIntake,
  validateEventIntake,
} from './eventIntake.js';
import {
  getEventStaffRecipients,
  sendEventStaffNotifications,
} from './eventStaffNotifications.js';
import {
  compactPlantBingoSource,
  normalizePlantBingoAttribution,
  saveCatalogEventRegistration,
  serializePlantBingoAttribution,
} from './plantBingoEvent.js';
import { subscribeEventMarketingContact } from './eventMarketingGuard.js';

export function eventsHubPayload() {
  return {
    events: listEventsHub().map(publicEventSummary),
  };
}

export function normalizeEventSignup(input = {}) {
  const attribution = normalizePlantBingoAttribution(input);
  const event = getSswEvent(input.eventKey) || getSswEventBySlug(input.slug || input.eventSlug);
  return {
    fullName: String(input.fullName || input.name || '').trim().slice(0, 120),
    email: String(input.email || '').trim().toLowerCase().slice(0, 254),
    phone: String(input.phone || '').trim().slice(0, 30),
    source: compactPlantBingoSource(String(input.source || 'events-hub').trim().slice(0, 80), attribution),
    attribution,
    attributionJson: serializePlantBingoAttribution(attribution),
    eventUpdatesConsent: input.eventUpdatesConsent === true,
    marketingConsent: input.marketingConsent === true,
    website: String(input.website || '').trim(),
    event,
    sessionKey: '',
    ...normalizeEventIntake(input),
  };
}

export function validateEventSignup(input = {}) {
  const registration = normalizeEventSignup(input);
  if (registration.website) return { ok: true, bot: true, registration };
  if (!registration.event) return { ok: false, error: 'Please choose an event.' };
  if (registration.event.key === 'plant-bingo-2027-01-23') {
    return { ok: false, error: 'Please RSVP for Plant Bingo Night on the Plant Bingo page.', redirect: '/plant-bingo' };
  }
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
    return { ok: false, error: 'Please confirm that we may email you about this event.' };
  }
  return { ok: true, bot: false, registration };
}

async function sendGenericEventAdminNotification({ db, resend, registration, recipients }) {
  const { data: claimed, error: claimError } = await db
    .from('sp_event_registrations')
    .update({ admin_notification_status: 'sending', admin_notification_error: null })
    .eq('id', registration.id)
    .in('admin_notification_status', ['pending', 'failed', 'skipped'])
    .select()
    .maybeSingle();
  if (claimError) throw claimError;
  if (!claimed) return { status: 'already_processed', staffEmails: [] };

  try {
    const results = await sendEventStaffNotifications({
      resend,
      registration: claimed,
      selectedEvents: [publicEventSummary({ ...registration, name: claimed.event_name })],
      recipients,
    });
    const sent = results.filter((result) => result.status === 'fulfilled');
    if (!sent.length) {
      throw new Error(results[0]?.reason?.message || 'Staff alert was not accepted.');
    }
    await db.from('sp_event_registrations').update({
      admin_notification_status: 'sent',
      admin_notification_provider_id: sent[0].value?.id || null,
      admin_notification_sent_at: new Date().toISOString(),
      admin_notification_error: null,
    }).eq('id', claimed.id);
    return {
      status: 'sent',
      staffEmails: sent.map((result) => ({
        to: result.value?.recipient?.email,
        subject: result.value?.subject,
        id: result.value?.id || null,
      })),
    };
  } catch (error) {
    await db.from('sp_event_registrations').update({
      admin_notification_status: 'failed',
      admin_notification_error: String(error?.message || 'Notification failed').slice(0, 500),
    }).eq('id', claimed.id);
    throw error;
  }
}

export async function submitEventSignup({
  db,
  input,
  subscribeNewsletterContact,
  resend,
  recipients = getEventStaffRecipients(),
}) {
  const validation = validateEventSignup(input);
  if (!validation.ok) return { ok: false, status: 400, error: validation.error, redirect: validation.redirect };
  if (validation.bot) return { ok: true, bot: true };

  const saved = await saveCatalogEventRegistration({
    db,
    registration: validation.registration,
    event: validation.registration.event,
  });

  let marketingSyncStatus = saved.registration.marketing_sync_status;
  if (saved.created && validation.registration.marketingConsent && typeof subscribeNewsletterContact === 'function') {
    try {
      const result = await subscribeEventMarketingContact(db, subscribeNewsletterContact, {
        email: validation.registration.email,
        name: validation.registration.fullName,
        phone: validation.registration.phone,
        customerCategory: validation.registration.customerType,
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
  let staffEmails = [];
  if (saved.created) {
    try {
      const notification = await sendGenericEventAdminNotification({
        db,
        resend,
        registration: saved.registration,
        recipients,
      });
      notificationStatus = notification.status;
      staffEmails = notification.staffEmails || [];
    } catch (error) {
      notificationStatus = 'failed';
      console.error('[Event signup] Admin notification error:', error?.message || error);
    }
  }

  return {
    ok: true,
    bot: false,
    created: saved.created,
    alreadyRegistered: !saved.created,
    registration: saved.registration,
    event: publicEventSummary(validation.registration.event),
    marketingSyncStatus,
    notificationStatus,
    staffEmails,
    message: saved.created
      ? `You're on the list for ${validation.registration.event.name}.`
      : "You're already on the list!",
  };
}

export { intakeColumns };
