-- Reseller program applications. Inserts happen only through the server
-- service role. RLS is on, with no policies, and the public roles cannot read.

create table if not exists public.reseller_applications (
  id uuid primary key default gen_random_uuid(),
  business_name text not null,
  dba text,
  business_type text not null,
  business_type_other text,
  contact_name text not null,
  contact_title text not null,
  email text not null,
  phone text not null,
  store_address text not null,
  location_count integer not null,
  website text,
  tpt_license_number text not null,
  ein text,
  products_of_interest text[] not null,
  products_other text,
  estimated_first_order text not null,
  display_space text not null,
  heard_about_us text not null,
  fulfillment_preference text not null,
  notes text,
  authorized_signer_name text not null,
  agreed_to_terms boolean not null,
  understands_opening_minimum boolean not null,
  source text not null,
  status text not null default 'new',
  ip_address text,
  user_agent text,
  staff_email_id text,
  applicant_email_id text,
  created_at timestamptz not null default now(),
  constraint reseller_applications_business_type_check check (
    business_type in ('hardware-store', 'nursery', 'garden-center', 'feed-store', 'other')
  ),
  constraint reseller_applications_other_type_check check (
    business_type <> 'other' or char_length(coalesce(business_type_other, '')) between 1 and 120
  ),
  constraint reseller_applications_fulfillment_check check (
    fulfillment_preference in ('delivery', 'pickup', 'either')
  ),
  constraint reseller_applications_status_check check (
    status in ('new', 'reviewing', 'approved', 'declined', 'test')
  ),
  constraint reseller_applications_terms_check check (
    agreed_to_terms = true and understands_opening_minimum = true
  ),
  constraint reseller_applications_locations_check check (location_count between 1 and 500),
  constraint reseller_applications_email_check check (char_length(email) between 3 and 254),
  constraint reseller_applications_phone_check check (char_length(phone) between 7 and 40),
  constraint reseller_applications_ein_check check (ein is null or ein ~ '^[0-9]{2}-[0-9]{7}$'),
  constraint reseller_applications_products_check check (cardinality(products_of_interest) >= 1),
  constraint reseller_applications_text_length_check check (
    char_length(business_name) between 1 and 160
    and char_length(contact_name) between 1 and 120
    and char_length(contact_title) between 1 and 120
    and char_length(store_address) between 1 and 500
    and char_length(tpt_license_number) between 4 and 40
    and char_length(estimated_first_order) between 1 and 300
    and char_length(display_space) between 1 and 300
    and char_length(heard_about_us) between 1 and 300
    and char_length(authorized_signer_name) between 1 and 160
  )
);

create index if not exists reseller_applications_created_at_idx
  on public.reseller_applications (created_at desc);

create index if not exists reseller_applications_email_created_at_idx
  on public.reseller_applications (email, created_at desc);

create index if not exists reseller_applications_ip_created_at_idx
  on public.reseller_applications (ip_address, created_at desc);

alter table public.reseller_applications enable row level security;
alter table public.reseller_applications force row level security;

revoke all on table public.reseller_applications from public;
revoke all on table public.reseller_applications from anon;
revoke all on table public.reseller_applications from authenticated;

grant select, insert, update, delete on table public.reseller_applications to service_role;
