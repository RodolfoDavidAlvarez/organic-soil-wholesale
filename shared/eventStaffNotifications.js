/**
 * Team-wide event signup alerts. These always go to the five-person SSW
 * events team, independent of the newsletter test-mode flag.
 */

import { sswFrom, SSW_EMAIL_REPLY_TO } from './sswEmailFrom.js';
import { staffAlertThreadingHeaders } from './newsletterNotifications.js';
import {
  labelForEventCustomerType,
  labelForGardeningFocus,
  labelForHeardAbout,
} from './eventIntake.js';

export const EVENT_STAFF_TEAM = Object.freeze([
  { name: 'Rodolfo Alvarez', email: 'ralvarez@soilseedandwater.com' },
  { name: 'Vanessa Martinez', email: 'vanessa@soilseedandwater.com' },
  { name: 'Sabrina Moses', email: 'sabrina@soilseedandwater.com' },
  { name: 'Gabriela Perez', email: 'gperez@soilseedandwater.com' },
  { name: 'Astrid Lopez', email: 'astrid@soilseedandwater.com' },
]);

export const STAFF_EVENT_SIGNUP_SUBJECT = 'New SSW event signup';
export const STAFF_EVENT_SIGNUP_THREAD_ID = '<ssw-staff-event-signup@soilseedandwater.com>';

export function getEventStaffRecipients() {
  return EVENT_STAFF_TEAM;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function guestCallTelHref(phone) {
  const raw = String(phone ?? '').trim();
  if (!raw || /^not provided$/i.test(raw)) return '';
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `tel:+1${digits}`;
  if (digits.length === 11 && digits.startsWith('1')) return `tel:+1${digits.slice(1)}`;
  return `tel:+${digits}`;
}

function row(label, value) {
  return `<tr><td style="padding:12px 14px;border-bottom:1px solid #e8ece6;color:#758078;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.6px;width:34%;">${escapeHtml(label)}</td><td style="padding:12px 14px;border-bottom:1px solid #e8ece6;font-size:15px;color:#243229;">${escapeHtml(value)}</td></tr>`;
}

export function sessionLabelForRegistration(registration = {}) {
  const sessionKey = String(registration.session_key || registration.sessionKey || '').trim();
  if (sessionKey === 'session-1') return 'Session 1 · 2:00–5:00 PM';
  if (sessionKey === 'session-2') return 'Session 2 · 5:00–8:00 PM';
  if (String(registration.event_key || '') === 'plant-bingo-2027-01-23') {
    return 'Session 2 · 5:00–8:00 PM';
  }
  return '';
}

export function buildEventStaffNotification({ registration, selectedEvents = [] } = {}) {
  const name = String(registration?.full_name || registration?.name || '').trim() || 'Not provided';
  const email = String(registration?.email || '').trim();
  const phone = String(registration?.phone || '').trim() || 'Not provided';
  const callHref = guestCallTelHref(phone);
  const eventName = String(registration?.event_name || 'SSW event').trim();
  const sessionLabel = sessionLabelForRegistration(registration);
  const customerType = labelForEventCustomerType(registration?.customer_type || registration?.customerType);
  const zipCode = String(registration?.zip_code || registration?.zipCode || '').trim() || 'Not provided';
  const heardAbout = labelForHeardAbout(registration?.heard_about || registration?.heardAbout);
  const gardeningFocus = labelForGardeningFocus(registration?.gardening_focus || registration?.gardeningFocus);
  const marketing = registration?.marketing_consent === true || registration?.marketingConsent === true
    ? 'Yes — newsletter opt-in'
    : 'No — event reminders only';
  const extraEvents = (selectedEvents || [])
    .map((event) => event?.name)
    .filter(Boolean)
    .join(', ');
  const registeredAt = registration?.created_at ? new Date(registration.created_at) : new Date();
  const when = Number.isNaN(registeredAt.getTime())
    ? 'Just now'
    : registeredAt.toLocaleString('en-US', {
        timeZone: 'America/Phoenix',
        dateStyle: 'medium',
        timeStyle: 'short',
      });

  return {
    subject: STAFF_EVENT_SIGNUP_SUBJECT,
    headers: staffAlertThreadingHeaders(STAFF_EVENT_SIGNUP_THREAD_ID),
    html: `<!doctype html>
<html lang="en">
  <body style="margin:0;background:#eef2ed;font-family:Arial,Helvetica,sans-serif;color:#243229;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px;background:#eef2ed;">
      <tr><td align="center">
        <table role="presentation" width="100%" style="max-width:600px;background:#ffffff;border:1px solid #dfe6dc;border-radius:16px;overflow:hidden;">
          <tr><td style="background:#173526;color:#ffffff;padding:22px 24px;">
            <p style="margin:0;letter-spacing:.16em;font-size:11px;font-weight:700;color:#e4c37a;">SOIL SEED &amp; WATER</p>
            <h1 style="margin:8px 0 0;font-size:24px;line-height:1.25;">New event signup</h1>
          </td></tr>
          <tr><td style="padding:22px 24px;">
            <p style="margin:0 0 16px;font-size:15px;line-height:1.55;color:#4e6253;">${escapeHtml(name)} signed up for ${escapeHtml(eventName)}.</p>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e2e8df;border-radius:12px;border-collapse:separate;overflow:hidden;">
              ${row('Name', name)}
              ${row('Email', email)}
              ${row('Phone', phone)}
              ${row('Event', eventName)}
              ${sessionLabel ? row('Session', sessionLabel) : ''}
              ${extraEvents ? row('Selected events', extraEvents) : ''}
              ${row('Customer type', customerType)}
              ${row('ZIP code', zipCode)}
              ${row('Heard about us', heardAbout)}
              ${row('Gardening focus', gardeningFocus)}
              ${row('Marketing opt-in', marketing)}
              ${row('Registered', `${when} AZ`)}
            </table>
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:16px;"><tr>
              <td width="49%"><a href="mailto:${escapeHtml(email)}" style="display:block;padding:13px 10px;border-radius:9px;background:#173526;color:#ffffff;text-decoration:none;text-align:center;font-size:14px;font-weight:800;">Email guest</a></td>
              <td width="2%">&nbsp;</td>
              <td width="49%">${callHref
                ? `<a href="${escapeHtml(callHref)}" style="display:block;padding:12px 10px;border:1px solid #cbd6c8;border-radius:9px;background:#ffffff;color:#173526;text-decoration:none;text-align:center;font-size:14px;font-weight:800;">Call guest</a>`
                : `<span style="display:block;padding:12px 10px;border:1px solid #cbd6c8;border-radius:9px;background:#ffffff;color:#748077;text-align:center;font-size:14px;font-weight:800;">Call guest</span>`}</td>
            </tr></table>
          </td></tr>
          <tr><td style="padding:16px 24px;background:#f7f8f5;border-top:1px solid #e6ebe3;color:#748077;font-size:12px;">Organic Soil Wholesale · Phoenix, Arizona · (623) 263-3386</td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`,
  };
}

export async function sendEventStaffNotifications({
  resend,
  registration,
  selectedEvents = [],
  recipients = getEventStaffRecipients(),
}) {
  if (!resend || !recipients.length) {
    throw new Error('Event staff alert was not sent because email delivery was unavailable.');
  }
  const message = buildEventStaffNotification({ registration, selectedEvents });
  const results = await Promise.allSettled(recipients.map(async (recipient) => {
    const result = await resend.emails.send({
      from: sswFrom('Soil Seed & Water'),
      replyTo: SSW_EMAIL_REPLY_TO,
      to: recipient.email,
      subject: message.subject,
      html: message.html,
      headers: message.headers,
    });
    if (result?.error) throw new Error(result.error.message || JSON.stringify(result.error));
    return { recipient, id: result?.data?.id || result?.id || null, subject: message.subject };
  }));
  return results;
}
