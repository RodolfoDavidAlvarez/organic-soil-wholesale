-- Additive 2027 event intake, Plant Bingo sessions, and capacity-safe RSVP.
-- Existing rows stay valid. Apply in Supabase before relying on session caps
-- and the new intake columns in production.

alter table public.sp_event_registrations
  add column if not exists attribution text,
  add column if not exists zip_code text,
  add column if not exists heard_about text,
  add column if not exists gardening_focus text,
  add column if not exists session_key text;

comment on column public.sp_event_registrations.attribution is
  'Optional campaign attribution JSON (utm_source, utm_medium, utm_campaign, utm_content, utm_term).';
comment on column public.sp_event_registrations.zip_code is
  'Guest ZIP code collected at event signup.';
comment on column public.sp_event_registrations.heard_about is
  'Optional how-did-you-hear answer from event signup.';
comment on column public.sp_event_registrations.gardening_focus is
  'Optional gardening interest from event signup.';
comment on column public.sp_event_registrations.session_key is
  'Plant Bingo session: session-1 (2-5 PM) or session-2 (5-8 PM). Existing Plant Bingo rows map to session-2.';

-- Original Plant Bingo RSVPs were for the 5:00-8:00 PM night, now Session 2.
-- Re-run this backfill after deploy if any pre-session RSVP still has a null session_key.
update public.sp_event_registrations
set session_key = 'session-2',
    updated_at = now()
where event_key = 'plant-bingo-2027-01-23'
  and (session_key is null or btrim(session_key) = '');

create index if not exists sp_event_registrations_event_session_status_idx
  on public.sp_event_registrations (event_key, session_key, status);

create or replace function public.plant_bingo_session_remaining(p_session_key text)
returns integer
language plpgsql
stable
security invoker
set search_path = public
as $$
declare
  v_session text := lower(trim(coalesce(p_session_key, '')));
  v_count integer := 0;
begin
  if v_session not in ('session-1', 'session-2') then
    raise exception 'Unknown Plant Bingo session';
  end if;

  select count(*)::integer into v_count
  from public.sp_event_registrations
  where event_key = 'plant-bingo-2027-01-23'
    and status = 'confirmed'
    and (
      session_key = v_session
      or (v_session = 'session-2' and (session_key is null or btrim(session_key) = ''))
    );

  return greatest(50 - v_count, 0);
end;
$$;

create or replace function public.plant_bingo_register_session(
  p_full_name text,
  p_email text,
  p_phone text,
  p_customer_type text,
  p_source text,
  p_marketing_consent boolean,
  p_attribution text,
  p_customer_id integer,
  p_session_key text,
  p_zip_code text,
  p_heard_about text,
  p_gardening_focus text
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_email text := lower(trim(p_email));
  v_session text := lower(trim(coalesce(p_session_key, '')));
  v_existing public.sp_event_registrations;
  v_row public.sp_event_registrations;
  v_now timestamptz := now();
  v_count integer := 0;
  v_starts timestamptz;
  v_name text;
begin
  if v_session not in ('session-1', 'session-2') then
    raise exception 'Please choose a Plant Bingo session.';
  end if;

  perform pg_advisory_xact_lock(hashtext('plant-bingo-2027-01-23:' || v_session));

  select * into v_existing
  from public.sp_event_registrations
  where event_key = 'plant-bingo-2027-01-23'
    and email_normalized = v_email
  for update;

  if found then
    return jsonb_build_object('registration', to_jsonb(v_existing), 'created', false);
  end if;

  select count(*)::integer into v_count
  from public.sp_event_registrations
  where event_key = 'plant-bingo-2027-01-23'
    and status = 'confirmed'
    and (
      session_key = v_session
      or (v_session = 'session-2' and (session_key is null or btrim(session_key) = ''))
    );

  if v_count >= 50 then
    raise exception 'This Plant Bingo session is full.';
  end if;

  if v_session = 'session-1' then
    v_starts := '2027-01-23T14:00:00-07:00';
    v_name := 'Plant Bingo Night · Session 1';
  else
    v_starts := '2027-01-23T17:00:00-07:00';
    v_name := 'Plant Bingo Night · Session 2';
  end if;

  insert into public.sp_event_registrations (
    event_key,
    event_name,
    event_starts_at,
    full_name,
    email,
    email_normalized,
    phone,
    customer_type,
    source,
    event_updates_consent,
    event_updates_consented_at,
    marketing_consent,
    marketing_consented_at,
    marketing_sync_status,
    customer_id,
    status,
    admin_notification_status,
    attribution,
    zip_code,
    heard_about,
    gardening_focus,
    session_key
  ) values (
    'plant-bingo-2027-01-23',
    v_name,
    v_starts,
    trim(p_full_name),
    v_email,
    v_email,
    trim(p_phone),
    coalesce(nullif(trim(p_customer_type), ''), 'home-gardener'),
    coalesce(nullif(trim(p_source), ''), 'plant-bingo-rsvp'),
    true,
    v_now,
    coalesce(p_marketing_consent, false),
    case when coalesce(p_marketing_consent, false) then v_now else null end,
    case when coalesce(p_marketing_consent, false) then 'pending' else 'not_requested' end,
    p_customer_id,
    'confirmed',
    'pending',
    nullif(trim(p_attribution), ''),
    nullif(trim(p_zip_code), ''),
    nullif(trim(p_heard_about), ''),
    nullif(trim(p_gardening_focus), ''),
    v_session
  )
  returning * into v_row;

  return jsonb_build_object('registration', to_jsonb(v_row), 'created', true);
exception
  when unique_violation then
    select * into v_existing
    from public.sp_event_registrations
    where event_key = 'plant-bingo-2027-01-23'
      and email_normalized = v_email;
    if found then
      return jsonb_build_object('registration', to_jsonb(v_existing), 'created', false);
    end if;
    raise;
end;
$$;

revoke all on function public.plant_bingo_session_remaining(text) from public;
revoke all on function public.plant_bingo_register_session(text, text, text, text, text, boolean, text, integer, text, text, text, text) from public;
grant execute on function public.plant_bingo_session_remaining(text) to service_role;
grant execute on function public.plant_bingo_register_session(text, text, text, text, text, boolean, text, integer, text, text, text, text) to service_role;
