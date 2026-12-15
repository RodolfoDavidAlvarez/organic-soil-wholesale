import { Router } from 'express';
import { supabase } from '../db/supabase.js';
import { handleGiftCardHttp } from '../../shared/giftCardHttp.js';

const router = Router();

router.use(async (req, res, next) => {
  try {
    const url = new URL(req.originalUrl, 'http://localhost');
    const handled = await handleGiftCardHttp({
      req,
      res,
      path: url.pathname,
      url,
      db: supabase,
    });
    if (!handled) next();
  } catch (error) {
    next(error);
  }
});

export default router;
