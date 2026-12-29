import test from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import fs from 'node:fs'
import { processResendWebhookRequest } from '../shared/resendWebhookHttp.js'
import { handleResendNewsletterWebhook, subscribeNewsletterContact } from '../shared/newsletterEngagement.js'
import { syncUnsubscribe, syncResendMarketingContact } from '../shared/unsubscribeSync.js'
import { processShopifyUnsubscribeWebhook } from '../shared/shopifyUnsubscribeWebhook.js'
import { verifyShopifyWebhookSignature } from '../shared/shopifyWebhookVerify.js'

const WEBHOOK_SECRET = `whsec_${Buffer.from('osw-resend-webhook-test-secret').toString('base64')}`
const SHOPIFY_SECRET = 'shopify-webhook-test-secret'

function signResend(rawBody, { id = 'msg_test', timestamp = Math.floor(Date.now() / 1000), secret = WEBHOOK_SECRET } = {}) {
  const key = Buffer.from(secret.replace(/^whsec_/, ''), 'base64')
  const signature = crypto.createHmac('sha256', key).update(`${id}.${timestamp}.${rawBody}`).digest('base64')
  return {
    'svix-id': id,
    'svix-timestamp': String(timestamp),
    'svix-signature': `v1,${signature}`,
  }
}

function signShopify(rawBody, secret = SHOPIFY_SECRET) {
  return crypto.createHmac('sha256', secret).update(rawBody).digest('base64')
}

function createSupabaseMock({
  sendsByResendId = {},
  sendsByEmail = {},
  suppressions = new Set(),
  customers = {},
} = {}) {
  const rpcCalls = []
  const inserts = []
  const updates = []

  function chain(table) {
    const state = { table, filters: {}, action: 'select', payload: null }
    const api = {
      select() { return api },
      insert(payload) {
        state.action = 'insert'
        state.payload = payload
        inserts.push({ table, payload })
        return Promise.resolve({ data: payload, error: null })
      },
      update(payload) {
        state.action = 'update'
        state.payload = payload
        updates.push({ table, payload })
        return api
      },
      eq(column, value) {
        state.filters[column] = value
        return api
      },
      ilike(column, value) {
        state.filters[column] = String(value || '').toLowerCase()
        return api
      },
      in() { return api },
      order() { return api },
      limit() { return api },
      async maybeSingle() {
        if (table === 'message_suppressions') {
          const destination = state.filters.destination
          return {
            data: suppressions.has(destination) ? { destination } : null,
            error: null,
          }
        }
        if (table === 'newsletter_email_sends') {
          if (state.filters.resend_email_id) {
            return { data: sendsByResendId[state.filters.resend_email_id] || null, error: null }
          }
          if (state.filters.email) {
            return { data: sendsByEmail[state.filters.email] || null, error: null }
          }
        }
        if (table === 'sp_customers') {
          const email = state.filters.email
          return { data: customers[email] || null, error: null }
        }
        if (table === 'newsletter_campaigns') {
          return { data: null, error: null }
        }
        return { data: null, error: null }
      },
      then(resolve, reject) {
        return Promise.resolve({ data: [], error: null }).then(resolve, reject)
      },
    }
    return api
  }

  return {
    rpcCalls,
    inserts,
    updates,
    from: chain,
    async rpc(name, args) {
      rpcCalls.push({ name, args })
      if (name === 'unsubscribe_email_address') {
        const email = String(args.p_email || '').toLowerCase()
        suppressions.add(email)
        customers[email] = {
          ...(customers[email] || { id: 1, email }),
          newsletter_subscribed: false,
          newsletter_unsubscribed_at: customers[email]?.newsletter_unsubscribed_at || new Date().toISOString(),
        }
        return { data: { updated: true }, error: null }
      }
      return { data: null, error: null }
    },
  }
}

function jsonResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  }
}

test('rejects unsigned, invalid, and missing-secret Resend webhook requests', async () => {
  const rawBody = JSON.stringify({ type: 'email.delivered', data: { to: 'a@example.com' } })
  const db = createSupabaseMock()

  const missingSecret = await processResendWebhookRequest({
    rawBody,
    headers: signResend(rawBody),
    env: {},
    supabase: db,
  })
  assert.equal(missingSecret.status, 500)

  const unsigned = await processResendWebhookRequest({
    rawBody,
    headers: {},
    env: { RESEND_WEBHOOK_SECRET: WEBHOOK_SECRET },
    supabase: db,
  })
  assert.equal(unsigned.status, 401)

  const invalid = await processResendWebhookRequest({
    rawBody,
    headers: {
      'svix-id': 'msg_test',
      'svix-timestamp': String(Math.floor(Date.now() / 1000)),
      'svix-signature': 'v1,not-a-valid-signature',
    },
    env: { RESEND_WEBHOOK_SECRET: WEBHOOK_SECRET },
    supabase: db,
  })
  assert.equal(invalid.status, 401)
  assert.equal(db.rpcCalls.length, 0)
})

test('accepts valid Svix-signed contact and bounce events and syncs unsubscribe', async () => {
  const db = createSupabaseMock()
  const fetchCalls = []
  const fetchImpl = async (url, opts = {}) => {
    fetchCalls.push({ url: String(url), method: opts.method || 'GET', body: opts.body || null })
    if (String(url).includes('/audiences') && (!opts.method || opts.method === 'GET')) {
      return jsonResponse(200, { data: [] })
    }
    return jsonResponse(200, { object: 'contact', id: 'c1' })
  }
  const env = {
    RESEND_WEBHOOK_SECRET: WEBHOOK_SECRET,
    RESEND_API_KEY: 're_test',
  }

  const events = [
    { type: 'contact.updated', data: { email: 'Pat@Example.com', unsubscribed: true } },
    { type: 'contact.deleted', data: { email: 'gone@example.com' } },
    { type: 'email.bounced', data: { to: 'bounce@example.com', bounce: { type: 'permanent' }, email_id: 'em_bounce' } },
    { type: 'email.complained', data: { to: 'spam@example.com', email_id: 'em_spam' } },
  ]

  for (const event of events) {
    const rawBody = JSON.stringify(event)
    const result = await processResendWebhookRequest({
      rawBody,
      headers: signResend(rawBody),
      env,
      supabase: db,
      fetchImpl,
    })
    assert.equal(result.status, 200, event.type)
    assert.equal(result.body.received, true)
  }

  const emails = db.rpcCalls.map((call) => call.args.p_email)
  assert.deepEqual(emails, ['pat@example.com', 'gone@example.com', 'bounce@example.com', 'spam@example.com'])
  assert.equal(db.rpcCalls.every((call) => call.name === 'unsubscribe_email_address'), true)
  assert.equal(fetchCalls.some((call) => call.url.includes('/contacts/bounce%40example.com') && call.body?.includes('"unsubscribed":true')), true)
  assert.equal(fetchCalls.some((call) => call.url.includes('/contacts/spam%40example.com')), true)
  assert.equal(fetchCalls.some((call) => call.url.includes('/contacts/pat%40example.com')), false)
})

test('unmatched test or broadcast events are not attributed to NL-2026-09-GIVEAWAY', async () => {
  const db = createSupabaseMock({
    sendsByEmail: {
      'tester@example.com': { newsletter_id: 'NL-2026-09-GIVEAWAY' },
    },
  })

  const result = await handleResendNewsletterWebhook(db, {
    type: 'email.delivered',
    data: {
      to: 'tester@example.com',
      email_id: 'broadcast-test-unmatched',
      broadcast_id: 'broadcast_unmatched',
    },
  })

  assert.equal(result.ok, true)
  assert.equal(result.newsletterId, null)
  const eventInsert = db.inserts.find((row) => row.table === 'email_events')
  assert.equal(eventInsert.payload.newsletter_id, null)
  assert.notEqual(eventInsert.payload.newsletter_id, 'NL-2026-09-GIVEAWAY')
})

test('explicit Resend email id still matches the stored campaign', async () => {
  const db = createSupabaseMock({
    sendsByResendId: {
      em_known: { newsletter_id: 'NL-2026-08-GARDEN-RESET' },
    },
    sendsByEmail: {
      'known@example.com': { newsletter_id: 'NL-2026-09-GIVEAWAY' },
    },
  })

  const result = await handleResendNewsletterWebhook(db, {
    type: 'email.opened',
    data: { to: 'known@example.com', email_id: 'em_known' },
  })
  assert.equal(result.newsletterId, 'NL-2026-08-GARDEN-RESET')
})

test('website unsubscribe fans out to Supabase, Resend, and Shopify', async () => {
  const db = createSupabaseMock()
  const fetchCalls = []
  const fetchImpl = async (url, opts = {}) => {
    fetchCalls.push({ url: String(url), method: opts.method || 'GET', body: opts.body || null, headers: opts.headers || {} })
    if (String(url).includes('myshopify.com')) {
      const payload = JSON.parse(opts.body)
      if (payload.query.includes('customers(')) {
        return jsonResponse(200, {
          data: { customers: { edges: [{ node: { id: 'gid://shopify/Customer/9', email: 'web@example.com' } }] } },
        })
      }
      return jsonResponse(200, { data: { customerEmailMarketingConsentUpdate: { userErrors: [], customer: { id: 'gid://shopify/Customer/9' } } } })
    }
    return jsonResponse(200, { object: 'contact', id: 'c1' })
  }

  const result = await syncUnsubscribe({
    supabase: db,
    email: 'Web@Example.com',
    reason: 'Website unsubscribe',
    source: 'website',
    env: {
      RESEND_API_KEY: 're_test',
      SHOPIFY_STORE_DOMAIN: 'example.myshopify.com',
      SHOPIFY_ADMIN_ACCESS_TOKEN: 'shpat_test',
    },
    fetchImpl,
  })

  assert.equal(result.updated, true)
  assert.equal(db.rpcCalls[0].args.p_email, 'web@example.com')
  assert.equal(fetchCalls.some((call) => call.url.includes('api.resend.com/contacts/web%40example.com')), true)
  assert.equal(fetchCalls.some((call) => call.url.includes('example.myshopify.com/admin/api/')), true)
  const mutation = fetchCalls.find((call) => String(call.body || '').includes('customerEmailMarketingConsentUpdate'))
  assert.match(mutation.body, /UNSUBSCRIBED/)
  assert.match(mutation.body, /SINGLE_OPT_IN/)
})

test('website unsubscribe succeeds when Shopify env vars are unset', async () => {
  const db = createSupabaseMock()
  const fetchCalls = []
  const result = await syncUnsubscribe({
    supabase: db,
    email: 'noshop@example.com',
    reason: 'Website unsubscribe',
    source: 'website',
    env: { RESEND_API_KEY: 're_test' },
    fetchImpl: async (url, opts = {}) => {
      fetchCalls.push(String(url))
      return jsonResponse(200, { object: 'contact', id: 'c1' })
    },
  })
  assert.equal(result.updated, true)
  assert.equal(result.shopify.skipped, true)
  assert.equal(fetchCalls.some((url) => url.includes('myshopify.com')), false)
})

test('Shopify inbound webhook verifies HMAC and syncs opt-out to Supabase and Resend', async () => {
  const db = createSupabaseMock()
  const payload = JSON.stringify({
    email: 'shop@example.com',
    accepts_marketing: false,
    email_marketing_consent: { state: 'unsubscribed' },
  })
  const fetchCalls = []
  const fetchImpl = async (url) => {
    fetchCalls.push(String(url))
    return jsonResponse(200, { object: 'contact', id: 'c1' })
  }

  const missingSecret = await processShopifyUnsubscribeWebhook({
    rawBody: payload,
    headers: { 'x-shopify-hmac-sha256': signShopify(payload), 'x-shopify-topic': 'customers/update' },
    env: {},
    supabase: db,
    fetchImpl,
  })
  assert.equal(missingSecret.status, 500)

  const invalid = await processShopifyUnsubscribeWebhook({
    rawBody: payload,
    headers: { 'x-shopify-hmac-sha256': 'invalid', 'x-shopify-topic': 'customers/update' },
    env: { SHOPIFY_WEBHOOK_SECRET: SHOPIFY_SECRET, RESEND_API_KEY: 're_test' },
    supabase: db,
    fetchImpl,
  })
  assert.equal(invalid.status, 401)
  assert.equal(verifyShopifyWebhookSignature(payload, { 'x-shopify-hmac-sha256': 'invalid' }, SHOPIFY_SECRET).ok, false)

  const accepted = await processShopifyUnsubscribeWebhook({
    rawBody: payload,
    headers: {
      'x-shopify-hmac-sha256': signShopify(payload),
      'x-shopify-topic': 'customers/update',
    },
    env: { SHOPIFY_WEBHOOK_SECRET: SHOPIFY_SECRET, RESEND_API_KEY: 're_test' },
    supabase: db,
    fetchImpl,
  })
  assert.equal(accepted.status, 200)
  assert.equal(db.rpcCalls[0].args.p_email, 'shop@example.com')
  assert.equal(fetchCalls.some((url) => url.includes('/contacts/shop%40example.com')), true)
})

test('suppressed emails cannot be resubscribed or re-added to Resend as subscribed', async () => {
  const db = createSupabaseMock({
    suppressions: new Set(['blocked@example.com']),
    customers: {
      'blocked@example.com': {
        id: 44,
        email: 'blocked@example.com',
        newsletter_subscribed: false,
        newsletter_unsubscribed_at: '2026-09-01T00:00:00.000Z',
      },
    },
  })
  const fetchCalls = []
  const previousKey = process.env.RESEND_API_KEY
  const previousFetch = globalThis.fetch
  process.env.RESEND_API_KEY = 're_test'
  globalThis.fetch = async (url, opts = {}) => {
    fetchCalls.push({ url: String(url), body: opts.body || null })
    return jsonResponse(200, { object: 'contact', id: 'c1' })
  }

  try {
    const result = await subscribeNewsletterContact(db, {
      email: 'Blocked@Example.com',
      name: 'Blocked',
      source: 'website_newsletter_signup',
    })
    assert.equal(result.status, 'opted_out')
    assert.equal(db.updates.some((row) => row.payload?.newsletter_subscribed === true), false)

    const resubscribeAttempt = await syncResendMarketingContact({
      supabase: db,
      email: 'blocked@example.com',
      unsubscribed: false,
      env: { RESEND_API_KEY: 're_test' },
      fetchImpl: globalThis.fetch,
    })
    assert.equal(resubscribeAttempt.ok, true)
    assert.equal(fetchCalls.some((call) => String(call.body || '').includes('"unsubscribed":false')), false)
    assert.equal(fetchCalls.some((call) => String(call.body || '').includes('"unsubscribed":true')), true)
  } finally {
    globalThis.fetch = previousFetch
    if (previousKey === undefined) delete process.env.RESEND_API_KEY
    else process.env.RESEND_API_KEY = previousKey
  }
})

test('newsletter_unsubscribed_at blocks signup and Resend resubscribe without a suppression row', async () => {
  const db = createSupabaseMock({
    customers: {
      'optout@example.com': {
        id: 51,
        email: 'optout@example.com',
        newsletter_subscribed: false,
        newsletter_unsubscribed_at: '2026-10-01T00:00:00.000Z',
      },
    },
  })
  const fetchCalls = []
  const fetchImpl = async (url, opts = {}) => {
    fetchCalls.push({ url: String(url), body: opts.body || null })
    return jsonResponse(200, { object: 'contact', id: 'c1' })
  }
  const previousKey = process.env.RESEND_API_KEY
  const previousFetch = globalThis.fetch
  process.env.RESEND_API_KEY = 're_test'
  globalThis.fetch = fetchImpl

  try {
    const result = await subscribeNewsletterContact(db, {
      email: 'OptOut@Example.com',
      name: 'Opt Out',
      source: 'website_newsletter_signup',
    })
    assert.equal(result.status, 'opted_out')
    assert.equal(db.inserts.some((row) => row.table === 'sp_customers'), false)
    assert.equal(db.updates.some((row) => row.payload?.newsletter_subscribed === true), false)

    const resubscribeAttempt = await syncResendMarketingContact({
      supabase: db,
      email: 'optout@example.com',
      unsubscribed: false,
      env: { RESEND_API_KEY: 're_test' },
      fetchImpl,
    })
    assert.equal(resubscribeAttempt.ok, true)
    assert.equal(fetchCalls.some((call) => String(call.body || '').includes('"unsubscribed":false')), false)
    assert.equal(fetchCalls.some((call) => String(call.body || '').includes('"unsubscribed":true')), true)
  } finally {
    globalThis.fetch = previousFetch
    if (previousKey === undefined) delete process.env.RESEND_API_KEY
    else process.env.RESEND_API_KEY = previousKey
  }
})

test('message_suppressions blocks a new signup insert and keeps Resend unsubscribed', async () => {
  const db = createSupabaseMock({
    suppressions: new Set(['ghost@example.com']),
  })
  const fetchCalls = []
  const previousKey = process.env.RESEND_API_KEY
  const previousFetch = globalThis.fetch
  process.env.RESEND_API_KEY = 're_test'
  globalThis.fetch = async (url, opts = {}) => {
    fetchCalls.push({ url: String(url), body: opts.body || null })
    return jsonResponse(200, { object: 'contact', id: 'c1' })
  }

  try {
    const result = await subscribeNewsletterContact(db, {
      email: 'Ghost@Example.com',
      name: 'Ghost',
      source: 'website_newsletter_signup',
    })
    assert.equal(result.status, 'opted_out')
    assert.equal(db.inserts.some((row) => row.table === 'sp_customers' && row.payload?.newsletter_subscribed === true), false)
    assert.equal(fetchCalls.some((call) => String(call.body || '').includes('"unsubscribed":false')), false)
    assert.equal(fetchCalls.some((call) => String(call.body || '').includes('"unsubscribed":true')), true)
  } finally {
    globalThis.fetch = previousFetch
    if (previousKey === undefined) delete process.env.RESEND_API_KEY
    else process.env.RESEND_API_KEY = previousKey
  }
})

test('suppression trigger migration forces unsubscribed state for suppressed emails', () => {
  const sql = fs.readFileSync(new URL('../supabase/migrations/20261229_sp_customers_suppression_guard.sql', import.meta.url), 'utf8')
  assert.match(sql, /BEFORE INSERT OR UPDATE ON public\.sp_customers/)
  assert.match(sql, /message_suppressions/)
  assert.match(sql, /NEW\.newsletter_subscribed := false/)
  assert.match(sql, /COALESCE\(\s*OLD\.newsletter_unsubscribed_at,\s*NEW\.newsletter_unsubscribed_at,\s*now\(\)/)
  assert.match(sql, /lower\(btrim\(destination\)\)/)
})

test('unsubscribe API routes use the shared sync helper', () => {
  const api = fs.readFileSync(new URL('../api/index.js', import.meta.url), 'utf8')
  const expressRoute = fs.readFileSync(new URL('../server/routes/unsubscribe.ts', import.meta.url), 'utf8')
  assert.match(api, /syncUnsubscribe/)
  assert.match(expressRoute, /syncUnsubscribe/)
  assert.doesNotMatch(api, /accepting unsigned payload/)
})
