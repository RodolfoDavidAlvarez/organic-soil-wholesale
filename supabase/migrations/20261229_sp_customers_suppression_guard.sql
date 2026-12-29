-- Anti-resubscribe guard: suppressed emails can never be flipped back to subscribed,
-- including direct DB imports and cross-bot syncs. Idempotent and safe to re-run.
-- Do not apply from this PR automatically; production apply is a separate step.

BEGIN;

CREATE OR REPLACE FUNCTION public.enforce_sp_customers_email_suppression()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  address text;
BEGIN
  address := lower(btrim(NEW.email));
  IF address IS NULL OR address = '' THEN
    RETURN NEW;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.message_suppressions
    WHERE channel = 'email'
      AND lower(btrim(destination)) = address
  ) THEN
    NEW.newsletter_subscribed := false;
    IF TG_OP = 'UPDATE' THEN
      NEW.newsletter_unsubscribed_at := COALESCE(
        OLD.newsletter_unsubscribed_at,
        NEW.newsletter_unsubscribed_at,
        now()
      );
    ELSE
      NEW.newsletter_unsubscribed_at := COALESCE(NEW.newsletter_unsubscribed_at, now());
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_sp_customers_email_suppression() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.enforce_sp_customers_email_suppression() TO service_role;

DROP TRIGGER IF EXISTS sp_customers_email_suppression_guard ON public.sp_customers;
CREATE TRIGGER sp_customers_email_suppression_guard
  BEFORE INSERT OR UPDATE ON public.sp_customers
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_sp_customers_email_suppression();

COMMIT;
