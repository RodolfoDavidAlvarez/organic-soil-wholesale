import { Router } from "express";
import { Resend } from "resend";
import { supabase } from "../supabaseClient";
import { subscribeNewsletterContact } from "../../shared/newsletterEngagement.js";
import {
  getPlantBingoStatus,
  submitPlantBingoRegistration,
} from "../../shared/plantBingoEvent.js";
import { guardResend } from "../../shared/sswEmailFrom.js";

const router = Router();

router.get("/", async (_req, res) => {
  try {
    const status = await getPlantBingoStatus(supabase);
    res.set("Cache-Control", "no-store");
    return res.json(status);
  } catch (error: any) {
    console.error("[Plant Bingo RSVP] Status error:", error?.message || error);
    return res.status(500).json({ error: "We could not load RSVP status. Please try again." });
  }
});

router.post("/", async (req, res) => {
  try {
    const result = await submitPlantBingoRegistration({
      db: supabase,
      input: req.body || {},
      subscribeNewsletterContact,
      resend: process.env.RESEND_API_KEY ? guardResend(new Resend(process.env.RESEND_API_KEY)) : null,
    });
    if (!result.ok) return res.status(result.status || 400).json({ error: result.error });
    if (result.bot) return res.json({ success: true });
    return res.status(result.created ? 201 : 200).json({
      success: true,
      alreadyRegistered: result.alreadyRegistered,
      registrationId: result.registration.id,
      status: result.registration.status,
      gardenClassInterest: (result.selectedEvents || []).some((event) => event.key === "spring-soil-garden-class-2027-02-06"),
      selectedEvents: result.selectedEvents || [],
      sessionKey: result.sessionKey || null,
      message: result.message,
    });
  } catch (error: any) {
    console.error("[Plant Bingo RSVP] Error:", error?.message || error);
    return res.status(500).json({ error: "We could not save your RSVP. Please try again." });
  }
});

export default router;
