import { Router } from "express";
import { Resend } from "resend";
import { supabase } from "../supabaseClient";
import { captureGuideLead } from "../../shared/guideLeadCapture.js";
import { guardResend } from "../../shared/sswEmailFrom.js";

const router = Router();

router.post("/subscribe", async (req, res) => {
  try {
    const result = await captureGuideLead({
      db: supabase,
      resend: process.env.RESEND_API_KEY ? guardResend(new Resend(process.env.RESEND_API_KEY)) : null,
      email: req.body?.email,
      name: req.body?.name,
      consent: Boolean(req.body?.consent),
      website: req.body?.website,
      guideKey: req.body?.guideKey,
      clientUrl: process.env.CLIENT_URL || "https://organicsoilwholesale.com",
    });
    if (!result.ok) return res.status(result.status || 400).json({ error: result.error });
    return res.json({
      success: true,
      message: result.message,
      guidePath: result.guidePath,
      emailSent: result.emailSent,
    });
  } catch (error: any) {
    console.error("[guides] subscribe failed:", error?.message || error);
    return res.status(500).json({ error: "We could not save your request. Please try again." });
  }
});

export default router;
