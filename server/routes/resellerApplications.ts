import { Router } from "express";
import rateLimit from "express-rate-limit";
import { Resend } from "resend";
import { supabase } from "../supabaseClient.js";
import {
  ResellerApplicationError,
  getResellerProductCatalog,
  processResellerApplication,
} from "../../shared/resellerApplications.js";

const router = Router();
const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

const submitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many applications from this network. Please wait a few minutes and try again." },
});

function clientIp(req: { ip?: string; headers: { [key: string]: unknown } }) {
  const forwarded = req.headers["x-forwarded-for"];
  const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  return String(raw || req.ip || "");
}

router.get("/products", async (_req, res) => {
  try {
    const catalog = await getResellerProductCatalog(supabase);
    res.setHeader("Cache-Control", "public, max-age=60");
    return res.json(catalog);
  } catch (error) {
    const known = error instanceof ResellerApplicationError;
    console.error("[Reseller] Product list error:", known ? error.message : error);
    return res.status(known ? error.status : 500).json({
      error: known ? error.message : "The product list is unavailable. Please try again.",
    });
  }
});

router.post("/", submitLimiter, async (req, res) => {
  try {
    const result = await processResellerApplication({
      db: supabase,
      resend,
      body: req.body,
      ipAddress: clientIp(req),
      userAgent: req.headers["user-agent"],
    });
    return res.status(result.status).json(result.body);
  } catch (error: any) {
    const known = error instanceof ResellerApplicationError;
    console.error("[Reseller] Submission error:", error?.message || error);
    return res.status(known ? error.status : 500).json({
      error: known ? error.message : "We could not submit your application. Please try again.",
    });
  }
});

export default router;
