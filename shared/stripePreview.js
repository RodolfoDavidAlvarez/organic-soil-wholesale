/** Preview deployments may charge only with a Stripe test key. A live key disables checkout. */

export const PREVIEW_CHECKOUT_DISABLED =
  'Preview checkout is off. This preview is not using a Stripe test key, so card payment stays disabled.';

export const PREVIEW_CHECKOUT_TEST =
  'Preview · Stripe test mode. No live charge.';

export function isPreviewDeployment(env = process.env) {
  const vercel = String(env?.VERCEL_ENV || '').trim().toLowerCase();
  return vercel === 'preview' || vercel === 'development';
}

export function isStripeTestSecret(key) {
  const value = String(key || '');
  return value.startsWith('sk_test_') || value.startsWith('rk_test_');
}

export function previewStripeDecision(env = process.env) {
  if (!isPreviewDeployment(env)) {
    return { ok: true, mode: 'production', notice: null, error: null };
  }
  if (isStripeTestSecret(env?.STRIPE_SECRET_KEY)) {
    return { ok: true, mode: 'test', notice: PREVIEW_CHECKOUT_TEST, error: null };
  }
  return {
    ok: false,
    mode: 'preview_disabled',
    notice: PREVIEW_CHECKOUT_DISABLED,
    error: PREVIEW_CHECKOUT_DISABLED,
  };
}
