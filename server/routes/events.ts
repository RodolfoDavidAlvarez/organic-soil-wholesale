import { Router } from "express";
import { Resend } from "resend";
import { supabase } from "../supabaseClient";
import { subscribeNewsletterContact } from "../../shared/newsletterEngagement.js";
import { eventsHubPayload, submitEventSignup } from "../../shared/sswEventRegistrations.js";
import { guardResend } from "../../shared/sswEmailFrom.js";

const router = Router();

router.get("/", async (_req, res) => {
  res.set("Cache-Control", "no-store");
  return res.json(eventsHubPayload());
});

router.post("/register", async (req, res) => {
  try {
    const result = await submitEventSignup({
      db: supabase,
      input: req.body || {},
      subscribeNewsletterContact,
      resend: process.env.RESEND_API_KEY ? guardResend(new Resend(process.env.RESEND_API_KEY)) : null,
    });
    if (!result.ok) {
      return res.status(result.status || 400).json({
        error: result.error,
        redirect: result.redirect || null,
      });
    }
    if (result.bot) return res.json({ success: true });
    return res.status(result.created ? 201 : 200).json({
      success: true,
      alreadyRegistered: result.alreadyRegistered,
      registrationId: result.registration.id,
      event: result.event,
      message: result.message,
    });
  } catch (error: any) {
    console.error("[Event signup] Error:", error?.message || error);
    return res.status(500).json({ error: "We could not save your RSVP. Please try again." });
  }
});

export default router;
