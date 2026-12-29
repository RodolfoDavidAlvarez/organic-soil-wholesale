/** Shopify HTTPS webhook HMAC verification (X-Shopify-Hmac-Sha256). */

import crypto from 'node:crypto'

function header(headers, name) {
  const lower = name.toLowerCase()
  for (const [key, value] of Object.entries(headers || {})) {
    if (String(key).toLowerCase() === lower) {
      return Array.isArray(value) ? value[0] : value
    }
  }
  return undefined
}

/**
 * @param {string | Buffer} rawBody
 * @param {Record<string, string | string[] | undefined>} headers
 * @param {string | undefined} secret
 * @returns {{ ok: true } | { ok: false, reason: string, status: number }}
 */
export function verifyShopifyWebhookSignature(rawBody, headers, secret) {
  const webhookSecret = String(secret || '').trim()
  if (!webhookSecret) return { ok: false, reason: 'missing_secret', status: 500 }

  const hmacHeader = header(headers, 'x-shopify-hmac-sha256')
  if (!hmacHeader) return { ok: false, reason: 'missing_headers', status: 401 }

  const body = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody || ''), 'utf8')
  const digest = crypto.createHmac('sha256', webhookSecret).update(body).digest('base64')
  const expected = Buffer.from(digest, 'utf8')
  const actual = Buffer.from(String(hmacHeader), 'utf8')
  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) {
    return { ok: false, reason: 'bad_signature', status: 401 }
  }
  return { ok: true }
}

export function shopifyCustomerOptedOut(payload) {
  if (!payload || typeof payload !== 'object') return false
  const consentState = String(payload.email_marketing_consent?.state || '').toLowerCase()
  if (consentState === 'unsubscribed') return true
  if (payload.accepts_marketing === false) return true
  return false
}
