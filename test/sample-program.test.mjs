import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateSampleRequest, computeSampleAbuseKey, sampleObservability} from '../shared/sampleProgram.js';
const ARIZONA_ONLY = 'Samples are currently available for Arizona addresses only.';
const base={name:'QA Person',email:'QA@example.com',phone:'6232633386',address:'1634 N 19th Ave',city:'Phoenix',state:'AZ',postal_code:'85009',country:'United States',product:'PlantPal Plus',customer_type:'Nursery / garden center',volume:'Pallets',consent:true,request_id:'43a6e512-3241-4ac1-8953-d26152254f21'};
test('valid request is normalized',()=>{
  const result = validateSampleRequest(base);
  assert.equal(result.data.email,'qa@example.com');
  assert.equal(result.data.state,'AZ');
});
test('arizona state names and in-range ZIP codes are accepted',()=>{
  for (const [state, postal] of [['AZ','85001'],['Arizona','85251'],['az','86556'],[' Arizona ','85004-1234'],['arizona','86556-0000']]) {
    const result = validateSampleRequest({...base, state, postal_code: postal});
    assert.equal(result.error, undefined, postal);
    assert.equal(result.data.state, 'AZ');
    assert.equal(result.data.postal_code, postal.trim());
  }
});
test('non-arizona state or ZIP is rejected with the public message',()=>{
  for (const change of [
    {state:'CA', postal_code:'90210'},
    {state:'TX', postal_code:'85001'},
    {state:'OH', postal_code:'43004'},
    {state:'California', postal_code:'85001'},
    {state:'AZ', postal_code:'90210'},
    {state:'AZ', postal_code:'84999'},
    {state:'AZ', postal_code:'86557'},
    {state:'Arizona', postal_code:'85000'},
  ]) {
    const result = validateSampleRequest({...base, ...change});
    assert.equal(result.error, ARIZONA_ONLY);
    assert.equal(result.outOfState, true);
    assert.equal(result.data, undefined);
  }
});
test('reject missing address, consent, invalid contact and product',()=>{for(const change of [{address:''},{consent:false},{email:'bad'},{phone:'1'},{product:'Unknown'}]) assert.ok(validateSampleRequest({...base,...change}).error);});
test('feedback does not require another mailing address',()=>assert.ok(validateSampleRequest({...base,kind:'feedback',address:'',state:'',postal_code:'',project:'Trial completed.'}).data));
test('feedback that includes a non-arizona address is rejected',()=>{
  const result = validateSampleRequest({...base, kind:'feedback', state:'CA', postal_code:'90210', project:'Trial notes'});
  assert.equal(result.error, ARIZONA_ONLY);
  assert.equal(result.data, undefined);
});
test('empty feedback and oversized input rejected',()=>{assert.ok(validateSampleRequest({...base,kind:'feedback',state:'',postal_code:''}).error);assert.ok(validateSampleRequest({...base,project:'x'.repeat(2001)}).error)});
test('honeypot has no data to persist',()=>assert.deepEqual(validateSampleRequest({...base,website:'spam',state:'CA',postal_code:'90210'}),{honeypot:true}));
test('observability values are capped and empty values are null',()=>{
  const observed = sampleObservability({
    referer: ' https://ref.example/a\nb ',
    'user-agent': 'Agent\u0000/1',
    'x-vercel-ip-country-region': 'AZ',
    'x-vercel-ip-city': 'Cave%20Creek',
  }, {documentReferrer: 'x'.repeat(1100)});
  assert.equal(observed.document_referrer.length, 1024);
  assert.equal(observed.referer, 'https://ref.example/ab');
  assert.equal(observed.user_agent, 'Agent/1');
  assert.equal(observed.vercel_ip_region, 'AZ');
  assert.equal(observed.vercel_ip_city, 'Cave Creek');
  assert.deepEqual(sampleObservability({}, {document_referrer:'   '}), {
    document_referrer: null,
    referer: null,
    user_agent: null,
    vercel_ip_region: null,
    vercel_ip_city: null,
  });
});
test('abuse key is not computed without the signing secret',()=>{
  const previous = process.env.JWT_SECRET;
  delete process.env.JWT_SECRET;
  try { assert.equal(computeSampleAbuseKey({'x-forwarded-for':'203.0.113.8'}), null); }
  finally { if (previous === undefined) delete process.env.JWT_SECRET; else process.env.JWT_SECRET = previous; }
});
test('free sample is noindex and the form tells the browser it is arizona only',()=>{
  const html = readFileSync('client/public/free-sample.html','utf8');
  assert.match(html, /<meta name="robots" content="noindex, nofollow">/);
  assert.match(html, /Samples are currently available for Arizona addresses only\./);
  assert.match(html, /<select name="state"[^>]*><option value="AZ" selected>Arizona<\/option><\/select>/);
  assert.equal((html.match(/<option value="AZ"/g) || []).length, 1);
  const vercel = JSON.parse(readFileSync('vercel.json','utf8'));
  for (const source of ['/free-sample','/free-sample.html']) {
    const rule = vercel.headers.find(entry => entry.source === source);
    assert.ok(rule, source);
    assert.equal(rule.headers.find(header => header.key === 'X-Robots-Tag').value, 'noindex, nofollow');
  }
  assert.ok(vercel.rewrites.some(rule => rule.source === '/free-sample' && rule.destination === '/free-sample.html'));
  const form = readFileSync('client/public/sample-program/form.js','utf8');
  assert.match(form, /document\.referrer/);
  assert.match(form, /document_referrer/);
  assert.match(form, /85001/);
  assert.match(form, /86556/);
  assert.match(form, /Samples are currently available for Arizona addresses only\./);
});
