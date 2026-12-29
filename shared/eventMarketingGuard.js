/**
 * Event RSVP marketing guard. Event reminder consent is independent of
 * newsletter consent. A suppressed or unsubscribed address must never be
 * flipped back to subscribed by an event signup.
 *
 * This stays compatible with the later shared suppression helper: if that
 * helper is present, use it. Otherwise check message_suppressions and
 * sp_customers opt-out markers directly.
 */

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export async function isEventMarketingSuppressed(db, email) {
  const address = normalizeEmail(email);
  if (!address || !db) return false;

  try {
    const suppressionModule = await import('./emailSuppression.js').catch(() => null);
    if (typeof suppressionModule?.isEmailMarketingSuppressed === 'function') {
      return Boolean(await suppressionModule.isEmailMarketingSuppressed(db, address));
    }
  } catch {
    // Fall through to the local checks if the shared helper is unavailable.
  }

  try {
    const { data: suppression, error: suppressionError } = await db
      .from('message_suppressions')
      .select('destination')
      .eq('channel', 'email')
      .eq('destination', address)
      .maybeSingle();
    if (!suppressionError && suppression?.destination) return true;
  } catch {
    // Missing suppression table must not block the event RSVP itself.
  }

  try {
    const { data: customer, error: customerError } = await db
      .from('sp_customers')
      .select('newsletter_subscribed, newsletter_unsubscribed_at, newsletter_verification_status')
      .ilike('email', address)
      .maybeSingle();
    if (customerError || !customer) return false;
    if (customer.newsletter_unsubscribed_at) return true;
    if (customer.newsletter_subscribed === false) return true;
    if (['Bounced', 'Complained', 'Suppressed'].includes(customer.newsletter_verification_status)) return true;
  } catch {
    return false;
  }

  return false;
}

export async function subscribeEventMarketingContact(db, subscribeNewsletterContact, payload) {
  if (typeof subscribeNewsletterContact !== 'function') {
    return { status: 'not_requested' };
  }
  if (await isEventMarketingSuppressed(db, payload?.email)) {
    return { status: 'opted_out' };
  }
  return subscribeNewsletterContact(db, payload);
}
