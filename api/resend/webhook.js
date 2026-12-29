/**
 * Dedicated Resend webhook — raw body + Svix signature verification.
 * Canonical production URL: https://www.organicsoilwholesale.com/api/resend/webhook
 */

import { createClient } from '@supabase/supabase-js'
import { processResendWebhookRequest } from '../../shared/resendWebhookHttp.js'
import { readRawBody } from '../../shared/resendWebhookVerify.js'

export const config = {
  api: {
    bodyParser: false,
  },
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Methods', 'POST,OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, svix-id, svix-timestamp, svix-signature')
    return res.status(200).end()
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  try {
    const rawBody = await readRawBody(req)
    const url = process.env.SUPABASE_URL
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    const db = url && key ? createClient(url, key) : null
    const result = await processResendWebhookRequest({
      rawBody,
      headers: req.headers,
      env: process.env,
      supabase: db,
    })
    return res.status(result.status).json(result.body)
  } catch (error) {
    console.error('[Resend Webhook] processing error:', error?.message || error)
    return res.status(500).json({ received: false, error: 'Processing error' })
  }
}
