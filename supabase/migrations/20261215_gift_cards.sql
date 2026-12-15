-- SSW Holiday Gift Card tables. Additive only. Do not edit existing tables.
-- Apply to Supabase project govktyrtmwzbzqkmzmrf only.
-- Service role writes. anon and authenticated have no access.
-- Issuance rules match commitGiftCardPurchase in shared/giftCardProgram.js.

create extension if not exists pgcrypto;

create table if not exists public.gift_card_purchases (
  id uuid primary key default gen_random_uuid(),
  buyer_name text not null,
  buyer_email text not null,
  buyer_last_name text,
  buyer_phone text,
  quantity integer not null check (quantity = 1),
  face_value_cents integer not null check (face_value_cents between 2500 and 250000 and face_value_cents % 100 = 0),
  unit_price_cents integer not null check (unit_price_cents > 0),
  total_paid_cents integer not null check (total_paid_cents > 0),
  phase text not null check (phase in ('christmas', 'new_year', 'show_extension', 'full_value')),
  recipient_type text not null check (recipient_type in ('self', 'friend')),
  recipient_name text,
  recipient_email text,
  sender_name text,
  message text,
  rep_slug text,
  staff_user_id text,
  staff_email text,
  stripe_customer_id text,
  stripe_checkout_session_id text unique,
  stripe_payment_intent_id text,
  idempotency_key text unique,
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'refunded')),
  review_flag text check (review_flag is null or review_flag = 'over_limit'),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index if not exists gift_card_purchases_buyer_paid_idx
  on public.gift_card_purchases (buyer_email, status);
create index if not exists gift_card_purchases_stripe_customer_idx
  on public.gift_card_purchases (stripe_customer_id);

create table if not exists public.gift_cards (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  purchase_id uuid references public.gift_card_purchases (id) on delete restrict,
  initial_value_cents integer not null check (initial_value_cents > 0),
  balance_cents integer not null check (balance_cents >= 0),
  status text not null default 'active' check (status in ('active', 'void')),
  format text not null default 'digital' check (format in ('digital', 'physical')),
  recipient_email text,
  created_at timestamptz not null default now(),
  constraint gift_cards_code_format check (code ~ '^[0-9]{9}$' and code <> '000000000' and code <> '000000123')
);

create table if not exists public.gift_card_ledger (
  id uuid primary key default gen_random_uuid(),
  gift_card_id uuid not null references public.gift_cards (id) on delete restrict,
  kind text not null check (kind in ('issue', 'hold', 'redeem', 'release', 'refund', 'adjust')),
  amount_cents integer not null check (amount_cents > 0),
  order_id integer references public.orders (id) on delete set null,
  stripe_checkout_session_id text,
  related_ledger_id uuid,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists gift_card_ledger_card_idx on public.gift_card_ledger (gift_card_id, kind);
create index if not exists gift_card_ledger_order_idx on public.gift_card_ledger (order_id);
create index if not exists gift_card_ledger_session_idx on public.gift_card_ledger (stripe_checkout_session_id);

create table if not exists public.gift_card_email_log (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid references public.gift_card_purchases (id) on delete cascade,
  gift_card_id uuid references public.gift_cards (id) on delete set null,
  to_email text not null,
  kind text not null check (kind in ('recipient', 'receipt', 'staff')),
  status text not null check (status in ('sending', 'sent', 'failed')),
  provider_id text,
  error text,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  unique (purchase_id, kind)
);

create table if not exists public.gift_card_lookup_attempts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  ip_hash text,
  code_hash text,
  success boolean not null default false
);

create index if not exists gift_card_lookup_attempts_code_idx
  on public.gift_card_lookup_attempts (code_hash, created_at);

create table if not exists public.gift_card_redeem_batches (
  idempotency_key text primary key,
  staff_user_id text not null,
  order_reference text,
  gift_card_code text,
  amount_cents integer,
  result jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.gift_card_purchases enable row level security;
alter table public.gift_cards enable row level security;
alter table public.gift_card_ledger enable row level security;
alter table public.gift_card_email_log enable row level security;
alter table public.gift_card_lookup_attempts enable row level security;
alter table public.gift_card_redeem_batches enable row level security;

revoke all on table public.gift_card_purchases from public, anon, authenticated;
revoke all on table public.gift_cards from public, anon, authenticated;
revoke all on table public.gift_card_ledger from public, anon, authenticated;
revoke all on table public.gift_card_email_log from public, anon, authenticated;
revoke all on table public.gift_card_lookup_attempts from public, anon, authenticated;
revoke all on table public.gift_card_redeem_batches from public, anon, authenticated;

grant select, insert, update, delete on table public.gift_card_purchases to service_role;
grant select, insert, update, delete on table public.gift_cards to service_role;
grant select, insert, update, delete on table public.gift_card_ledger to service_role;
grant select, insert, update, delete on table public.gift_card_email_log to service_role;
grant select, insert, update, delete on table public.gift_card_lookup_attempts to service_role;
grant select, insert, update, delete on table public.gift_card_redeem_batches to service_role;

create or replace function public.gift_card_normalize_code(p_code text)
returns text
language plpgsql
immutable
as $$
declare
  raw text;
  digits text;
  matched text[];
begin
  raw := coalesce(p_code, '');
  if raw ~* 'preview' then
    return null;
  end if;
  matched := regexp_match(raw, '/giftcard/c/([0-9]{9})');
  if matched is not null then
    digits := matched[1];
  else
    digits := regexp_replace(raw, '[^0-9]', '', 'g');
  end if;
  if digits ~ '^[0-9]{9}$' and digits <> '000000000' and digits <> '000000123' then
    return digits;
  end if;
  return null;
end;
$$;

create or replace function public.gift_card_open_holds(p_card_id uuid)
returns integer
language sql
stable
as $$
  select coalesce(sum(h.amount_cents), 0)::integer
  from public.gift_card_ledger h
  where h.gift_card_id = p_card_id
    and h.kind = 'hold'
    and not exists (
      select 1 from public.gift_card_ledger x
      where x.related_ledger_id = h.id
        and x.kind in ('redeem', 'release')
    );
$$;

create or replace function public.gift_card_balance(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_card public.gift_cards%rowtype;
  v_code text;
  v_held integer;
begin
  v_code := public.gift_card_normalize_code(p_code);
  if v_code is null then
    return jsonb_build_object('ok', false, 'found', false);
  end if;
  select * into v_card from public.gift_cards where code = v_code;
  if not found then
    return jsonb_build_object('ok', true, 'found', false);
  end if;
  v_held := public.gift_card_open_holds(v_card.id);
  return jsonb_build_object(
    'ok', true,
    'found', true,
    'status', v_card.status,
    'initial_value_cents', v_card.initial_value_cents,
    'balance_cents', v_card.balance_cents,
    'available_cents', greatest(v_card.balance_cents - v_held, 0)
  );
end;
$$;

create or replace function public.gift_card_hold(
  p_code text,
  p_amount_cents integer,
  p_order_id integer,
  p_session_id text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_card public.gift_cards%rowtype;
  v_code text;
  v_existing uuid;
  v_existing_amount integer;
  v_available integer;
  v_hold_id uuid;
begin
  if p_amount_cents is null or p_amount_cents <= 0 or p_order_id is null then
    return jsonb_build_object('ok', false, 'error', 'Gift card hold is not valid.');
  end if;
  v_code := public.gift_card_normalize_code(p_code);
  if v_code is null then
    return jsonb_build_object('ok', false, 'error', 'Check the gift card code and try again.');
  end if;
  select * into v_card from public.gift_cards where code = v_code for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Gift card not found.');
  end if;
  if v_card.status <> 'active' then
    return jsonb_build_object('ok', false, 'error', 'This gift card cannot be used.');
  end if;

  select h.id, h.amount_cents into v_existing, v_existing_amount
  from public.gift_card_ledger h
  where h.gift_card_id = v_card.id
    and h.kind = 'hold'
    and h.order_id = p_order_id
    and not exists (
      select 1 from public.gift_card_ledger x
      where x.related_ledger_id = h.id and x.kind in ('redeem', 'release')
    )
  limit 1;

  if v_existing is not null then
    if v_existing_amount = p_amount_cents then
      return jsonb_build_object('ok', true, 'already', true, 'hold_id', v_existing, 'amount_cents', p_amount_cents);
    end if;
    return jsonb_build_object('ok', false, 'error', 'This order already has a different gift card hold.');
  end if;

  v_available := v_card.balance_cents - public.gift_card_open_holds(v_card.id);
  if v_available < p_amount_cents then
    return jsonb_build_object('ok', false, 'error', 'Gift card balance changed. Please try again.', 'available_cents', greatest(v_available, 0));
  end if;

  insert into public.gift_card_ledger (gift_card_id, kind, amount_cents, order_id, stripe_checkout_session_id, note)
  values (v_card.id, 'hold', p_amount_cents, p_order_id, nullif(p_session_id, ''), 'Checkout hold')
  returning id into v_hold_id;

  return jsonb_build_object('ok', true, 'hold_id', v_hold_id, 'amount_cents', p_amount_cents);
end;
$$;

create or replace function public.gift_card_bind_session(p_order_id integer, p_session_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_order_id is null or coalesce(p_session_id, '') = '' then
    return jsonb_build_object('ok', false);
  end if;
  update public.gift_card_ledger
    set stripe_checkout_session_id = p_session_id
    where order_id = p_order_id
      and kind = 'hold'
      and stripe_checkout_session_id is null;
  return jsonb_build_object('ok', true);
end;
$$;

create or replace function public.gift_card_capture(p_session_id text, p_order_id integer)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hold record;
  v_captured integer := 0;
  v_already integer := 0;
begin
  if coalesce(p_session_id, '') = '' and p_order_id is null then
    return jsonb_build_object('ok', false, 'error', 'Nothing to capture.');
  end if;

  for v_hold in
    select h.*
    from public.gift_card_ledger h
    where h.kind = 'hold'
      and (
        (coalesce(p_session_id, '') <> '' and h.stripe_checkout_session_id = p_session_id)
        or (p_order_id is not null and h.order_id = p_order_id)
      )
    order by h.created_at
    for update
  loop
    if exists (
      select 1 from public.gift_card_ledger x
      where x.related_ledger_id = v_hold.id and x.kind in ('redeem', 'release')
    ) then
      v_already := v_already + 1;
      continue;
    end if;

    update public.gift_cards
      set balance_cents = balance_cents - v_hold.amount_cents
      where id = v_hold.gift_card_id
        and status = 'active'
        and balance_cents >= v_hold.amount_cents;
    if not found then
      raise exception 'Gift card capture failed for %', v_hold.id;
    end if;

    insert into public.gift_card_ledger (
      gift_card_id, kind, amount_cents, order_id, stripe_checkout_session_id, related_ledger_id, note
    ) values (
      v_hold.gift_card_id, 'redeem', v_hold.amount_cents, v_hold.order_id,
      coalesce(nullif(p_session_id, ''), v_hold.stripe_checkout_session_id),
      v_hold.id, 'Redeemed at checkout'
    );
    v_captured := v_captured + v_hold.amount_cents;
  end loop;

  return jsonb_build_object('ok', true, 'captured_cents', v_captured, 'already', v_already > 0 and v_captured = 0);
end;
$$;

create or replace function public.gift_card_release(p_session_id text, p_order_id integer)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hold record;
  v_released integer := 0;
begin
  for v_hold in
    select h.*
    from public.gift_card_ledger h
    where h.kind = 'hold'
      and (
        (coalesce(p_session_id, '') <> '' and h.stripe_checkout_session_id = p_session_id)
        or (p_order_id is not null and h.order_id = p_order_id)
      )
    for update
  loop
    if exists (
      select 1 from public.gift_card_ledger x
      where x.related_ledger_id = v_hold.id and x.kind in ('redeem', 'release')
    ) then
      continue;
    end if;
    insert into public.gift_card_ledger (
      gift_card_id, kind, amount_cents, order_id, stripe_checkout_session_id, related_ledger_id, note
    ) values (
      v_hold.gift_card_id, 'release', v_hold.amount_cents, v_hold.order_id,
      coalesce(nullif(p_session_id, ''), v_hold.stripe_checkout_session_id),
      v_hold.id, 'Checkout session ended before payment'
    );
    v_released := v_released + v_hold.amount_cents;
  end loop;
  return jsonb_build_object('ok', true, 'released_cents', v_released);
end;
$$;

create or replace function public.gift_card_redeem_manual(p_code text, p_amount_cents integer, p_note text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_card public.gift_cards%rowtype;
  v_code text;
  v_available integer;
begin
  if p_amount_cents is null or p_amount_cents <= 0 then
    return jsonb_build_object('ok', false, 'error', 'Enter an amount to redeem.');
  end if;
  v_code := public.gift_card_normalize_code(p_code);
  if v_code is null then
    return jsonb_build_object('ok', false, 'error', 'Check the gift card code and try again.');
  end if;
  select * into v_card from public.gift_cards where code = v_code for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Gift card not found.');
  end if;
  if v_card.status <> 'active' then
    return jsonb_build_object('ok', false, 'error', 'This gift card cannot be used.');
  end if;
  v_available := v_card.balance_cents - public.gift_card_open_holds(v_card.id);
  if v_available < p_amount_cents then
    return jsonb_build_object('ok', false, 'error', 'That amount is more than the available balance.', 'available_cents', greatest(v_available, 0));
  end if;
  update public.gift_cards set balance_cents = balance_cents - p_amount_cents where id = v_card.id;
  insert into public.gift_card_ledger (gift_card_id, kind, amount_cents, note)
  values (v_card.id, 'redeem', p_amount_cents, coalesce(nullif(p_note, ''), 'Yard redemption'));
  return jsonb_build_object('ok', true, 'balance_cents', v_card.balance_cents - p_amount_cents);
end;
$$;

-- Keep in step with commitGiftCardPurchase in shared/giftCardProgram.js.
create or replace function public.gift_card_commit_purchase(
  p_purchase_id uuid,
  p_codes text[],
  p_payment_intent text,
  p_force boolean default false
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_purchase public.gift_card_purchases%rowtype;
  v_paid_other integer;
  v_face integer;
  v_existing integer;
  v_code text;
  v_card_id uuid;
begin
  select * into v_purchase from public.gift_card_purchases where id = p_purchase_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  perform pg_advisory_xact_lock(hashtext(lower(v_purchase.buyer_email))::bigint);
  if v_purchase.stripe_customer_id is not null then
    perform pg_advisory_xact_lock(hashtext('stripe:' || v_purchase.stripe_customer_id)::bigint);
  end if;

  select count(*) into v_existing from public.gift_cards where purchase_id = v_purchase.id;
  if v_purchase.status = 'paid' and v_existing >= v_purchase.quantity then
    return jsonb_build_object('ok', true, 'already', true, 'should_email', false, 'review_flag', v_purchase.review_flag);
  end if;
  if v_purchase.status = 'paid' and v_purchase.review_flag = 'over_limit' and coalesce(p_force, false) = false then
    return jsonb_build_object('ok', true, 'already', true, 'over_limit', true, 'should_email', false);
  end if;
  if coalesce(p_force, false) and v_purchase.review_flag is distinct from 'over_limit' then
    return jsonb_build_object('ok', false, 'error', 'not_flagged');
  end if;
  if v_purchase.status <> 'pending' and not (v_purchase.status = 'paid' and coalesce(p_force, false) and v_purchase.review_flag = 'over_limit') then
    return jsonb_build_object('ok', false, 'error', 'bad_status');
  end if;

  v_face := v_purchase.quantity * v_purchase.face_value_cents;
  select coalesce(sum(quantity * face_value_cents), 0) into v_paid_other
  from public.gift_card_purchases
  where status = 'paid'
    and id <> v_purchase.id
    and (
      buyer_email = v_purchase.buyer_email
      or (
        v_purchase.stripe_customer_id is not null
        and stripe_customer_id = v_purchase.stripe_customer_id
      )
    );

  if v_paid_other + v_face > 250000 and coalesce(p_force, false) = false then
    update public.gift_card_purchases
      set status = 'paid',
          review_flag = 'over_limit',
          paid_at = coalesce(paid_at, now()),
          stripe_payment_intent_id = coalesce(p_payment_intent, stripe_payment_intent_id)
      where id = v_purchase.id;
    return jsonb_build_object('ok', true, 'over_limit', true, 'should_email', true);
  end if;

  if coalesce(array_length(p_codes, 1), 0) <> v_purchase.quantity then
    return jsonb_build_object('ok', false, 'retry', true, 'error', 'code_count');
  end if;

  if v_existing = 0 then
    foreach v_code in array p_codes loop
      insert into public.gift_cards (
        code, purchase_id, initial_value_cents, balance_cents, status, format, recipient_email
      ) values (
        v_code, v_purchase.id, v_purchase.face_value_cents, v_purchase.face_value_cents,
        'active', 'digital', v_purchase.recipient_email
      ) returning id into v_card_id;
      insert into public.gift_card_ledger (gift_card_id, kind, amount_cents, note)
      values (v_card_id, 'issue', v_purchase.face_value_cents, 'Digital gift card issued');
    end loop;
  end if;

  update public.gift_card_purchases
    set status = 'paid',
        review_flag = null,
        paid_at = coalesce(paid_at, now()),
        stripe_payment_intent_id = coalesce(p_payment_intent, stripe_payment_intent_id)
    where id = v_purchase.id;

  return jsonb_build_object('ok', true, 'already', false, 'should_email', true, 'over_limit', false);
exception
  when unique_violation then
    return jsonb_build_object('ok', false, 'retry', true, 'error', 'code_taken');
end;
$$;

revoke all on function public.gift_card_normalize_code(text) from public, anon, authenticated;
revoke all on function public.gift_card_open_holds(uuid) from public, anon, authenticated;
revoke all on function public.gift_card_balance(text) from public, anon, authenticated;
revoke all on function public.gift_card_hold(text, integer, integer, text) from public, anon, authenticated;
revoke all on function public.gift_card_bind_session(integer, text) from public, anon, authenticated;
revoke all on function public.gift_card_capture(text, integer) from public, anon, authenticated;
revoke all on function public.gift_card_release(text, integer) from public, anon, authenticated;
revoke all on function public.gift_card_redeem_manual(text, integer, text) from public, anon, authenticated;
revoke all on function public.gift_card_commit_purchase(uuid, text[], text, boolean) from public, anon, authenticated;

grant execute on function public.gift_card_normalize_code(text) to service_role;
grant execute on function public.gift_card_open_holds(uuid) to service_role;
grant execute on function public.gift_card_balance(text) to service_role;
grant execute on function public.gift_card_hold(text, integer, integer, text) to service_role;
grant execute on function public.gift_card_bind_session(integer, text) to service_role;
grant execute on function public.gift_card_capture(text, integer) to service_role;
grant execute on function public.gift_card_release(text, integer) to service_role;
grant execute on function public.gift_card_redeem_manual(text, integer, text) to service_role;
grant execute on function public.gift_card_commit_purchase(uuid, text[], text, boolean) to service_role;

-- Yard app contract for RodolfoDavidAlvarez/myorganicsoil.com.
-- That API verifies the existing portal Bearer JWT, then calls these with
-- the service role. The phone never calls organicsoilwholesale.com.
-- GET /api/gift-cards/lookup?code= -> gift_card_lookup
-- POST /api/gift-cards/redeem -> gift_card_redeem (one card per request)
create or replace function public.gift_card_lookup(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text;
  v_card public.gift_cards%rowtype;
  v_purchase public.gift_card_purchases%rowtype;
  v_available integer;
  v_status text;
begin
  v_code := public.gift_card_normalize_code(p_code);
  if v_code is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  select * into v_card from public.gift_cards where code = v_code;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  select * into v_purchase from public.gift_card_purchases where id = v_card.purchase_id;
  v_available := greatest(v_card.balance_cents - public.gift_card_open_holds(v_card.id), 0);
  v_status := case
    when v_card.status = 'void' then 'void'
    when v_purchase.status is distinct from 'paid' then 'unpaid'
    when v_card.balance_cents = 0 then 'redeemed'
    else 'active'
  end;
  return jsonb_build_object(
    'ok', true,
    'card', jsonb_build_object(
      'code', v_code,
      'status', v_status,
      'balance_cents', v_available,
      'face_value_cents', v_card.initial_value_cents,
      'recipient_name', v_purchase.recipient_name,
      'recipient_email', v_purchase.recipient_email,
      'currency', 'usd',
      'expires_at', null
    )
  );
end;
$$;

create or replace function public.gift_card_redeem(
  p_code text,
  p_amount_cents integer,
  p_idempotency_key text,
  p_staff_id text,
  p_order_ref text
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_code text;
  v_order text;
  v_existing public.gift_card_redeem_batches%rowtype;
  v_card public.gift_cards%rowtype;
  v_purchase public.gift_card_purchases%rowtype;
  v_available integer;
  v_status text;
  v_ledger_id uuid;
  v_balance integer;
  v_result jsonb;
begin
  if p_idempotency_key is null
     or length(trim(p_idempotency_key)) < 8
     or length(trim(p_idempotency_key)) > 80
     or coalesce(length(trim(p_staff_id)), 0) = 0 then
    return jsonb_build_object('ok', false, 'error', 'invalid_request');
  end if;
  if p_amount_cents is null or p_amount_cents <= 0 then
    return jsonb_build_object('ok', false, 'error', 'invalid_request');
  end if;
  v_code := public.gift_card_normalize_code(p_code);
  v_order := nullif(left(trim(coalesce(p_order_ref, '')), 80), '');
  if v_code is null then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;

  perform pg_advisory_xact_lock(hashtext('gc-redeem:' || trim(p_idempotency_key))::bigint);
  select * into v_existing from public.gift_card_redeem_batches where idempotency_key = trim(p_idempotency_key);
  if found then
    if v_existing.gift_card_code is distinct from v_code
       or v_existing.amount_cents is distinct from p_amount_cents
       or v_existing.order_reference is distinct from v_order then
      return jsonb_build_object('ok', false, 'error', 'idempotency_conflict');
    end if;
    return jsonb_set(v_existing.result, '{replayed}', 'true'::jsonb);
  end if;

  select * into v_card from public.gift_cards where code = v_code for update;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'not_found');
  end if;
  select * into v_purchase from public.gift_card_purchases where id = v_card.purchase_id;
  v_available := greatest(v_card.balance_cents - public.gift_card_open_holds(v_card.id), 0);
  v_status := case
    when v_card.status = 'void' then 'void'
    when v_purchase.status is distinct from 'paid' then 'unpaid'
    when v_card.balance_cents = 0 then 'redeemed'
    else 'active'
  end;
  if v_status <> 'active' then
    return jsonb_build_object('ok', false, 'error', 'not_redeemable', 'status', v_status);
  end if;
  if p_amount_cents > v_available then
    return jsonb_build_object('ok', false, 'error', 'insufficient_balance', 'balance_cents', v_available);
  end if;

  update public.gift_cards
    set balance_cents = balance_cents - p_amount_cents
    where id = v_card.id
    returning balance_cents into v_balance;
  insert into public.gift_card_ledger (gift_card_id, kind, amount_cents, note)
  values (
    v_card.id,
    'redeem',
    p_amount_cents,
    'Staff redeem ' || trim(p_staff_id) || coalesce(' ' || v_order, '')
  )
  returning id into v_ledger_id;

  v_result := jsonb_build_object(
    'ok', true,
    'replayed', false,
    'redemption', jsonb_build_object(
      'code', v_code,
      'amount_cents', p_amount_cents,
      'balance_cents', greatest(v_balance - public.gift_card_open_holds(v_card.id), 0),
      'status', case when v_balance = 0 then 'redeemed' else 'active' end,
      'ledger_id', v_ledger_id::text,
      'order_ref', v_order,
      'idempotency_key', trim(p_idempotency_key)
    )
  );
  insert into public.gift_card_redeem_batches (
    idempotency_key, staff_user_id, order_reference, gift_card_code, amount_cents, result
  ) values (
    trim(p_idempotency_key), trim(p_staff_id), v_order, v_code, p_amount_cents, v_result
  );
  return v_result;
end;
$$;

revoke all on function public.gift_card_lookup(text) from public, anon, authenticated;
revoke all on function public.gift_card_redeem(text, integer, text, text, text) from public, anon, authenticated;
grant execute on function public.gift_card_lookup(text) to service_role;
grant execute on function public.gift_card_redeem(text, integer, text, text, text) to service_role;

comment on table public.gift_card_purchases is
  'Digital gift card sales. Kept out of public.orders so inventory and sales-portal triggers do not run.';
comment on function public.gift_card_lookup(text) is
  'Service role only. Returns {ok, card:{code,status,balance_cents,face_value_cents,recipient_name,recipient_email,currency,expires_at}} or {ok:false,error:not_found}. myorganicsoil.com maps this to GET /api/gift-cards/lookup.';
comment on function public.gift_card_redeem(text, integer, text, text, text) is
  'Service role only. One card, row locked, idempotent on p_idempotency_key. Returns {ok,replayed,redemption} or {ok:false,error}. myorganicsoil.com maps this to POST /api/gift-cards/redeem.';
