import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PLANT_BINGO_APPLE_MAPS_PIN,
  PLANT_BINGO_EVENT,
  PLANT_BINGO_GOOGLE_MAPS_PIN,
  buildPlantBingoGuestEmail,
  compactPlantBingoSource,
  submitPlantBingoRegistration,
  validatePlantBingoRegistration,
} from '../shared/plantBingoEvent.js';

function createDb() {
  const rows = [];
  return {
    rows,
    from(table) {
      if (table === 'sp_customers') {
        return {
          select() { return this; },
          ilike() { return this; },
          maybeSingle: async () => ({ data: null, error: null }),
        };
      }
      if (table !== 'sp_event_registrations') throw new Error(`unexpected table ${table}`);
      const state = { filters: {}, payload: null, op: 'select', inFilter: null, head: false };
      const matches = () => rows.filter((row) => {
        if (state.filters.event_key && row.event_key !== state.filters.event_key) return false;
        if (state.filters.email_normalized && row.email_normalized !== state.filters.email_normalized) return false;
        if (state.filters.status && row.status !== state.filters.status) return false;
        if (state.filters.id && row.id !== state.filters.id) return false;
        if (state.inFilter && !state.inFilter.vals.includes(row[state.inFilter.col])) return false;
        return true;
      });
      const api = {
        select(_cols, options) {
          state.head = Boolean(options?.head);
          return api;
        },
        eq(col, val) { state.filters[col] = val; return api; },
        in(col, vals) { state.inFilter = { col, vals }; return api; },
        order() { return api; },
        insert(row) { state.op = 'insert'; state.payload = row; return api; },
        update(row) { state.op = 'update'; state.payload = row; return api; },
        maybeSingle: async () => {
          if (state.op === 'update') {
            const match = matches()[0];
            if (!match) return { data: null, error: null };
            Object.assign(match, state.payload);
            return { data: { ...match }, error: null };
          }
          const match = matches()[0];
          return { data: match ? { ...match } : null, error: null };
        },
        single: async () => {
          if (state.op === 'insert') {
            const duplicate = rows.find((row) => (
              row.event_key === state.payload.event_key
              && row.email_normalized === state.payload.email_normalized
            ));
            if (duplicate) return { data: null, error: { code: '23505', message: 'duplicate key value' } };
            const saved = {
              id: `reg-${rows.length + 1}`,
              created_at: new Date(Date.now() + rows.length).toISOString(),
              ...state.payload,
            };
            rows.push(saved);
            return { data: { ...saved }, error: null };
          }
          const match = matches()[0];
          if (state.op === 'update' && match) {
            Object.assign(match, state.payload);
            return { data: { ...match }, error: null };
          }
          return { data: match ? { ...match } : null, error: match ? null : { message: 'not found' } };
        },
        then(resolve, reject) {
          if (state.head) {
            resolve({ count: matches().length, error: null });
            return;
          }
          if (state.op === 'update') {
            const updated = matches().map((row) => Object.assign(row, state.payload));
            resolve({ data: updated, error: null, count: updated.length });
            return;
          }
          resolve({
            data: matches().sort((a, b) => String(a.created_at).localeCompare(String(b.created_at))),
            error: null,
          });
        },
      };
      return api;
    },
  };
}

const valid = {
  name: 'Jordan Lee',
  email: 'Jordan@Example.com',
  phone: '(623) 263-3386',
  eventUpdatesConsent: true,
  customerType: 'home-gardener',
  zipCode: '85012',
  sessionKey: 'session-2',
  source: 'plant-bingo-rsvp',
  utm_source: 'facebook',
  utm_medium: 'paid',
  utm_campaign: 'plant-bingo-jan',
  utm_content: 'carousel',
  utm_term: 'bingo',
};

test('validation rejects incomplete Plant Bingo RSVPs', () => {
  assert.equal(validatePlantBingoRegistration({ ...valid, name: 'A' }).ok, false);
  assert.equal(validatePlantBingoRegistration({ ...valid, email: 'not-an-email' }).ok, false);
  assert.equal(validatePlantBingoRegistration({ ...valid, phone: '123' }).ok, false);
  assert.equal(validatePlantBingoRegistration({ ...valid, eventUpdatesConsent: false }).ok, false);
  assert.equal(validatePlantBingoRegistration({ ...valid, selectedEventKeys: [] }).ok, false);
  assert.equal(validatePlantBingoRegistration({ ...valid, sessionKey: '' }).ok, false);
  assert.equal(validatePlantBingoRegistration({ ...valid, customerType: '' }).ok, false);
  assert.equal(validatePlantBingoRegistration({ ...valid, zipCode: '850' }).ok, false);
  assert.equal(validatePlantBingoRegistration({ ...valid, website: 'https://spam.example' }).bot, true);
  const ok = validatePlantBingoRegistration(valid);
  assert.equal(ok.ok, true);
  assert.equal(ok.registration.email, 'jordan@example.com');
  assert.match(ok.registration.source, /s:facebook/);
  assert.match(ok.registration.attributionJson, /utm_campaign/);
});

test('a new RSVP is confirmed and a duplicate email is friendly', async () => {
  const db = createDb();
  const first = await submitPlantBingoRegistration({ db, input: valid, resend: null, recipients: [] });
  const second = await submitPlantBingoRegistration({ db, input: valid, resend: null, recipients: [] });
  assert.equal(first.created, true);
  assert.equal(first.registration.status, 'confirmed');
  assert.equal(first.registration.event_key, PLANT_BINGO_EVENT.key);
  assert.equal(first.registration.event_starts_at, '2027-01-23T17:00:00-07:00');
  assert.equal(first.registration.session_key, 'session-2');
  assert.equal(first.registration.zip_code, '85012');
  assert.equal(first.registration.customer_type, 'home-gardener');
  assert.match(first.registration.source, /s:facebook/);
  assert.match(first.registration.attribution, /utm_campaign/);
  assert.equal(second.created, false);
  assert.equal(second.alreadyRegistered, true);
  assert.equal(second.message, "You're already on the list!");
  assert.equal(db.rows.length, 1);
});

test('each Plant Bingo session accepts 50 guests and then stops overbooking', async () => {
  const db = createDb();
  for (let index = 0; index < 50; index += 1) {
    const result = await submitPlantBingoRegistration({
      db,
      input: { ...valid, email: `guest${index}@example.com`, sessionKey: 'session-1' },
      resend: null,
      recipients: [],
    });
    assert.equal(result.ok, true);
    assert.equal(result.registration.status, 'confirmed');
    assert.equal(result.registration.session_key, 'session-1');
  }
  const blocked = await submitPlantBingoRegistration({
    db,
    input: { ...valid, email: 'overflow@example.com', sessionKey: 'session-1' },
    resend: null,
    recipients: [],
  });
  assert.equal(blocked.ok, false);
  assert.equal(blocked.status, 409);
  const otherSession = await submitPlantBingoRegistration({
    db,
    input: { ...valid, email: 'overflow@example.com', sessionKey: 'session-2' },
    resend: null,
    recipients: [],
  });
  assert.equal(otherSession.ok, true);
  assert.equal(db.rows.filter((row) => row.session_key === 'session-1').length, 50);
});

test('existing Plant Bingo rows without a session count toward Session 2', async () => {
  const db = createDb();
  db.rows.push({
    id: 'legacy-1',
    event_key: PLANT_BINGO_EVENT.key,
    email_normalized: 'legacy@example.com',
    status: 'confirmed',
    created_at: new Date().toISOString(),
  });
  const { getPlantBingoStatus } = await import('../shared/plantBingoEvent.js');
  const status = await getPlantBingoStatus(db);
  const session2 = status.sessions.find((session) => session.key === 'session-2');
  const session1 = status.sessions.find((session) => session.key === 'session-1');
  assert.equal(session2.confirmed, 1);
  assert.equal(session2.remaining, 49);
  assert.equal(session1.remaining, 50);
});

test('multi-event RSVP saves one confirmed row per selected event', async () => {
  const db = createDb();
  const result = await submitPlantBingoRegistration({
    db,
    input: {
      ...valid,
      selectedEventKeys: [
        'plant-bingo-2027-01-23',
        'spring-soil-garden-class-2027-02-06',
        'garden-class-2-2027-04-24',
        'fall-planting-garden-class-2027-09-18',
        'garden-live-2027',
      ],
    },
    resend: null,
    recipients: [],
  });
  assert.equal(result.created, true);
  assert.equal(db.rows.length, 5);
  assert.deepEqual(
    db.rows.map((row) => row.event_key).sort(),
    [
      'fall-planting-garden-class-2027-09-18',
      'garden-class-2-2027-04-24',
      'garden-live-2027',
      'plant-bingo-2027-01-23',
      'spring-soil-garden-class-2027-02-06',
    ],
  );
  assert.equal(db.rows.every((row) => row.status === 'confirmed'), true);
  assert.equal(result.selectedEvents.length, 5);

  const again = await submitPlantBingoRegistration({
    db,
    input: {
      ...valid,
      selectedEventKeys: [
        'plant-bingo-2027-01-23',
        'spring-soil-garden-class-2027-02-06',
      ],
    },
    resend: null,
    recipients: [],
  });
  assert.equal(again.alreadyRegistered, true);
  assert.equal(db.rows.length, 5);
});

test('Garden Class #1 opt-in is stored as its own event row and a standalone class interest reuses the roster', async () => {
  const db = createDb();
  const rsvp = await submitPlantBingoRegistration({
    db,
    input: { ...valid, gardenClassInterest: true },
    resend: null,
    recipients: [],
  });
  assert.equal(rsvp.registrations.length, 2);
  assert.equal(db.rows.some((row) => row.event_key === 'plant-bingo-2027-01-23'), true);
  assert.equal(db.rows.some((row) => row.event_key === 'spring-soil-garden-class-2027-02-06'), true);
  const interest = await submitPlantBingoRegistration({
    db,
    input: { ...valid, email: 'elise-fan@example.com', kind: 'class-interest', gardenClassInterest: true },
    resend: null,
    recipients: [],
  });
  assert.equal(interest.classInterest, true);
  assert.equal(interest.registration.event_key, 'spring-soil-garden-class-2027-02-06');
  const again = await submitPlantBingoRegistration({
    db,
    input: { ...valid, email: 'elise-fan@example.com', kind: 'class-interest' },
    resend: null,
    recipients: [],
  });
  assert.equal(again.alreadyRegistered, true);
});

test('Plant Bingo guest confirmation sends from the events mailbox with info reply-to', async () => {
  const db = createDb();
  const sent = [];
  const result = await submitPlantBingoRegistration({
    db,
    input: valid,
    recipients: [],
    resend: {
      emails: {
        send: async (payload) => {
          sent.push(payload);
          return { data: { id: `email-${sent.length}` } };
        },
      },
    },
  });
  assert.equal(result.ok, true);
  assert.equal(result.created, true);
  const guest = sent.find((payload) => Array.isArray(payload.to) && payload.to[0] === 'jordan@example.com');
  assert.ok(guest, 'guest confirmation email was sent');
  assert.equal(guest.from, 'Soil Seed & Water <events@mail.organicsoilwholesale.com>');
  assert.equal(guest.replyTo, 'info@soilseedandwater.com');
  assert.match(guest.html, /ssw-logo-white-v1\.png/);
  assert.match(guest.html, /osw-logo-white-v1\.png/);
  assert.match(guest.html, /Session 2 · 5:00 PM – 8:00 PM \(Phoenix\)/);
  assert.match(guest.html, /arrive right around <strong>5:00 PM<\/strong>/);
  assert.match(guest.html, /tel:\+16232633386/);
  assert.match(guest.text, /Session: Session 2 · 5:00 PM – 8:00 PM \(Phoenix\)/);
});

test('Plant Bingo confirmation email matches the approved template for each session and extra events', () => {
  const session1 = buildPlantBingoGuestEmail({
    registration: { full_name: 'Jordan Lee', session_key: 'session-1', event_key: PLANT_BINGO_EVENT.key },
    selectedEvents: [
      { key: PLANT_BINGO_EVENT.key, name: 'Plant Bingo Night', whenLabel: 'Saturday, January 23, 2027' },
      { key: 'spring-soil-garden-class-2027-02-06', name: 'Garden Class #1: Soil Health & Spring Prep', whenLabel: 'Saturday, February 6, 2027' },
    ],
  });
  assert.match(session1.html, /Hi Jordan,/);
  assert.match(session1.html, /Saturday, January 23, 2027/);
  assert.match(session1.html, /Session 1 · 2:00 PM – 5:00 PM \(Phoenix\)/);
  assert.match(session1.html, /arrive right around <strong>2:00 PM<\/strong>/);
  assert.match(session1.html, /Nurturing Nature Storefront/);
  assert.match(session1.html, /4750 N Central Ave, Suite 100, Phoenix, AZ/);
  assert.match(session1.html, /Free with this RSVP · First 3 bingo cards included/);
  assert.match(session1.html, /Also on your RSVP/);
  assert.match(session1.html, /Garden Class #1: Soil Health &amp; Spring Prep/);
  assert.match(session1.html, /Saturday, February 6, 2027/);
  assert.match(session1.html, /ssw-logo-white-v1\.png/);
  assert.match(session1.html, /osw-logo-white-v1\.png/);
  assert.match(session1.html, /variegated-monstera-main-prize-v1\.jpg/);
  assert.match(session1.html, /pink-variegated-philodendron-v1\.jpg/);
  assert.match(session1.html, /dark-alocasia-v1\.jpg/);
  assert.equal(session1.html.includes(PLANT_BINGO_GOOGLE_MAPS_PIN), true);
  assert.equal(session1.html.includes(PLANT_BINGO_APPLE_MAPS_PIN), true);
  assert.match(session1.html, /href="tel:\+16232633386"/);
  assert.match(session1.html, /\(623\) 263-3386/);
  assert.match(session1.html, /high-quality vermicompost/);
  assert.match(session1.text, /Hi Jordan,/);
  assert.match(session1.text, /Session: Session 1 · 2:00 PM – 5:00 PM \(Phoenix\)/);
  assert.match(session1.text, /arrive right around 2:00 PM/);
  assert.match(session1.text, /Garden Class #1: Soil Health & Spring Prep/);
  assert.match(session1.text, /Google Maps: https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=33\.5069735,-112\.0740950/);
  assert.match(session1.text, /Apple Maps: https:\/\/maps\.apple\.com\/\?ll=33\.5069735,-112\.0740950&q=Nurturing\+Nature\+Storefront/);
  assert.match(session1.text, /Questions\? Call \(623\) 263-3386/);

  const escaped = buildPlantBingoGuestEmail({
    registration: { full_name: '<script>alert(1)</script> Lee', session_key: 'session-2' },
  });
  assert.match(escaped.html, /Hi &lt;script&gt;alert\(1\)&lt;\/script&gt;,/);
  assert.doesNotMatch(escaped.html, /<script>alert\(1\)<\/script>/);
  assert.match(escaped.html, /Session 2 · 5:00 PM – 8:00 PM \(Phoenix\)/);
  assert.doesNotMatch(escaped.html, /Also on your RSVP/);
});

test('UTM values are compacted into the existing source column', () => {
  const source = compactPlantBingoSource('plant-bingo-rsvp', {
    utm_source: 'facebook',
    utm_medium: 'paid',
    utm_campaign: 'plant-bingo-jan',
    utm_content: 'carousel',
    utm_term: 'bingo',
  });
  assert.ok(source.length <= 120);
  assert.match(source, /utm|s:facebook|m:paid|c:plant-bingo-jan/);
});
