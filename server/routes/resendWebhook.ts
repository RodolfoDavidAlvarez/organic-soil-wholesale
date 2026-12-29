/**
 * Local Express Resend webhook — same pipeline as production Vercel handler.
 * Production: api/resend/webhook.js → shared/resendWebhookHttp.js
 */

import { Router } from "express";
import { supabase } from "../supabaseClient";
import { processResendWebhookRequest } from "../../shared/resendWebhookHttp.js";
import { readRawBody } from "../../shared/resendWebhookVerify.js";

const router = Router();

/** Legacy cold-outreach table — keep updating if row exists */
async function updateRepresentativeContact(email: string, status: string) {
  await supabase
    .from("representative_contacts")
    .update({
      email_status: status,
      email_status_updated_at: new Date().toISOString(),
    })
    .eq("email", email);
}

function normalizeEmail(to: string | string[] | undefined): string | null {
  if (!to) return null;
  const raw = Array.isArray(to) ? to[0] : to;
  return raw?.toLowerCase().trim() || null;
}

router.post("/webhook", async (req, res) => {
  try {
    const rawBody =
      (typeof (req as any).rawBody === "string" && (req as any).rawBody) ||
      (await readRawBody(req));

    const result = await processResendWebhookRequest({
      rawBody,
      headers: req.headers as Record<string, string>,
      env: process.env,
      supabase,
    });

    if (result.status === 200) {
      const event = typeof req.body === "object" && req.body && !Buffer.isBuffer(req.body)
        ? req.body
        : JSON.parse(rawBody || "{}");
      const email = normalizeEmail(event.data?.to);
      if (email) {
        const kind = String(event.type || "").replace(/^email\./, "");
        if (["delivered", "opened", "clicked", "bounced"].includes(kind)) {
          await updateRepresentativeContact(email, kind);
        }
      }
      if (event.type === "email.received" && event.data?.from) {
        await updateRepresentativeContact(String(event.data.from).toLowerCase(), "replied");
      }
    }

    return res.status(result.status).json(result.body);
  } catch (error) {
    console.error("[Resend Webhook] Error:", error);
    return res.status(500).json({ received: false, error: "Processing error" });
  }
});

export default router;
