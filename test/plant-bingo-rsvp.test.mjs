import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PLANT_BINGO_EVENT,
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
  assert.match(first.registration.source, /s:facebook/);
  assert.match(first.registration.attribution, /utm_campaign/);
  assert.equal(second.created, false);
  assert.equal(second.alreadyRegistered, true);
  assert.equal(second.message, "You're already on the list!");
  assert.equal(db.rows.length, 1);
});

test('RSVP stays open and every valid registration is saved as confirmed', async () => {
  const db = createDb();
  for (let index = 0; index < 60; index += 1) {
    const result = await submitPlantBingoRegistration({
      db,
      input: { ...valid, email: `guest${index}@example.com` },
      resend: null,
      recipients: [],
    });
    assert.equal(result.ok, true);
    assert.equal(result.registration.status, 'confirmed');
  }
  assert.equal(db.rows.length, 60);
  assert.equal(db.rows.every((row) => row.status === 'confirmed'), true);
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
