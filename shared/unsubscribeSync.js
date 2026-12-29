/** Idempotent unsubscribe fan-out: Supabase + Resend Contacts + Shopify (when configured). */

import { isEmailMarketingSuppressed, normalizeMarketingEmail } from './emailSuppression.js'

/** DB-only unsubscribe. Airtable sync removed permanently. */
export async function unsubscribeNewsletterContact(supabase, normalizedEmail, reason) {
  const { data, error } = await supabase.rpc('unsubscribe_email_address', {
    p_email: String(normalizedEmail || '').trim().toLowerCase(),
    p_reason: typeof reason === 'string' ? reason.slice(0, 1000) : null,
  })
  if (error) throw error
  if (!data?.updated) throw new Error('Unsubscribe was not persisted')
  return data
}

const RESEND_API = 'https://api.resend.com'
const DEFAULT_SHOPIFY_API_VERSION = '2025-10'

function envValue(env, key) {
  return String(env?.[key] || '').trim()
}

function shopifyConfigured(env) {
  return Boolean(envValue(env, 'SHOPIFY_STORE_DOMAIN') && envValue(env, 'SHOPIFY_ADMIN_ACCESS_TOKEN'))
}

function shopifyHost(domain) {
  return String(domain || '')
    .replace(/^https?:\/\//, '')
    .replace(/\/$/, '')
}

async function resendRequest(fetchImpl, apiKey, method, path, body) {
  const response = await fetchImpl(`${RESEND_API}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  let json = null
  try {
    json = await response.json()
  } catch {
    json = null
  }
  return { ok: response.ok, status: response.status, json }
}

/**
 * Mark a Resend contact unsubscribed. Tries global contacts first, then audiences.
 * 404 / not-found is treated as success so a missing contact never fails opt-out.
 */
export async function markResendContactUnsubscribed(email, { env = process.env, fetchImpl = globalThis.fetch } = {}) {
  const apiKey = envValue(env, 'RESEND_API_KEY')
  const address = normalizeMarketingEmail(email)
  if (!apiKey || !address) return { skipped: true, reason: !apiKey ? 'missing_resend_key' : 'invalid_email' }

  const encoded = encodeURIComponent(address)
  const globalUpdate = await resendRequest(fetchImpl, apiKey, 'PATCH', `/contacts/${encoded}`, { unsubscribed: true })
  if (globalUpdate.ok) return { ok: true, scope: 'global' }
  if (globalUpdate.status !== 404 && globalUpdate.status !== 405 && globalUpdate.status !== 422) {
    console.error('[Unsubscribe Sync] Resend global contact update failed:', globalUpdate.status, globalUpdate.json?.message || '')
  }

  try {
    const audiences = await resendRequest(fetchImpl, apiKey, 'GET', '/audiences')
    const list = Array.isArray(audiences.json?.data) ? audiences.json.data : []
    let updated = 0
    for (const audience of list) {
      if (!audience?.id) continue
      const result = await resendRequest(
        fetchImpl,
        apiKey,
        'PATCH',
        `/audiences/${encodeURIComponent(audience.id)}/contacts/${encoded}`,
        { unsubscribed: true },
      )
      if (result.ok) updated += 1
      else if (result.status !== 404) {
        console.error('[Unsubscribe Sync] Resend audience contact update failed:', audience.id, result.status)
      }
    }
    return { ok: true, scope: 'audiences', updated, missing: updated === 0 }
  } catch (error) {
    console.error('[Unsubscribe Sync] Resend contact sync error:', error?.message || error)
    return { ok: false, error: 'resend_sync_failed' }
  }
}

/**
 * Guard Resend contact writes. Suppressed addresses can only be written as unsubscribed: true.
 * Never creates or flips a suppressed address back to subscribed.
 */
export async function syncResendMarketingContact({
  supabase,
  email,
  unsubscribed,
  env = process.env,
  fetchImpl = globalThis.fetch,
} = {}) {
  const address = normalizeMarketingEmail(email)
  if (!address) return { skipped: true, reason: 'invalid_email' }

  const suppressed = supabase ? await isEmailMarketingSuppressed(supabase, address) : false
  if (suppressed || unsubscribed === true) {
    return markResendContactUnsubscribed(address, { env, fetchImpl })
  }

  const apiKey = envValue(env, 'RESEND_API_KEY')
  if (!apiKey) return { skipped: true, reason: 'missing_resend_key' }

  const encoded = encodeURIComponent(address)
  const globalUpdate = await resendRequest(fetchImpl, apiKey, 'PATCH', `/contacts/${encoded}`, { unsubscribed: false })
  if (globalUpdate.ok) return { ok: true, scope: 'global', unsubscribed: false }
  if (globalUpdate.status === 404) return { ok: true, missing: true }
  console.error('[Unsubscribe Sync] Resend subscribe write failed:', globalUpdate.status)
  return { ok: false, status: globalUpdate.status }
}

async function shopifyGraphql(fetchImpl, env, query, variables) {
  const domain = shopifyHost(envValue(env, 'SHOPIFY_STORE_DOMAIN'))
  const token = envValue(env, 'SHOPIFY_ADMIN_ACCESS_TOKEN')
  const version = envValue(env, 'SHOPIFY_ADMIN_API_VERSION') || DEFAULT_SHOPIFY_API_VERSION
  const response = await fetchImpl(`https://${domain}/admin/api/${version}/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': token,
    },
    body: JSON.stringify({ query, variables }),
  })
  const json = await response.json().catch(() => null)
  return { ok: response.ok, status: response.status, json }
}

export async function unsubscribeShopifyCustomer(email, { env = process.env, fetchImpl = globalThis.fetch } = {}) {
  const address = normalizeMarketingEmail(email)
  if (!shopifyConfigured(env)) {
    console.info('[Unsubscribe Sync] Shopify env unset — skipping Shopify opt-out')
    return { skipped: true, reason: 'shopify_unconfigured' }
  }
  if (!address) return { skipped: true, reason: 'invalid_email' }

  const safeQuery = `email:${address.replace(/["\\]/g, '')}`
  try {
    const lookup = await shopifyGraphql(
      fetchImpl,
      env,
      `query CustomerByEmail($query: String!) {
        customers(first: 5, query: $query) {
          edges { node { id email } }
        }
      }`,
      { query: safeQuery },
    )
    if (!lookup.ok) {
      console.error('[Unsubscribe Sync] Shopify customer lookup failed:', lookup.status)
      return { ok: false, error: 'shopify_lookup_failed' }
    }
    const edges = lookup.json?.data?.customers?.edges || []
    const match = edges.find((edge) => String(edge?.node?.email || '').trim().toLowerCase() === address)
    const customerId = match?.node?.id
    if (!customerId) return { ok: true, missing: true }

    const mutation = await shopifyGraphql(
      fetchImpl,
      env,
      `mutation customerEmailMarketingConsentUpdate($input: CustomerEmailMarketingConsentUpdateInput!) {
        customerEmailMarketingConsentUpdate(input: $input) {
          userErrors { field message }
          customer { id }
        }
      }`,
      {
        input: {
          customerId,
          emailMarketingConsent: {
            marketingState: 'UNSUBSCRIBED',
            marketingOptInLevel: 'SINGLE_OPT_IN',
          },
        },
      },
    )
    const userErrors = mutation.json?.data?.customerEmailMarketingConsentUpdate?.userErrors || []
    if (!mutation.ok || userErrors.length) {
      console.error('[Unsubscribe Sync] Shopify consent update failed:', mutation.status, userErrors)
      return { ok: false, error: 'shopify_consent_failed' }
    }
    return { ok: true, customerId }
  } catch (error) {
    console.error('[Unsubscribe Sync] Shopify sync error:', error?.message || error)
    return { ok: false, error: 'shopify_sync_failed' }
  }
}

/**
 * Persist opt-out in Supabase, then fan out to Resend and Shopify.
 * Downstream provider failures never undo the durable Supabase suppression.
 *
 * @param {object} args
 * @param {object} args.supabase
 * @param {string} args.email
 * @param {string} [args.reason]
 * @param {'website'|'resend'|'shopify'|string} [args.source]
 * @param {boolean} [args.skipResend] skip Resend when the inbound event already unsubscribed the contact
 * @param {object} [args.env]
 * @param {Function} [args.fetchImpl]
 */
export async function syncUnsubscribe({
  supabase,
  email,
  reason,
  source = 'website',
  skipResend = false,
  env = process.env,
  fetchImpl = globalThis.fetch,
} = {}) {
  const address = normalizeMarketingEmail(email)
  if (!address) throw new Error('A valid email is required')

  const supabaseResult = await unsubscribeNewsletterContact(supabase, address, reason)

  const downstream = { resend: { skipped: true }, shopify: { skipped: true } }

  if (!skipResend) {
    try {
      downstream.resend = await markResendContactUnsubscribed(address, { env, fetchImpl })
    } catch (error) {
      console.error('[Unsubscribe Sync] Resend fan-out error:', error?.message || error)
      downstream.resend = { ok: false }
    }
  }

  if (source !== 'shopify') {
    try {
      downstream.shopify = await unsubscribeShopifyCustomer(address, { env, fetchImpl })
    } catch (error) {
      console.error('[Unsubscribe Sync] Shopify fan-out error:', error?.message || error)
      downstream.shopify = { ok: false }
    }
  }

  return { updated: true, email: address, source, supabase: supabaseResult, ...downstream }
}
