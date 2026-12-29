/** Shared email suppression checks for signup, imports, and Resend contact writes. */

export function normalizeMarketingEmail(value) {
  if (!value) return null
  const raw = Array.isArray(value) ? value[0] : value
  const email = String(raw || '')
    .trim()
    .toLowerCase()
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null
  return email
}

/**
 * True when this address must never be subscribed or pushed to Resend as subscribed.
 * Checks message_suppressions plus sp_customers opt-out markers.
 */
export async function isEmailMarketingSuppressed(supabase, email) {
  const address = normalizeMarketingEmail(email)
  if (!address || !supabase) return false

  const { data: suppression, error: suppressionError } = await supabase
    .from('message_suppressions')
    .select('destination')
    .eq('channel', 'email')
    .eq('destination', address)
    .maybeSingle()
  if (suppressionError) throw suppressionError
  if (suppression?.destination) return true

  const { data: customer, error: customerError } = await supabase
    .from('sp_customers')
    .select('newsletter_subscribed, newsletter_unsubscribed_at, newsletter_verification_status')
    .ilike('email', address)
    .maybeSingle()
  if (customerError) throw customerError
  if (!customer) return false

  if (customer.newsletter_unsubscribed_at) return true
  if (customer.newsletter_subscribed === false) return true
  if (['Bounced', 'Complained', 'Suppressed'].includes(customer.newsletter_verification_status)) return true
  return false
}
