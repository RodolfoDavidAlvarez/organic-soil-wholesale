import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  EVENT_STAFF_TEAM,
  STAFF_EVENT_SIGNUP_SUBJECT,
  buildEventStaffNotification,
  getEventStaffRecipients,
} from '../shared/eventStaffNotifications.js';
import { submitEventSignup, validateEventSignup } from '../shared/sswEventRegistrations.js';
import { EVENTS_HUB_KEYS, listEventsHub } from '../shared/sswEventCatalog.js';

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
      const state = { filters: {}, payload: null, op: 'select', inFilter: null };
      const matches = () => rows.filter((row) => {
        if (state.filters.event_key && row.event_key !== state.filters.event_key) return false;
        if (state.filters.email_normalized && row.email_normalized !== state.filters.email_normalized) return false;
        if (state.filters.status && row.status !== state.filters.status) return false;
        if (state.filters.id && row.id !== state.filters.id) return false;
        if (state.inFilter && !state.inFilter.vals.includes(row[state.inFilter.col])) return false;
        return true;
      });
      const api = {
        select() { return api; },
        eq(col, val) { state.filters[col] = val; return api; },
        in(col, vals) { state.inFilter = { col, vals }; return api; },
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
              created_at: new Date().toISOString(),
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
        then(resolve) {
          if (state.op === 'update') {
            const updated = matches().map((row) => Object.assign(row, state.payload));
            resolve({ data: updated, error: null });
            return;
          }
          resolve({ data: matches(), error: null });
        },
      };
      return api;
    },
  };
}

const valid = {
  name: 'Riley Chen',
  email: 'Riley@Example.com',
  phone: '6232633386',
  eventKey: 'valentines-plant-exchange-2027-02-13',
  customerType: 'plant-enthusiast-other',
  zipCode: '85009',
  heardAbout: 'instagram',
  gardeningFocus: 'indoor-plants',
  eventUpdatesConsent: true,
  marketingConsent: true,
};

test('event staff recipients are the five-person SSW team', () => {
  assert.deepEqual(
    getEventStaffRecipients().map((person) => person.email),
    [
      'ralvarez@soilseedandwater.com',
      'vanessa@soilseedandwater.com',
      'sabrina@soilseedandwater.com',
      'gperez@soilseedandwater.com',
      'astrid@soilseedandwater.com',
    ],
  );
  assert.equal(EVENT_STAFF_TEAM.length, 5);
});

test('staff notification includes guest, session, intake, and marketing status', () => {
  const message = buildEventStaffNotification({
    registration: {
      full_name: 'Riley Chen',
      email: 'riley@example.com',
      phone: '6232633386',
      event_name: 'Plant Bingo Night · Session 1',
      event_key: 'plant-bingo-2027-01-23',
      session_key: 'session-1',
      customer_type: 'home-gardener',
      zip_code: '85012',
      heard_about: 'facebook',
      gardening_focus: 'veggies-raised-beds',
      marketing_consent: false,
    },
  });
  assert.equal(message.subject, STAFF_EVENT_SIGNUP_SUBJECT);
  assert.match(message.html, /Riley Chen/);
  assert.match(message.html, /riley@example.com/);
  assert.match(message.html, /6232633386/);
  assert.match(message.html, /Session 1/);
  assert.match(message.html, /Home Gardener/);
  assert.match(message.html, /85012/);
  assert.match(message.html, /event reminders only/);
});

test('events hub lists the six 2027 events and Plant Bingo points at /plant-bingo', () => {
  const events = listEventsHub();
  assert.equal(events.length, 6);
  assert.deepEqual(events.map((event) => event.key), [...EVENTS_HUB_KEYS]);
  assert.equal(events.find((event) => event.key === 'plant-bingo-2027-01-23')?.href, '/plant-bingo');
  const app = readFileSync('client/src/App.tsx', 'utf8');
  const header = readFileSync('client/src/components/layout/Header.tsx', 'utf8');
  assert.match(app, /path="\/events"/);
  assert.match(app, /path="\/events\/:slug"/);
  assert.match(header, /path: "\/events"/);
});

test('generic event signup stores intake fields and notifies the full team', async () => {
  const db = createDb();
  const sent = [];
  const resend = {
    emails: {
      send: async (payload) => {
        sent.push(payload);
        return { data: { id: `email-${sent.length}` } };
      },
    },
  };
  assert.equal(validateEventSignup({ ...valid, zipCode: '' }).ok, false);
  const result = await submitEventSignup({
    db,
    input: valid,
    resend,
    recipients: getEventStaffRecipients(),
  });
  assert.equal(result.ok, true);
  assert.equal(result.created, true);
  assert.equal(db.rows[0].zip_code, '85009');
  assert.equal(db.rows[0].customer_type, 'plant-enthusiast-other');
  assert.equal(db.rows[0].marketing_consent, true);
  assert.equal(sent.length, 5);
  assert.deepEqual(sent.map((item) => item.to).sort(), getEventStaffRecipients().map((person) => person.email).sort());
  assert.equal(sent.every((item) => item.subject === STAFF_EVENT_SIGNUP_SUBJECT), true);
});
