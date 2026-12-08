import { sswFrom } from './sswEmailFrom.js';

export const RESELLER_NOTIFY_ENV = 'RESELLER_APPLICATION_NOTIFY_EMAILS';
export const RESELLER_DEFAULT_NOTIFY_EMAIL = 'ralvarez@soilseedandwater.com';
export const RESELLER_SOURCE = 'organicsoilwholesale.com/reseller';
export const RESELLER_APPLICANT_EMAIL_TEXT =
  'Soil Seed & Water received your reseller application. A representative will follow up.';
export const RESELLER_OPENING_MINIMUM_LABEL = 'I understand the opening order minimum.';
export const RESELLER_PROGRAM_REQUIREMENTS =
  'An opening order minimum is required: 4 cases of 7.5 qt bags (16 bags), or 24 bags of 1 to 2 CF products in any mix. A valid Arizona resale / TPT license is also required.';

export const BUSINESS_TYPES = Object.freeze([
  { value: 'hardware-store', label: 'Hardware store' },
  { value: 'nursery', label: 'Nursery' },
  { value: 'garden-center', label: 'Garden center' },
  { value: 'feed-store', label: 'Feed store' },
  { value: 'other', label: 'Other' },
]);

export const HEARD_ABOUT_OPTIONS = Object.freeze([
  'Sales representative',
  'Another retailer',
  'Website',
  'Social media',
  'Trade show',
  'Word of mouth',
  'Other',
]);

export const FULFILLMENT_OPTIONS = Object.freeze([
  { value: 'delivery', label: 'Delivery' },
  { value: 'pickup', label: 'Pickup' },
  { value: 'either', label: 'Either delivery or pickup' },
]);

export const RESELLER_GROUPS = Object.freeze([
  { id: 'specialty-blends', title: 'Specialty blends' },
  { id: 'bagged-soils', title: 'Bagged soils' },
  { id: 'compost', title: 'Compost' },
  { id: 'castings', title: 'Worm castings' },
  { id: 'mulch', title: 'Mulch' },
  { id: 'add-ons', title: 'Add-ons' },
]);

const SIZE_ORDER = ['7.5qt', '9lb', '25lb', '1cf', '1.5cf', '2cf', '32oz', '1gal'];
const SIZE_RULES = [
  { id: '7.5qt', label: '7.5 qt bag', test: (value) => /7\.5\s*qt/.test(value) },
  { id: '9lb', label: '9 lb bag', test: (value) => /\b9\s*lb\b/.test(value) },
  { id: '25lb', label: '25 lb bag', test: (value) => /\b25\s*lb\b/.test(value) },
  { id: '1.5cf', label: '1.5 CF bag', test: (value) => /1\.5\s*cf|1\.5\s*cu/.test(value) },
  { id: '2cf', label: '2 CF bag', test: (value) => /(^|[^0-9.])2\s*cf\b|(^|[^0-9.])2\s*cu/.test(value) },
  { id: '1cf', label: '1 CF bag', test: (value) => /(^|[^0-9.])1\s*cf\b|(^|[^0-9.])1\s*cu/.test(value) },
  { id: '32oz', label: '32 oz bottle', test: (value) => /32\s*oz/.test(value) },
  { id: '1gal', label: '1 gallon', test: (value) => /\b1\s*gal/.test(value) },
];
const BULK_SIZE = /pallet|tote|truck|bulk|dump|super\s*sack/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SMALL_WORDS = new Set(['a', 'an', 'and', 'or', 'of', 'the', 'for', 'in', 'on', 'at', 'by', 'to']);
const ACRONYMS = new Set(['llc', 'inc', 'llp', 'lp', 'pc', 'az', 'usa', 'ssw', 'dba', 'tpt', 'ein', 'npk']);

export class ResellerApplicationError extends Error {
  constructor(message, status = 400, code = 'invalid') {
    super(message);
    this.name = 'ResellerApplicationError';
    this.status = status;
    this.code = code;
  }
}

function cleanLine(value, max) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max + 1);
}

function cleanBlock(value, max) {
  return String(value ?? '').replace(/\r\n/g, '\n').replace(/[ \t]+\n/g, '\n').trim().slice(0, max + 1);
}

function requireLength(value, max, message) {
  if (!value) throw new ResellerApplicationError(message);
  if (value.length > max) throw new ResellerApplicationError(`${message.replace(/\.$/, '')} is too long.`.replace('Enter the ', 'The ').replace('Choose ', 'The '));
  return value;
}

export function isResellerHoneypot(body) {
  const value = body?.company_fax ?? body?.companyFax ?? '';
  return String(value).trim().length > 0;
}

export function resellerNotifyRecipients(env = process.env) {
  const raw = String(env?.[RESELLER_NOTIFY_ENV] || RESELLER_DEFAULT_NOTIFY_EMAIL);
  const emails = raw
    .split(/[,;\s]+/)
    .map((email) => email.trim().toLowerCase())
    .filter((email) => EMAIL.test(email));
  return [...new Set(emails.length ? emails : [RESELLER_DEFAULT_NOTIFY_EMAIL])];
}

export function titleCaseBusinessName(value) {
  const words = String(value || '').trim().split(/\s+/).filter(Boolean);
  return words.map((word, index) => {
    const letters = word.replace(/[^A-Za-z0-9]/g, '').toLowerCase();
    if (ACRONYMS.has(letters)) {
      return word.replace(/[A-Za-z0-9]+/, letters.toUpperCase());
    }
    const lower = word.toLowerCase();
    const bare = lower.replace(/[^a-z]/g, '');
    if (index > 0 && SMALL_WORDS.has(bare)) return lower;
    return lower.replace(/^[a-z]/, (match) => match.toUpperCase()).replace(/-[a-z]/g, (match) => match.toUpperCase());
  }).join(' ');
}

export function resellerStaffSubject(businessName) {
  return `New Reseller Application: ${titleCaseBusinessName(businessName)}`;
}

function sizeText(entry) {
  if (!entry || typeof entry !== 'object') return '';
  if (entry.isActive === false) return '';
  return String(entry.label || entry.size || entry.key || '').trim();
}

export function retailSizesFromProduct(product) {
  const entries = Array.isArray(product?.size_price_options) ? product.size_price_options : [];
  const seen = new Set();
  const sizes = [];
  for (const entry of entries) {
    const raw = sizeText(entry);
    if (!raw) continue;
    const normalized = raw.toLowerCase().replace(/cubic feet|cubic foot/g, 'cf').replace(/\s+/g, ' ');
    if (BULK_SIZE.test(normalized)) continue;
    const rule = SIZE_RULES.find((candidate) => candidate.test(normalized));
    if (!rule || seen.has(rule.id)) continue;
    seen.add(rule.id);
    sizes.push({ id: rule.id, label: rule.label, key: `${Number(product.id)}:${rule.id}` });
  }
  sizes.sort((a, b) => SIZE_ORDER.indexOf(a.id) - SIZE_ORDER.indexOf(b.id));
  return sizes;
}

export function resellerGroupId(product) {
  const text = `${product?.name || ''} ${product?.category || ''} ${product?.product_type || ''}`.toLowerCase();
  if (String(product?.category || '').toLowerCase() === 'specialty' || /insecticide|sabrina|spray/.test(text)) return 'add-ons';
  if (/mulch/.test(text)) return 'mulch';
  if (/potting|nursery mix|seed starter|propagation/.test(text)) return 'bagged-soils';
  if (/compost|simon/.test(text)) return 'compost';
  if (/casting|worm poop|vermicompost/.test(text)) return 'castings';
  return 'specialty-blends';
}

export function isPublicResellerProduct(product) {
  if (!product || product.active === false || product.is_hidden === true || product.is_catalog_enabled !== true) return false;
  if (String(product.product_status || 'active').toLowerCase() !== 'active') return false;
  if (String(product.product_type || '').toLowerCase() === 'internal') return false;
  return Number.isInteger(Number(product.id));
}

export function buildResellerCatalog(products) {
  const grouped = new Map(RESELLER_GROUPS.map((group) => [group.id, []]));
  for (const product of products || []) {
    if (!isPublicResellerProduct(product)) continue;
    const sizes = retailSizesFromProduct(product);
    if (!sizes.length) continue;
    const detail = String(product.product_type || '').trim();
    grouped.get(resellerGroupId(product)).push({
      id: Number(product.id),
      name: String(product.name || '').trim(),
      detail: detail && detail.toLowerCase() !== String(product.name || '').trim().toLowerCase() ? detail : '',
      sizes: sizes.map(({ key, label }) => ({ key, label })),
    });
  }

  return {
    groups: RESELLER_GROUPS.map((group) => ({
      id: group.id,
      title: group.title,
      products: grouped.get(group.id).sort((a, b) => a.name.localeCompare(b.name)),
    })).filter((group) => group.products.length > 0),
  };
}

export function catalogProductMap(catalog) {
  const map = new Map();
  for (const group of catalog?.groups || []) {
    for (const product of group.products || []) {
      for (const size of product.sizes || []) {
        map.set(size.key, `${product.name} — ${size.label}`);
      }
    }
  }
  return map;
}

function normalizePhone(value) {
  const digits = String(value || '').replace(/\D/g, '');
  const ten = digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits;
  if (!/^[2-9]\d{9}$/.test(ten)) return '';
  return `(${ten.slice(0, 3)}) ${ten.slice(3, 6)}-${ten.slice(6)}`;
}

function normalizeWebsite(value) {
  const raw = cleanLine(value, 300);
  if (!raw) return '';
  if (raw.length > 300) return null;
  const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
  let url;
  try {
    url = new URL(withProtocol);
  } catch {
    return null;
  }
  if (!['http:', 'https:'].includes(url.protocol) || !url.hostname.includes('.')) return null;
  return url.toString();
}

function normalizeEin(value) {
  const raw = cleanLine(value, 20);
  if (!raw) return '';
  const digits = raw.replace(/\D/g, '');
  if (digits.length !== 9) return null;
  return `${digits.slice(0, 2)}-${digits.slice(2)}`;
}

export function normalizeResellerApplication(body, catalog) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ResellerApplicationError('Submit the application form to continue.');
  }

  const businessName = requireLength(cleanLine(body.businessName, 160), 160, 'Enter the business name.');
  const dba = cleanLine(body.dba, 160);
  if (dba.length > 160) throw new ResellerApplicationError('DBA is too long.');
  const businessType = BUSINESS_TYPES.find((type) => type.value === body.businessType);
  if (!businessType) throw new ResellerApplicationError('Choose a business type.');
  const businessTypeOther = cleanLine(body.businessTypeOther, 120);
  if (businessType.value === 'other' && !businessTypeOther) throw new ResellerApplicationError('Describe the business type.');
  if (businessTypeOther.length > 120) throw new ResellerApplicationError('Business type is too long.');

  const contactName = requireLength(cleanLine(body.contactName, 120), 120, 'Enter the contact name.');
  const contactTitle = requireLength(cleanLine(body.title, 120), 120, 'Enter the contact title.');
  const email = cleanLine(body.email, 254).toLowerCase();
  if (!EMAIL.test(email) || email.length > 254) throw new ResellerApplicationError('Enter a valid email address.');
  const phone = normalizePhone(body.phone);
  if (!phone) throw new ResellerApplicationError('Enter a valid phone number.');
  const storeAddress = requireLength(cleanBlock(body.storeAddress, 500), 500, 'Enter the store address.');
  const locationCount = Number(body.locationCount);
  if (!Number.isInteger(locationCount) || locationCount < 1 || locationCount > 500) {
    throw new ResellerApplicationError('Enter the number of locations.');
  }
  const website = normalizeWebsite(body.website);
  if (website === null) throw new ResellerApplicationError('Enter a valid website, or leave it blank.');
  const tptLicense = cleanLine(body.tptLicense, 40).toUpperCase();
  if (!/^[A-Z0-9-]{4,40}$/.test(tptLicense)) throw new ResellerApplicationError('Enter the Arizona TPT or resale license number.');
  const ein = normalizeEin(body.ein);
  if (ein === null) throw new ResellerApplicationError('Enter a valid EIN, or leave it blank.');

  const productMap = catalogProductMap(catalog);
  if (!productMap.size) throw new ResellerApplicationError('The product list is unavailable. Please try again.', 503, 'catalog_unavailable');
  const keys = Array.isArray(body.productKeys) ? [...new Set(body.productKeys.map((key) => String(key)))] : [];
  if (keys.length > 80) throw new ResellerApplicationError('Choose fewer products.');
  const unknown = keys.filter((key) => !productMap.has(key));
  if (unknown.length) throw new ResellerApplicationError('Choose products from the current list.');
  const productsOther = body.includeOther === true ? cleanLine(body.productsOther, 300) : '';
  if (body.includeOther === true && !productsOther) throw new ResellerApplicationError('Tell us which other product you mean.');
  if (productsOther.length > 300) throw new ResellerApplicationError('Other products is too long.');
  const productLabels = keys.map((key) => productMap.get(key));
  if (productsOther) productLabels.push(`Other: ${productsOther}`);
  if (!productLabels.length) throw new ResellerApplicationError('Choose at least one product.');

  const estimatedFirstOrder = requireLength(cleanLine(body.estimatedFirstOrder, 300), 300, 'Describe the estimated first order.');
  const displaySpace = requireLength(cleanLine(body.displaySpace, 300), 300, 'Describe the display space available.');
  const heardAbout = HEARD_ABOUT_OPTIONS.find((option) => option === cleanLine(body.heardAbout, 80));
  if (!heardAbout) throw new ResellerApplicationError('Tell us how you heard about Soil Seed & Water.');
  const heardAboutDetail = cleanLine(body.heardAboutDetail, 200);
  if (heardAbout === 'Other' && !heardAboutDetail) throw new ResellerApplicationError('Tell us how you heard about Soil Seed & Water.');
  if (heardAboutDetail.length > 200) throw new ResellerApplicationError('How you heard about us is too long.');
  const fulfillment = FULFILLMENT_OPTIONS.find((option) => option.value === body.fulfillment);
  if (!fulfillment) throw new ResellerApplicationError('Choose delivery or pickup.');
  const notes = cleanBlock(body.notes, 2000);
  if (notes.length > 2000) throw new ResellerApplicationError('Notes are too long.');
  const authorizedSigner = requireLength(cleanLine(body.authorizedSigner, 160), 160, 'Enter the authorized signer name.');
  if (body.agreeToTerms !== true) throw new ResellerApplicationError('Confirm you are authorized to submit this application.');
  if (body.understandsOpeningMinimum !== true) throw new ResellerApplicationError('Confirm that you understand the opening order minimum.');

  return {
    business_name: businessName,
    dba: dba || null,
    business_type: businessType.value,
    business_type_label: businessType.value === 'other' ? `Other: ${businessTypeOther}` : businessType.label,
    business_type_other: businessType.value === 'other' ? businessTypeOther : null,
    contact_name: contactName,
    contact_title: contactTitle,
    email,
    phone,
    store_address: storeAddress,
    location_count: locationCount,
    website: website || null,
    tpt_license_number: tptLicense,
    ein: ein || null,
    products_of_interest: productLabels,
    products_other: productsOther || null,
    estimated_first_order: estimatedFirstOrder,
    display_space: displaySpace,
    heard_about_us: heardAboutDetail ? `${heardAbout}: ${heardAboutDetail}` : heardAbout,
    fulfillment_preference: fulfillment.value,
    fulfillment_label: fulfillment.label,
    notes: notes || null,
    authorized_signer_name: authorizedSigner,
    agreed_to_terms: true,
    understands_opening_minimum: true,
    source: RESELLER_SOURCE,
    status: 'new',
  };
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function display(value) {
  if (Array.isArray(value)) return value.join('\n');
  if (value === true) return 'Yes';
  if (value === false) return 'No';
  return value || '—';
}

export function buildApplicantResellerEmail(record) {
  return {
    from: sswFrom('Soil Seed & Water'),
    to: record.email,
    subject: 'We received your reseller application',
    text: RESELLER_APPLICANT_EMAIL_TEXT,
    html: `<p style="font-family:Arial,sans-serif;line-height:1.5;color:#24352a">${escapeHtml(RESELLER_APPLICANT_EMAIL_TEXT)}</p>`,
  };
}

export function buildStaffResellerEmail(record) {
  const rows = [
    ['Business name', record.business_name],
    ['DBA', record.dba],
    ['Business type', record.business_type_label],
    ['Contact name', record.contact_name],
    ['Title', record.contact_title],
    ['Email', record.email],
    ['Phone', record.phone],
    ['Store address', record.store_address],
    ['Number of locations', record.location_count],
    ['Website', record.website],
    ['Arizona TPT / resale license', record.tpt_license_number],
    ['EIN', record.ein],
    ['Products of interest', record.products_of_interest],
    ['Estimated first order', record.estimated_first_order],
    ['Display space available', record.display_space],
    ['How they heard about us', record.heard_about_us],
    ['Delivery or pickup', record.fulfillment_label],
    ['Notes', record.notes],
    ['Authorized signer', record.authorized_signer_name],
    ['Agreed to terms', record.agreed_to_terms],
    ['Understands opening order minimum', record.understands_opening_minimum],
    ['Application ID', record.id],
  ];
  const table = rows.map(([label, value]) => (
    `<tr><th align="left" valign="top" style="width:36%;padding:8px 10px;border-bottom:1px solid #dfe7e1;color:#183a23">${escapeHtml(label)}</th><td style="padding:8px 10px;border-bottom:1px solid #dfe7e1;color:#334155;white-space:pre-wrap">${escapeHtml(display(value))}</td></tr>`
  )).join('');
  const text = rows.map(([label, value]) => `${label}: ${display(value)}`).join('\n');
  return {
    from: sswFrom('Soil Seed & Water'),
    replyTo: record.email,
    subject: resellerStaffSubject(record.business_name),
    html: `<div style="font-family:Arial,sans-serif;line-height:1.5;color:#24352a;max-width:720px;margin:auto"><h1 style="color:#183a23;font-size:22px">New Reseller Application</h1><p>${escapeHtml(record.business_name)} applied to resell Soil Seed &amp; Water bagged products.</p><table role="presentation" style="width:100%;border-collapse:collapse">${table}</table></div>`,
    text,
  };
}

async function sendEmail(resend, payload, idempotencyKey) {
  const result = await resend.emails.send(payload, { idempotencyKey });
  if (result?.error || !result?.data?.id) {
    throw new Error(result?.error?.message || 'Email provider did not accept the message.');
  }
  return result.data.id;
}

export async function sendResellerApplicationEmails({ resend, record, recipients }) {
  const to = recipients?.length ? recipients : resellerNotifyRecipients();
  const [staffResult, applicantResult] = await Promise.allSettled([
    sendEmail(
      resend,
      { ...buildStaffResellerEmail(record), to },
      `reseller-application/${record.id}/staff`,
    ),
    sendEmail(
      resend,
      buildApplicantResellerEmail(record),
      `reseller-application/${record.id}/applicant`,
    ),
  ]);
  const errors = [];
  if (staffResult.status === 'rejected') errors.push(`staff: ${staffResult.reason?.message || staffResult.reason}`);
  if (applicantResult.status === 'rejected') errors.push(`applicant: ${applicantResult.reason?.message || applicantResult.reason}`);
  return {
    staffEmailId: staffResult.status === 'fulfilled' ? staffResult.value : null,
    applicantEmailId: applicantResult.status === 'fulfilled' ? applicantResult.value : null,
    errors,
  };
}

const PRODUCT_COLUMNS = 'id,name,category,product_type,active,is_hidden,is_catalog_enabled,product_status,size_price_options';

export async function getResellerProductCatalog(db) {
  const { data, error } = await db
    .from('products')
    .select(PRODUCT_COLUMNS)
    .eq('active', true)
    .eq('is_hidden', false)
    .eq('is_catalog_enabled', true);
  if (error) throw new ResellerApplicationError('The product list is unavailable. Please try again.', 503, 'catalog_unavailable');
  const catalog = buildResellerCatalog(data || []);
  if (!catalog.groups.length) throw new ResellerApplicationError('The product list is unavailable. Please try again.', 503, 'catalog_unavailable');
  return catalog;
}

export async function processResellerApplication({ db, resend, body, ipAddress, userAgent }) {
  if (isResellerHoneypot(body)) return { status: 200, body: { ok: true } };
  if (!resend) throw new ResellerApplicationError('Application email is not configured.', 503, 'email_not_configured');

  const catalog = await getResellerProductCatalog(db);
  const application = normalizeResellerApplication(body || {}, catalog);
  const sinceHour = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const sinceWindow = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const emailCount = await db
    .from('reseller_applications')
    .select('id', { count: 'exact', head: true })
    .eq('email', application.email)
    .gte('created_at', sinceHour);
  if (emailCount.error) throw emailCount.error;
  if ((emailCount.count || 0) >= 3) {
    throw new ResellerApplicationError('An application from this email was just received. Please wait before sending another.', 429, 'rate_limited');
  }

  const ip = String(ipAddress || '').split(',')[0].trim().slice(0, 80);
  if (ip) {
    const ipCount = await db
      .from('reseller_applications')
      .select('id', { count: 'exact', head: true })
      .eq('ip_address', ip)
      .gte('created_at', sinceWindow);
    if (ipCount.error) throw ipCount.error;
    if ((ipCount.count || 0) >= 5) {
      throw new ResellerApplicationError('Too many applications from this network. Please wait a few minutes and try again.', 429, 'rate_limited');
    }
  }

  const id = globalThis.crypto.randomUUID();
  const record = {
    id,
    business_name: application.business_name,
    dba: application.dba,
    business_type: application.business_type,
    business_type_other: application.business_type_other,
    contact_name: application.contact_name,
    contact_title: application.contact_title,
    email: application.email,
    phone: application.phone,
    store_address: application.store_address,
    location_count: application.location_count,
    website: application.website,
    tpt_license_number: application.tpt_license_number,
    ein: application.ein,
    products_of_interest: application.products_of_interest,
    products_other: application.products_other,
    estimated_first_order: application.estimated_first_order,
    display_space: application.display_space,
    heard_about_us: application.heard_about_us,
    fulfillment_preference: application.fulfillment_preference,
    notes: application.notes,
    authorized_signer_name: application.authorized_signer_name,
    agreed_to_terms: true,
    understands_opening_minimum: true,
    source: application.source,
    status: 'new',
    ip_address: ip || null,
    user_agent: String(userAgent || '').slice(0, 300) || null,
  };

  const inserted = await db.from('reseller_applications').insert(record).select('id').single();
  if (inserted.error || !inserted.data) throw inserted.error || new Error('Application was not saved.');

  const emails = await sendResellerApplicationEmails({
    resend,
    record: {
      ...record,
      business_type_label: application.business_type_label,
      fulfillment_label: application.fulfillment_label,
    },
    recipients: resellerNotifyRecipients(),
  });

  await db.from('reseller_applications').update({
    staff_email_id: emails.staffEmailId,
    applicant_email_id: emails.applicantEmailId,
  }).eq('id', id);

  if (emails.errors.length) {
    console.error('[Reseller] Email error:', emails.errors.join('; '));
    return {
      status: 502,
      body: {
        ok: false,
        saved: true,
        error: 'Your application was saved, but a confirmation email could not be sent. You do not need to submit again.',
      },
    };
  }

  return { status: 201, body: { ok: true, id } };
}
