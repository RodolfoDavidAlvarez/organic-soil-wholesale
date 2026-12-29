/**
 * Shopify customers/update webhook — HMAC verified, then two-way unsubscribe sync.
 * Production URL: https://www.organicsoilwholesale.com/api/shopify/unsubscribe-webhook
 */

import { createClient } from '@supabase/supabase-js'
import { handleShopifyUnsubscribeHttp } from '../../shared/shopifyUnsubscribeWebhook.js'

export const config = {
  api: {
    bodyParser: false,
  },
}

export default async function handler(req, res) {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  const db = url && key ? createClient(url, key) : null
  return handleShopifyUnsubscribeHttp(req, res, { env: process.env, supabase: db })
}
