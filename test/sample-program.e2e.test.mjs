// node --test test/sample-program.e2e.test.mjs
// Optional: with Playwright on NODE_PATH and the local design server running,
// OSW_SAMPLE_PREVIEW=http://127.0.0.1:5197 node --test test/sample-program.e2e.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { load } from 'cheerio';
import pg from 'pg';
import { createHmac } from 'node:crypto';
import { handleSampleRequest, PRODUCTS, sampleAlerts } from '../shared/sampleProgram.js';

const base = {
  kind: 'request', request_id: crypto.randomUUID(), consent: true,
  name: 'Sample Form QA', phone: '6235550140', email: 'Sample@Example.com',
  product: 'Mikey’s Worm Poop', volume: 'Pallets', customer_type: 'Farmer / grower',
  address: '10 Test St', city: 'Phoenix', state: 'AZ', postal_code: '85009', country: 'US',
  campaign: 'mikeys-worm-poop-bulk',
};

// Invoke the real handler. Only the database is replaced, including the lock,
// retry, daily deduplication, rate limit and transaction boundary.
function harness(t) {
  const rows = [];
  const originalSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = 'test-only';
  t.after(() => {
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
  });
  const db = { rows, failOnce: false, rolledBack: 0 };
  let opened = 0;
  class FakeClient {
    constructor() { opened += 1; }
    async connect() {}
    async end() {}
    async query(sql, args) {
      const statement = sql.trim();
      if (/^(BEGIN|SELECT pg_advisory)/.test(statement)) return;
      if (statement === 'ROLLBACK') { db.rolledBack++; return; }
      if (statement === 'COMMIT') { if (this.pending) rows.push(this.pending); return; }
      if (/^SELECT id/.test(statement)) {
        const [source, email, id, product] = args;
        assert.match(statement, /source_data->>'product'=\$4/);
        return {rows: rows.filter(r => r.source === source && r.email === email &&
          (r.data.request_id === id || r.data.product === product))};
      }
      if (/^SELECT count/.test(statement)) return {rows: [{n: rows.length}]};
      if (/^INSERT INTO sp_leads/.test(statement)) {
        if (db.failOnce) { db.failOnce = false; throw Object.assign(new Error(), {code:'mock_failure'}); }
        this.pending = {email:args[2], source:args[5], data:JSON.parse(args[7])};
        return;
      }
      assert.fail('Unexpected sample query');
    }
  }
  const originalClient = pg.Client;
  pg.Client = FakeClient;
  t.after(() => { pg.Client = originalClient; });
  async function submit(body, headers = {}) {
    const res = {
      statusCode:200, headers:{},
      setHeader(k,v) { this.headers[k] = v; },
      status(code) { this.statusCode = code; return this; },
      json(value) { this.body = value; return this; },
    };
    await handleSampleRequest({method:'POST', body, headers}, res);
    assert.equal(res.headers['Cache-Control'], 'no-store');
    return res;
  }
  return {db, submit, opened: () => opened};
}

test('request and feedback pages use the same product options as the API', () => {
  for (const name of ['free-sample','sample-feedback']) {
    const $ = load(readFileSync('client/public/'+name+'.html','utf8'));
    assert.equal($('form').attr('method'), 'post');
    assert.equal($('[name=consent]').is('[required]:not([checked])'), true);
    assert.deepEqual($('[name=product] option').map((_,o)=>$(o).text()).get().slice(1),PRODUCTS);
    assert.equal($('script[src="/sample-program/form.js"]').length,1);
    if (name==='free-sample') {
      assert.equal($('form#request').length,1);
      assert.equal($('meta[name="robots"]').attr('content'), 'noindex, nofollow');
      assert.equal($('[name=state]').val(), 'AZ');
      assert.equal($('[name=state] option').length, 1);
      assert.match($('#az-only').text(), /Samples are currently available for Arizona addresses only\./);
      assert.equal($('[name=country]').val(), 'United States');
      for (const volume of ['Pallets','Totes','Bulk / truckloads']) assert.ok($('[name=volume]').text().includes(volume));
    }
  }
});

test('server handles retries, records distinct products and separates feedback',async t=>{
  const {db,submit}=harness(t);
  assert.equal((await submit({...base,consent:false})).statusCode,400);
  assert.equal(db.rows.length,0);
  db.failOnce=true;
  assert.equal((await submit(base)).statusCode,503);
  assert.equal(db.rolledBack,1);
  assert.equal(db.rows.length,0);
  assert.equal((await submit(base)).statusCode,201);
  assert.equal((await submit(base)).statusCode,200);
  assert.equal((await submit({...base,request_id:crypto.randomUUID()})).statusCode,200);
  assert.equal(db.rows.length,1);
  assert.equal(db.rows[0].email,'sample@example.com');
  assert.equal(db.rows[0].source,'osw_sample_program');
  assert.equal(db.rows[0].data.campaign,base.campaign);
  assert.equal(db.rows[0].data.state,'AZ');
  assert.equal(db.rows[0].data.document_referrer, null);
  assert.equal(db.rows[0].data.referer, null);
  assert.equal(db.rows[0].data.user_agent, null);
  assert.equal(db.rows[0].data.vercel_ip_region, null);
  assert.equal(db.rows[0].data.vercel_ip_city, null);
  assert.equal(db.rows[0].data['x-vercel-ip-country-region'], null);
  assert.equal(db.rows[0].data['x-vercel-ip-city'], null);
  assert.equal(db.rows[0].data.fulfillment_status,'needs_review');
  assert.equal((await submit({...base,request_id:crypto.randomUUID(),product:'Simon’s Gold'})).statusCode,201);
  assert.equal((await submit({...base,kind:'feedback',address:'',project:'Trial notes'})).statusCode,201);
  assert.equal(db.rows.length,3);
  assert.equal(db.rows[2].source,'osw_sample_feedback');
  for(let i=0;i<5;i++) assert.equal((await submit({...base,email:'other'+i+'@example.com'})).statusCode,201);
  assert.equal((await submit({...base,email:'another@example.com'})).statusCode,429);
  assert.equal(db.rows.length,8);
});

const ARIZONA_ONLY = 'Samples are currently available for Arizona addresses only.';
const observedHeaders = {
  referer: 'https://out-of-state.example/coupon',
  'user-agent': 'SampleTest/1.0',
  'x-vercel-ip-country-region': 'CA',
  'x-vercel-ip-city': 'Los%20Angeles',
  'x-forwarded-for': '198.51.100.20',
};

function watchAlerts(t) {
  let alerts = 0;
  const original = sampleAlerts.deliver;
  sampleAlerts.deliver = async () => { alerts += 1; };
  t.after(() => { sampleAlerts.deliver = original; });
  return () => alerts;
}

test('arizona requests store referrer and geo and can alert only after save', async t => {
  const {db, submit} = harness(t);
  const alerts = watchAlerts(t);
  const headers = {
    referer: 'https://organicsoilwholesale.com/products',
    'user-agent': 'Mozilla/5.0 ArizonaTest',
    'x-vercel-ip-country-region': 'AZ',
    'x-vercel-ip-city': 'Cave%20Creek',
    'x-vercel-forwarded-for': '203.0.113.50, 10.0.0.1',
  };
  const accepted = [
    ['AZ', '85001'],
    ['Arizona', '85251'],
    ['az', '86556'],
    ['Arizona', '85004-1234'],
  ];
  for (const [state, postal] of accepted) {
    const res = await submit({
      ...base,
      state,
      postal_code: postal,
      email: `zip${postal.replace(/\W/g, '')}@example.com`,
      request_id: crypto.randomUUID(),
      document_referrer: 'https://maps.example/phoenix',
    }, headers);
    assert.equal(res.statusCode, 201, postal);
  }
  assert.equal(db.rows.length, 4);
  assert.equal(alerts(), 4);
  for (const row of db.rows) {
    assert.equal(row.source, 'osw_sample_program');
    assert.equal(row.data.state, 'AZ');
    assert.equal(row.data.document_referrer, 'https://maps.example/phoenix');
    assert.equal(row.data.referer, headers.referer);
    assert.equal(row.data.user_agent, headers['user-agent']);
    assert.equal(row.data.vercel_ip_region, 'AZ');
    assert.equal(row.data.vercel_ip_city, 'Cave Creek');
    assert.equal(row.data['x-vercel-ip-country-region'], 'AZ');
    assert.equal(row.data['x-vercel-ip-city'], 'Cave Creek');
    assert.match(row.data.abuse_key, /^[a-f0-9]{64}$/);
  }
  assert.equal(db.rows[0].data.postal_code, '85001');
  assert.equal(db.rows[1].data.postal_code, '85251');
  assert.equal(db.rows[2].data.postal_code, '86556');
  assert.equal(db.rows[3].data.postal_code, '85004-1234');
  const camel = await submit({
    ...base,
    email: 'camel@example.com',
    request_id: crypto.randomUUID(),
    documentReferrer: 'https://camel.example/ref',
  }, headers);
  assert.equal(camel.statusCode, 201);
  assert.equal(db.rows.at(-1).data.document_referrer, 'https://camel.example/ref');
  assert.equal(alerts(), 5);
  const longRef = 'https://ref.example/' + 'a'.repeat(1100);
  const capped = await submit({
    ...base,
    email: 'long-referrer@example.com',
    request_id: crypto.randomUUID(),
    document_referrer: longRef,
  }, headers);
  assert.equal(capped.statusCode, 201);
  assert.equal(db.rows.at(-1).data.document_referrer, longRef.slice(0, 1024));
});

test('non-arizona sample requests are rejected with no save and no alerts', async t => {
  const {db, submit, opened} = harness(t);
  const alerts = watchAlerts(t);
  const logs = [];
  const fetches = [];
  const originalLog = console.log;
  const originalFetch = globalThis.fetch;
  console.log = (...args) => { logs.push(args); };
  globalThis.fetch = async (...args) => { fetches.push(args); throw new Error('unexpected fetch'); };
  t.after(() => { console.log = originalLog; globalThis.fetch = originalFetch; });
  const cases = [
    {state:'CA', postal_code:'90210', submitted_state:'CA', submitted_zip:'90210'},
    {state:'TX', postal_code:'73301', submitted_state:'TX', submitted_zip:'73301'},
    {state:'OH', postal_code:'43004', submitted_state:'OH', submitted_zip:'43004'},
    {state:'California', postal_code:'85001', submitted_state:'California', submitted_zip:'85001'},
    {state:'AZ', postal_code:'90210', submitted_state:'AZ', submitted_zip:'90210'},
    {state:'AZ', postal_code:'84999', submitted_state:'AZ', submitted_zip:'84999'},
    {state:'AZ', postal_code:'86557', submitted_state:'AZ', submitted_zip:'86557'},
    {state:'OH', postal_code:'', submitted_state:'OH', submitted_zip:null},
    {state:'TX', postal_code:'abcde', submitted_state:'TX', submitted_zip:null},
    {state:'AZ', postal_code:'90210-1234', submitted_state:'AZ', submitted_zip:'90210'},
  ];
  for (const item of cases) {
    const body = {
      ...base,
      state: item.state,
      postal_code: item.postal_code,
      email: `${item.submitted_state}-${item.postal_code || 'none'}@example.com`,
      document_referrer: 'https://deal.example/free-soil',
    };
    const before = logs.length;
    const res = await submit(body, observedHeaders);
    assert.equal(res.statusCode, 400, item.state + item.postal_code);
    assert.deepEqual(res.body, {error: ARIZONA_ONLY});
    assert.equal(logs.length, before + 1);
    assert.equal(logs.at(-1).length, 1);
    const line = logs.at(-1)[0];
    assert.equal(typeof line, 'string');
    assert.equal(line.includes('\n'), false);
    const entry = JSON.parse(line);
    assert.deepEqual(Object.keys(entry).sort(), [
      'abuse_key', 'document_referrer', 'event', 'referer', 'submitted_state', 'submitted_zip',
      'timestamp', 'user_agent', 'x-vercel-ip-city', 'x-vercel-ip-country-region',
    ].sort());
    assert.equal(entry.event, 'sample_request_rejected_out_of_state');
    assert.equal(entry.submitted_state, item.submitted_state);
    assert.equal(entry.submitted_zip, item.submitted_zip);
    assert.equal(entry.document_referrer, 'https://deal.example/free-soil');
    assert.equal(entry.referer, observedHeaders.referer);
    assert.equal(entry.user_agent, observedHeaders['user-agent']);
    assert.equal(entry['x-vercel-ip-country-region'], 'CA');
    assert.equal(entry['x-vercel-ip-city'], 'Los Angeles');
    assert.equal(entry.abuse_key, createHmac('sha256', 'test-only').update('198.51.100.20').digest('hex'));
    assert.equal(entry.timestamp, new Date(entry.timestamp).toISOString());
    for (const secret of [body.email, body.email.toLowerCase(), base.phone, base.address, base.name]) {
      assert.equal(line.includes(secret), false, secret);
    }
  }
  assert.equal(db.rows.length, 0);
  assert.equal(opened(), 0);
  assert.equal(alerts(), 0);
  assert.equal(fetches.length, 0);
  const honeypot = await submit({...base, state:'CA', postal_code:'90210', website:'spam'}, observedHeaders);
  assert.equal(honeypot.statusCode, 200);
  assert.deepEqual(honeypot.body, {success:true});
  assert.equal(logs.length, cases.length);
  assert.equal(db.rows.length, 0);
  assert.equal(opened(), 0);
  assert.equal(alerts(), 0);
});

const preview = process.env.OSW_SAMPLE_PREVIEW;
test('mobile bulk handoff through both forms using only local requests and a mocked database', {skip: !preview}, async t=>{
  const {db,submit}=harness(t);
  const {chromium}=createRequire(import.meta.url)('playwright');
  const origin = new URL(preview).origin;
  assert.equal(new URL(origin).hostname,'127.0.0.1');
  const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']});
  t.after(()=>browser.close());
  const context=await browser.newContext({viewport:{width:375,height:812},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const attempts=[];
  await context.route('**/*',async route=>{
    const r=route.request(),u=new URL(r.url());
    if (u.origin!==origin) return route.abort();
    if (r.method()==='POST' && u.pathname==='/api/sample-requests'){
      const payload=r.postDataJSON();
      attempts.push(payload);
      const res=await submit(payload);
      return route.fulfill({status:res.statusCode,json:res.body});
    }
    if (r.method()!=='GET'||u.pathname.startsWith('/api/')) return route.abort();
    return route.continue();
  });
  const page=await context.newPage();
  page.setDefaultTimeout(8000);
  const params=new URLSearchParams({product:base.product,volume:base.volume,utm_source:base.campaign});
  await page.goto(origin+'/free-sample?'+params+'#request');
  assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'), 'noindex, nofollow');
  await page.locator('#az-only').waitFor();
  const field=name=>page.locator('[name="'+name+'"]');
  const button=page.locator('button[type=submit]');
  for(const feedback of [false,true]){
    if (feedback) await page.goto(origin+'/sample-feedback');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    assert.equal(await field('consent').isChecked(),false);
    if (feedback){
      await field('product').selectOption(base.product);
      await field('project').fill('Trial notes');
    }else{
      assert.equal(await field('product').inputValue(),base.product);
      assert.equal(await field('volume').inputValue(),base.volume);
      assert.ok((await page.locator('form').boundingBox()).y<100);
      await field('customer_type').selectOption(base.customer_type);
      for (const k of ['address','city','state','postal_code','country']) {
        const control = field(k);
        const locked = await control.evaluate(el => el.readOnly || el.disabled || (el instanceof HTMLSelectElement && el.options.length === 1));
        if (locked) {
          if (k === 'state') assert.equal(await control.inputValue(), 'AZ');
          continue;
        }
        await control.fill(base[k]);
      }
    }
    for(const k of ['name','email','phone']) await field(k).fill(base[k]);
    await button.click();
    assert.equal(db.rows.length,feedback?1:0);
    await field('consent').check();
    db.failOnce=true;
    await button.click();
    await page.locator('#status.error').waitFor();
    assert.ok(await button.isEnabled());
    assert.equal(await field('name').inputValue(),base.name);
    await button.click();
    await page.locator('#status.success').waitFor();
    assert.equal(attempts.at(-1).request_id,attempts.at(-2).request_id);
    assert.equal(db.rows.at(-1).source,feedback?'osw_sample_feedback':'osw_sample_program');
    assert.ok(await button.isHidden());
  }
  assert.equal(db.rows.length,2);
  assert.equal(attempts.length,4);
  assert.equal(db.rows[0].data.campaign,base.campaign);
  await page.goto(origin+'/free-sample?product=unsupported&volume=madeup#request');
  assert.equal(await field('product').inputValue(),'');
  assert.equal(await field('volume').inputValue(),'');
});
