-- Additive Plant Bingo Night support for public.sp_event_registrations.
-- Stores campaign attribution and registers RSVPs as confirmed with no guest cap.
-- Safe to re-run. Do not apply this from the app deploy; apply through Supabase when ready.

alter table public.sp_event_registrations
  add column if not exists attribution text;

comment on column public.sp_event_registrations.attribution is
  'Optional campaign attribution JSON (utm_source, utm_medium, utm_campaign, utm_content, utm_term).';

create or replace function public.plant_bingo_register(
  p_full_name text,
  p_email text,
  p_phone text,
  p_customer_type text,
  p_source text,
  p_marketing_consent boolean,
  p_attribution text,
  p_customer_id integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text := lower(trim(p_email));
  v_existing public.sp_event_registrations;
  v_row public.sp_event_registrations;
  v_now timestamptz := now();
begin
  perform pg_advisory_xact_lock(hashtext('plant-bingo-2027-01-23'));

  select * into v_existing
  from public.sp_event_registrations
  where event_key = 'plant-bingo-2027-01-23'
    and email_normalized = v_email
  for update;

  if found then
    if p_customer_type = 'garden-class-1'
       and coalesce(v_existing.customer_type, '') <> 'garden-class-1' then
      update public.sp_event_registrations
      set customer_type = 'garden-class-1',
          full_name = coalesce(nullif(trim(p_full_name), ''), full_name),
          phone = coalesce(nullif(trim(p_phone), ''), phone),
          updated_at = v_now
      where id = v_existing.id
      returning * into v_existing;
    end if;
    return jsonb_build_object('registration', to_jsonb(v_existing), 'created', false);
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
    attribution
  ) values (
    'plant-bingo-2027-01-23',
    'Plant Bingo Night',
    '2027-01-23T17:00:00-07:00',
    trim(p_full_name),
    v_email,
    v_email,
    trim(p_phone),
    coalesce(nullif(trim(p_customer_type), ''), 'plant-bingo'),
    coalesce(nullif(trim(p_source), ''), 'plant-bingo-rsvp'),
    true,
    v_now,
    coalesce(p_marketing_consent, false),
    case when coalesce(p_marketing_consent, false) then v_now else null end,
    case when coalesce(p_marketing_consent, false) then 'pending' else 'not_requested' end,
    p_customer_id,
    'confirmed',
    'pending',
    nullif(trim(p_attribution), '')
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

revoke all on function public.plant_bingo_register(text, text, text, text, text, boolean, text, integer) from public;
grant execute on function public.plant_bingo_register(text, text, text, text, text, boolean, text, integer) to service_role;
