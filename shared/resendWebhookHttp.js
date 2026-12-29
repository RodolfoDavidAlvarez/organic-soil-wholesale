/** HTTP processing for Resend webhooks: strict Svix verification, then shared handler. */

import { handleResendNewsletterWebhook } from './newsletterEngagement.js'
import { verifyResendWebhookSignature } from './resendWebhookVerify.js'

export async function processResendWebhookRequest({
  rawBody,
  headers,
  env = process.env,
  supabase,
  fetchImpl = globalThis.fetch,
} = {}) {
  const secret = String(env.RESEND_WEBHOOK_SECRET || '').trim()
  if (!secret) {
    console.error('[Resend Webhook] RESEND_WEBHOOK_SECRET missing — rejecting request')
    return { status: 500, body: { error: 'Webhook is not configured' } }
  }

  const verified = verifyResendWebhookSignature(rawBody, headers, secret)
  if (!verified.ok) {
    console.error('[Resend Webhook] signature failed:', verified.reason)
    return { status: 401, body: { error: 'Invalid signature' } }
  }

  let event
  try {
    event = JSON.parse(rawBody || '{}')
  } catch {
    return { status: 400, body: { error: 'Invalid JSON' } }
  }

  if (!supabase) {
    return { status: 500, body: { error: 'Server misconfigured' } }
  }

  const result = await handleResendNewsletterWebhook(supabase, event, { env, fetchImpl })
  return { status: 200, body: { received: true, ...result } }
}
