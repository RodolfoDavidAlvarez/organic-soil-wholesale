import { Router } from 'express'
import { supabase } from '../supabaseClient'
import { handleShopifyUnsubscribeHttp } from '../../shared/shopifyUnsubscribeWebhook.js'

const router = Router()

router.post('/unsubscribe-webhook', async (req, res) => {
  return handleShopifyUnsubscribeHttp(req, res, { env: process.env, supabase })
})

router.post('/shopify-customers', async (req, res) => {
  return handleShopifyUnsubscribeHttp(req, res, { env: process.env, supabase })
})

export default router
