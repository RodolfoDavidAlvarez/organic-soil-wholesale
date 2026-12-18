import crypto from 'node:crypto';
export const PRODUCTS = ['PlantPal Plus', "Nature’s Blanket Premium Mulch", "Simon’s Gold", "Mikey’s Worm Poop", 'SuperBooster', 'Help me choose'];
export const ARIZONA_ONLY_MESSAGE = 'Samples are currently available for Arizona addresses only.';
export const OUT_OF_STATE_EVENT = 'sample_request_rejected_out_of_state';
const AZ_ZIP_MIN = 85001;
const AZ_ZIP_MAX = 86556;
const OBSERVABILITY_LIMITS = {
  document_referrer: 1024,
  referer: 1024,
  user_agent: 512,
  vercel_ip_region: 64,
  vercel_ip_city: 120,
};

// Accepted requests are queued for team review. SMS, email, and push alerts
// belong in deliver(), which runs only after a lead row commits.
export const sampleAlerts = {
  async deliver() {},
};

function cleanObservability(value, max, decode = false) {
  const raw = Array.isArray(value) ? value.find(item => typeof item === 'string') : value;
  if (typeof raw !== 'string') return null;
  const strip = text => text.replace(/[\u0000-\u001F\u007F]/g, '').replace(/[<>]/g, '').trim();
  let text = strip(raw);
  if (decode && text.includes('%')) {
    try { text = strip(decodeURIComponent(text)); }
    catch { /* Keep the trimmed header when it is not valid percent-encoding. */ }
  }
  if (!text) return null;
  return text.slice(0, max);
}

function clientIp(headers = {}) {
  const forwarded = headers['x-vercel-forwarded-for'] || headers['x-forwarded-for'] || '';
  const raw = Array.isArray(forwarded) ? forwarded.join(',') : String(forwarded);
  return raw.split(',')[0];
}

export function computeSampleAbuseKey(headers) {
  const secret = process.env.JWT_SECRET;
  if (!secret) return null;
  return crypto.createHmac('sha256', secret).update(clientIp(headers)).digest('hex');
}

export function normalizeSampleState(state) {
  const trimmed = String(state ?? '').trim();
  if (/^(az|arizona)$/i.test(trimmed)) return 'AZ';
  return trimmed;
}

export function parseSamplePostal(postal) {
  const trimmed = String(postal ?? '').trim();
  const match = trimmed.match(/^(\d{5})(?:-(\d{4}))?$/);
  if (!match) return { normalized: trimmed, zip5: null, valid: false };
  const zip5 = match[1];
  const zip = Number(zip5);
  const valid = Number.isInteger(zip) && zip >= AZ_ZIP_MIN && zip <= AZ_ZIP_MAX;
  return { normalized: match[2] ? `${zip5}-${match[2]}` : zip5, zip5, valid };
}

function stateForLog(state) {
  const text = cleanObservability(state, 24);
  if (!text || text.includes('@') || text.replace(/\D/g, '').length >= 7) return null;
  return text;
}

function arizonaGate(state, postal) {
  const stateProvided = String(state ?? '').trim() !== '';
  const postalProvided = String(postal ?? '').trim() !== '';
  const normalizedState = normalizeSampleState(state);
  const parsed = parseSamplePostal(postal);
  const stateIsAz = stateProvided && normalizedState === 'AZ';
  if ((stateProvided && !stateIsAz) || (postalProvided && !parsed.valid)) return { outOfState: true };
  if (stateIsAz && parsed.valid) return { outOfState: false, normalized: true, state: 'AZ', postal: parsed.normalized };
  return { outOfState: false, normalized: false };
}

function applyArizonaGate(data) {
  const gate = arizonaGate(data.state, data.postal_code);
  if (gate.outOfState) {
    return {
      error: ARIZONA_ONLY_MESSAGE,
      outOfState: true,
      submittedState: data.state,
      submittedPostal: data.postal_code,
    };
  }
  if (gate.normalized) {
    data.state = gate.state;
    data.postal_code = gate.postal;
  }
  return null;
}

export function sampleObservability(headers = {}, body = {}) {
  const referrer = body?.document_referrer ?? body?.documentReferrer;
  return {
    document_referrer: cleanObservability(referrer, OBSERVABILITY_LIMITS.document_referrer),
    referer: cleanObservability(headers?.referer, OBSERVABILITY_LIMITS.referer),
    user_agent: cleanObservability(headers?.['user-agent'], OBSERVABILITY_LIMITS.user_agent),
    vercel_ip_region: cleanObservability(headers?.['x-vercel-ip-country-region'], OBSERVABILITY_LIMITS.vercel_ip_region, true),
    vercel_ip_city: cleanObservability(headers?.['x-vercel-ip-city'], OBSERVABILITY_LIMITS.vercel_ip_city, true),
  };
}

function logOutOfStateSample(req, check) {
  const observed = sampleObservability(req.headers, req.body);
  const entry = {
    event: OUT_OF_STATE_EVENT,
    submitted_state: stateForLog(check.submittedState),
    submitted_zip: parseSamplePostal(check.submittedPostal).zip5,
    document_referrer: observed.document_referrer,
    referer: observed.referer,
    user_agent: observed.user_agent,
    'x-vercel-ip-country-region': observed.vercel_ip_region,
    'x-vercel-ip-city': observed.vercel_ip_city,
    abuse_key: computeSampleAbuseKey(req.headers),
    timestamp: new Date().toISOString(),
  };
  console.log(JSON.stringify(entry));
}

export function validateSampleRequest(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: 'Please complete the form.' };
  if (JSON.stringify(body).length > 12000) return { error: 'Your request is too long.' };
  if (body.website) return { honeypot: true };
  const fields = ['name','email','phone','company','customer_type','address','address2','city','state','postal_code','country','volume','project','product','request_id','campaign'];
  const data = Object.fromEntries(fields.map(k => [k, typeof body[k] === 'string' ? body[k].trim() : '']));
  for (const [k, v] of Object.entries(data)) if (v.length > (k === 'project' ? 2000 : 200)) return { error: 'Please shorten the ' + k.replaceAll('_', ' ') + ' field.' };
  data.email = data.email.toLowerCase();
  const feedback = body.kind === 'feedback';
  // Sample shipments require an Arizona address. Feedback has no mailing
  // address unless the caller includes one, and a non-Arizona value is refused.
  const arizona = (!feedback || data.state || data.postal_code) ? applyArizonaGate(data) : null;
  if (arizona) return arizona;
  if (!data.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) || data.phone.replace(/\D/g, '').length < 7) return { error: 'Enter your name, a valid email, and phone number.' };
  if (!PRODUCTS.includes(data.product)) return { error: 'Choose a product or “Help me choose.”' };
  if (!/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(data.request_id)) return { error: 'Please refresh the page and try again.' };
  if (body.consent !== true) return { error: 'Please acknowledge the sample program terms.' };
  if (!feedback && ['address','city','state','postal_code','country','customer_type','volume'].some(k => !data[k])) return { error: 'Complete your mailing address and project details.' };
  if (feedback && !data.project) return { error: 'Please tell us how your trial went.' };
  return { data, feedback };
}

export async function handleSampleRequest(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Use the sample request form.' }); }
  const check = validateSampleRequest(req.body);
  if (check.honeypot) return res.json({ success: true });
  if (check.outOfState) {
    logOutOfStateSample(req, check);
    return res.status(400).json({ error: check.error });
  }
  if (check.error) return res.status(400).json({ error: check.error });
  const { data, feedback } = check;
  const source = feedback ? 'osw_sample_feedback' : 'osw_sample_program';
  const headers = req.headers || {};
  const ip = clientIp(headers);
  const abuseKey = crypto.createHmac('sha256', process.env.JWT_SECRET).update(ip).digest('hex');
  const { default: pg } = await import('pg');
  const db = new pg.Client({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false }, connectionTimeoutMillis: 5000, statement_timeout: 10000 });
  try {
    await db.connect(); await db.query('BEGIN');
    // Serialize requests across server instances, without a new database table.
    await db.query('SELECT pg_advisory_xact_lock(hashtext($1))', ['sample-ip:' + abuseKey]);
    await db.query('SELECT pg_advisory_xact_lock(hashtext($1))', ['sample-email:' + data.email]);
    // Growers can request multiple products on the same day. Deduplicate retries
    // by request ID and repeated applications by product within the daily window.
    const prior = await db.query(`
      SELECT id FROM sp_leads WHERE source=$1 AND lower(email)=$2
        AND (source_data->>'request_id'=$3 OR
          (source_data->>'product'=$4 AND created_at > now()-interval '24 hours'))
      LIMIT 1`, [source, data.email, data.request_id, data.product]);
    if (prior.rows.length) { await db.query('COMMIT'); return res.json({ success: true }); }
    const rate = await db.query("SELECT count(*)::int n FROM sp_leads WHERE source IN ('osw_sample_program','osw_sample_feedback') AND source_data->>'abuse_key'=$1 AND created_at>now()-interval '1 hour'", [abuseKey]);
    if (rate.rows[0].n >= 8) { await db.query('ROLLBACK'); return res.status(429).json({ error: 'Please try again later, or call (623) 263-3386.' }); }
    const address = [data.address, data.address2, [data.city, data.state, data.postal_code].filter(Boolean).join(', '), data.country].filter(Boolean).join('\n');
    const message = [`${feedback ? 'SAMPLE FEEDBACK' : 'FREE SAMPLE REQUEST'} — team review required`, `Product: ${data.product}`, `Customer type: ${data.customer_type}`, `Typical volume: ${data.volume}`, `Phone: ${data.phone}`, `Mailing address:\n${address}`, `Project / feedback: ${data.project}`, 'Sample quantity, availability and shipping/delivery costs must be confirmed before fulfillment.'].join('\n\n');
    const observed = sampleObservability(headers, req.body);
    const sourceData = {
      ...data,
      ...observed,
      // Header names are kept beside the stored field names so a lead review
      // can see the Vercel geo values without translating the keys.
      'x-vercel-ip-country-region': observed.vercel_ip_region,
      'x-vercel-ip-city': observed.vercel_ip_city,
      abuse_key: abuseKey,
      brand_id: 'organic_soil_wholesale',
      program: 'sample-program-2026-11',
      consent: true,
      consent_version: '2026-11-11',
      fulfillment_status: 'needs_review',
      kind: feedback ? 'feedback' : 'request',
    };
    await db.query("INSERT INTO sp_leads (full_name,company,email,phone,message,source,source_url,source_data,status) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'available')", [data.name, data.company, data.email, data.phone, message, source, 'https://organicsoilwholesale.com/' + (feedback ? 'sample-feedback' : 'free-sample'), JSON.stringify(sourceData)]);
    await db.query('COMMIT');
    try { await sampleAlerts.deliver({ source, requestId: data.request_id }); }
    catch (err) { console.error('sample_program_alert_failed', err?.code || 'alert_error'); }
    return res.status(201).json({ success: true });
  } catch (e) { await db.query('ROLLBACK').catch(() => {}); console.error('sample_program_save_failed', e.code || 'database_error'); return res.status(503).json({ error: 'We could not save your request. Please try again or call (623) 263-3386.' }); }
  finally { await db.end().catch(() => {}); }
}
