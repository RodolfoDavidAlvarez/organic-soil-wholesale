// node --test test/sample-program.e2e.test.mjs
// Optional: with Playwright on NODE_PATH and the local design server running,
// OSW_SAMPLE_PREVIEW=http://127.0.0.1:5197 node --test test/sample-program.e2e.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { load } from 'cheerio';
import pg from 'pg';
import { handleSampleRequest, PRODUCTS } from '../shared/sampleProgram.js';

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
  class FakeClient {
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
  async function submit(body) {
    const res = {
      statusCode:200, headers:{},
      setHeader(k,v) { this.headers[k] = v; },
      status(code) { this.statusCode = code; return this; },
      json(value) { this.body = value; return this; },
    };
    await handleSampleRequest({method:'POST', body, headers:{}}, res);
    assert.equal(res.headers['Cache-Control'], 'no-store');
    return res;
  }
  return {db, submit};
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
  assert.equal(db.rows[0].data.fulfillment_status,'needs_review');
  assert.equal((await submit({...base,request_id:crypto.randomUUID(),product:'Simon’s Gold'})).statusCode,201);
  assert.equal((await submit({...base,kind:'feedback',address:'',project:'Trial notes'})).statusCode,201);
  assert.equal(db.rows.length,3);
  assert.equal(db.rows[2].source,'osw_sample_feedback');
  for(let i=0;i<5;i++) assert.equal((await submit({...base,email:'other'+i+'@example.com'})).statusCode,201);
  assert.equal((await submit({...base,email:'another@example.com'})).statusCode,429);
  assert.equal(db.rows.length,8);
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
      for(const k of ['address','city','state','postal_code','country']) await field(k).fill(base[k]);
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
