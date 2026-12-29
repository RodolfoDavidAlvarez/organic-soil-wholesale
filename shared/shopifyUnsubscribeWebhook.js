/** Inbound Shopify customer webhook: verify HMAC, then suppress opted-out emails. */

import { readRawBody } from './resendWebhookVerify.js'
import { verifyShopifyWebhookSignature, shopifyCustomerOptedOut } from './shopifyWebhookVerify.js'
import { syncUnsubscribe } from './unsubscribeSync.js'
import { normalizeMarketingEmail } from './emailSuppression.js'

function header(headers, name) {
  const lower = name.toLowerCase()
  for (const [key, value] of Object.entries(headers || {})) {
    if (String(key).toLowerCase() === lower) {
      return Array.isArray(value) ? value[0] : value
    }
  }
  return undefined
}

export async function processShopifyUnsubscribeWebhook({
  rawBody,
  headers,
  env = process.env,
  supabase,
  fetchImpl = globalThis.fetch,
} = {}) {
  const verified = verifyShopifyWebhookSignature(rawBody, headers, env.SHOPIFY_WEBHOOK_SECRET)
  if (!verified.ok) {
    console.error('[Shopify Webhook] signature failed:', verified.reason)
    return {
      status: verified.status || 401,
      body: { error: verified.reason === 'missing_secret' ? 'Webhook is not configured' : 'Invalid signature' },
    }
  }

  let payload
  try {
    payload = JSON.parse(typeof rawBody === 'string' ? rawBody || '{}' : Buffer.from(rawBody || '').toString('utf8'))
  } catch {
    return { status: 400, body: { error: 'Invalid JSON' } }
  }

  const topic = String(header(headers, 'x-shopify-topic') || '').toLowerCase()
  if (topic && topic !== 'customers/update' && topic !== 'customers/create') {
    return { status: 200, body: { received: true, skipped: true, topic } }
  }

  if (!shopifyCustomerOptedOut(payload)) {
    return { status: 200, body: { received: true, skipped: true, reason: 'not_unsubscribed' } }
  }

  const email = normalizeMarketingEmail(payload.email)
  if (!email) return { status: 200, body: { received: true, skipped: true, reason: 'missing_email' } }
  if (!supabase) return { status: 500, body: { error: 'Server misconfigured' } }

  await syncUnsubscribe({
    supabase,
    email,
    reason: 'Shopify customer unsubscribed',
    source: 'shopify',
    env,
    fetchImpl,
  })

  return { status: 200, body: { received: true, email } }
}

export async function handleShopifyUnsubscribeHttp(req, res, { env = process.env, supabase, fetchImpl = globalThis.fetch } = {}) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Shopify-Hmac-Sha256, X-Shopify-Topic')
    return res.status(200).end()
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  try {
    const rawBody = await readRawBody(req)
    const result = await processShopifyUnsubscribeWebhook({
      rawBody,
      headers: req.headers,
      env,
      supabase,
      fetchImpl,
    })
    return res.status(result.status).json(result.body)
  } catch (error) {
    console.error('[Shopify Webhook] processing error:', error?.message || error)
    return res.status(500).json({ received: false, error: 'Processing error' })
  }
}
