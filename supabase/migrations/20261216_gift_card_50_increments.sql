-- Gift card face values: multiples of $50, from $50 to $2,500.
-- Apply to Supabase project govktyrtmwzbzqkmzmrf only. Do not apply this file
-- from the app, and do not run it against any other project.
--
-- NOT APPLIED. Checked on 2026-12-16: gift_card_purchases and gift_cards were
-- both empty. Apply only after the server that rejects other amounts is live.
-- If a card outside this rule already exists, this migration stops and changes
-- nothing. Leave that card in place so lookup and redeem keep working.
-- The $2,500 per-customer cap inside gift_card_commit_purchase is unchanged.
-- Balance is not constrained, so a redemption can still leave any remaining cents.

do $$
begin
  if exists (
    select 1
    from public.gift_card_purchases
    where face_value_cents < 5000
      or face_value_cents > 250000
      or face_value_cents % 5000 <> 0
  ) or exists (
    select 1
    from public.gift_cards
    where initial_value_cents < 5000
      or initial_value_cents > 250000
      or initial_value_cents % 5000 <> 0
  ) then
    raise exception
      'Refusing to tighten gift card amounts: a stored card is not a multiple of $50 from $50 to $2,500. Leave those rows. New sales are rejected in shared/giftCardProgram.js.';
  end if;
end $$;

alter table public.gift_card_purchases
  drop constraint gift_card_purchases_face_value_cents_check;

alter table public.gift_card_purchases
  add constraint gift_card_purchases_face_value_cents_check
  check (
    face_value_cents between 5000 and 250000
    and face_value_cents % 5000 = 0
  );

alter table public.gift_cards
  drop constraint gift_cards_initial_value_cents_check;

alter table public.gift_cards
  add constraint gift_cards_initial_value_cents_check
  check (
    initial_value_cents between 5000 and 250000
    and initial_value_cents % 5000 = 0
  );
