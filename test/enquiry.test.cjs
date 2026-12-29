'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Readable } = require('node:stream');
const { createHandler } = require('../api/enquiry.js');

const ENV = Object.freeze({
  ENQUIRY_ALLOWED_ORIGINS: 'https://izzylabs.ca,https://preview.izzylabs.ca',
  TURNSTILE_ALLOWED_HOSTNAMES: 'izzylabs.ca,preview.izzylabs.ca',
  TURNSTILE_SECRET_KEY: 'unit-test-not-a-real-secret',
  BREVO_SENDER_EMAIL: 'hello@news.izzylabs.ca',
  BREVO_API_KEY: 'unit-test-not-a-real-api-key',
  BREVO_NEWSLETTER_API_KEY: 'unit-test-separate-newsletter-key'
});
const valid = () => ({
  name: 'Test Contact',
  email: 'tester@example.com',
  service: 'Website development',
  referral: 'Local search',
  brief: 'This is synthetic test data for offline testing only.',
  website: '',
  turnstileToken: 'synthetic-token',
  source: 'web-development-sudbury'
});
const verdict = (overrides = {}) => ({ success: true, hostname: 'izzylabs.ca', action: 'enquiry', ...overrides });
function result(status, payload) {
  return { status, ok: status >= 200 && status < 300, async json() { return payload; } };
}
function mockProviders({ check = verdict(), deliveryStatus = 201, deliveryBody = {messageId:'synthetic-id'}, failure, calls = [], sentTokens } = {}) {
  return async (url, opts) => {
    calls.push({url, opts});
    assert.equal(opts.method, 'POST');
    const data = JSON.parse(opts.body);
    assert.equal(opts.redirect, 'error');
    if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      assert.equal(data.secret, ENV.TURNSTILE_SECRET_KEY);
      if (failure === 'verification') throw Error('synthetic timeout');
      if (sentTokens) {
        if (sentTokens.has(data.response)) return result(200, {success:false,'error-codes':['timeout-or-duplicate']});
        sentTokens.add(data.response);
      }
      return result(200, check);
    }
    if (url === 'https://api.brevo.com/v3/smtp/email') {
      assert.equal(opts.headers['api-key'],ENV.BREVO_API_KEY);
      if (failure === 'delivery') throw Error('synthetic timeout');
      return result(deliveryStatus, deliveryBody);
    }
    assert.fail('Unexpected network destination: ' + url);
  };
}
async function submit({payload = valid(), env = ENV, headers, method = 'POST', fetchImpl, calls = [], stream = false} = {}) {
  let body;
  const req = stream ? Readable.from([JSON.stringify(payload)]) : {body:payload};
  Object.assign(req, { method, headers: {
    origin:'https://izzylabs.ca', 'content-type':'application/json', ...headers
  }});
  const responseHeaders = {};
  const res = {setHeader(key, value){ responseHeaders[key] = value; }, end(value){body=JSON.parse(value);} };
  await createHandler({env, fetchImpl: fetchImpl || mockProviders({calls})})(req, res);
  return {status:res.statusCode, body, headers:responseHeaders, calls};
}

test('accepts only after a verified challenge and documented Brevo acceptance', async () => {
  const data = valid(); data.name = '  Test Contact  '; data.referral = ''; data.brief = '  Hello and thank you.\n<not-html>  ';
  const out = await submit({payload:data});
  assert.deepEqual(out.body, {ok:true}); assert.equal(out.status, 200); assert.equal(out.calls.length, 2);
  assert.equal(out.headers['Cache-Control'], 'no-store');
  const delivery = JSON.parse(out.calls[1].opts.body);
  assert.deepEqual(delivery.to, [{name:'izzyLabs Inc.', email:'hello@izzylabs.ca'}]);
  assert.equal(delivery.sender.email, 'hello@news.izzylabs.ca');
  assert.deepEqual(delivery.replyTo, {email:'tester@example.com'});
  assert.equal(delivery.subject, 'izzyLabs project enquiry — Website development');
  assert.match(delivery.textContent, /Name: Test Contact\n/);
  assert.match(delivery.textContent, /Service page: Web development in Sudbury/);
  assert.match(delivery.textContent, /Hello and thank you\.\n<not-html>/);
  assert.equal(delivery.htmlContent, undefined);
  assert.equal(out.calls[1].opts.headers['api-key'], ENV.BREVO_API_KEY);
});
test('reads JSON string body and stream, including absent optional fields', async () => {
  const payload = valid(); delete payload.referral; delete payload.source; delete payload.website;
  assert.equal((await submit({payload:JSON.stringify(payload)})).status, 200);
  assert.equal((await submit({payload,stream:true})).status, 200);
});
test('rejects malformed JSON and invalid content type before network calls', async () => {
  const out = await submit({payload:'{"unfinished":'}); assert.equal(out.status,400); assert.equal(out.body.code,'invalid_json'); assert.equal(out.calls.length,0);
  const type = await submit({headers:{'content-type':'text/plain'}}); assert.equal(type.status,415); assert.equal(type.calls.length,0);
});
test('rejects GET before network calls', async () => {
  const out=await submit({method:'GET'}); assert.equal(out.status,405); assert.equal(out.headers.Allow,'POST'); assert.equal(out.calls.length,0);
});
test('rejects wrong and missing Origin', async () => {
  for (const origin of ['https://izzylabs.ca.evil.test','https://example.com',undefined]) {
    const out=await submit({headers:{origin}}); assert.equal(out.status,403); assert.equal(out.calls.length,0);
  }
});
test('fails closed on missing/invalid configuration and unapproved sender', async () => {
  for (const key of Object.keys(ENV).filter(k=>k!=='BREVO_NEWSLETTER_API_KEY')) {
    const env={...ENV}; delete env[key];
    const out=await submit({env});assert.equal(out.status,503,key); assert.equal(out.calls.length,0);
  }
  for (const env of [
    {...ENV,BREVO_SENDER_EMAIL:'evil@example.com'},
    {...ENV,ENQUIRY_ALLOWED_ORIGINS:'https://izzylabs.ca/'},
    {...ENV,TURNSTILE_ALLOWED_HOSTNAMES:'preview.izzylabs.ca'},
    {...ENV,BREVO_API_KEY:'key\r\nheader: value'}
  ]) assert.equal((await submit({env})).status,503);
});
test('validates all fields and ignores no unexpected/dangerous values', async () => {
  const changes=[
    {name:''}, {name:' '.repeat(5)}, {name:'a'.repeat(121)}, {name:'Header\r\nInjection'},
    {email:'no-at.example.com'}, {email:'a@b'}, {email:'a..b@example.com'}, {email:'a@example.com\nBcc:evil@example.com'},
    {service:'arbitrary subject'}, {service:null}, {brief:'too short'}, {brief:'x'.repeat(6001)}, {brief:'good text\u0000invalid'},
    {website:42}, {referral:'a'.repeat(201)}, {turnstileToken:''}, {turnstileToken:'a'.repeat(2049)},
    {source:'unknown-route'}, {to:'another@example.com'}, {htmlContent:'<script>evil</script>'}
  ];
  for (const change of changes) {
    const out=await submit({payload:{...valid(),...change}}); assert.equal(out.status,400,JSON.stringify(change));assert.equal(out.calls.length,0);
  }
  for (const payload of [null, [], 5]) assert.equal((await submit({payload})).status,400);
});
test('enforces request size for serialized objects and declared content length', async () => {
  const payload={...valid(),brief:'x'.repeat(32*1024)};
  const out=await submit({payload}); assert.equal(out.status,413); assert.equal(out.calls.length,0);
  const large=await submit({headers:{'content-length':'1000000'}}); assert.equal(large.status,413); assert.equal(large.calls.length,0);
});
test('rejects a filled honeypot without any provider calls', async () => {
  const out=await submit({payload:{...valid(),website:'https://spam.example'}});
  assert.equal(out.status,400);assert.equal(out.body.code,'verification');assert.equal(out.calls.length,0);
});
test('rejects failed, expired, wrong-action and wrong-host challenges', async () => {
  for (const check of [
    verdict({success:false}),verdict({hostname:'evil.test'}),
    verdict({hostname:'preview.izzylabs.ca'}),verdict({action:'newsletter'}),
    verdict({action:undefined}),null
  ]) {
    const calls=[];const out=await submit({calls,fetchImpl:mockProviders({check,calls})});
    assert.equal(out.status,400);assert.equal(out.body.code,'verification');assert.equal(calls.length,1);
  }
});
test('permits explicitly configured preview origin only with its own challenge hostname', async () => {
  const calls=[];
  const out=await submit({headers:{origin:'https://preview.izzylabs.ca'},
    calls,fetchImpl:mockProviders({calls,check:verdict({hostname:'preview.izzylabs.ca'})})});
  assert.equal(out.status,200);assert.equal(calls.length,2);
});
test('verification outage stops before sending', async () => {
  const calls=[];
  const out=await submit({calls,fetchImpl:mockProviders({failure:'verification',calls})});
  assert.equal(out.status,503);assert.equal(out.body.code,'verification_unavailable');assert.equal(calls.length,1);
});
test('does not claim success on delivery provider errors or implicit/empty success response', async () => {
  for(const [deliveryStatus, deliveryBody] of [[400,{}],[429,{}],[503,{}],[200,{messageId:'synthetic-id'}],[201,{}]]) {
    const calls=[];
    const out=await submit({calls,fetchImpl:mockProviders({deliveryStatus,deliveryBody,calls})});
    assert.equal(out.status,502);assert.equal(out.body.code,'delivery_unconfirmed');assert.equal(calls.length,2);
    assert.doesNotMatch(JSON.stringify(out.body),/synthetic-id|tester@example.com/);
  }
});
test('does not retry on an uncertain delivery outcome', async () => {
  const calls=[];
  const out=await submit({calls,fetchImpl:mockProviders({failure:'delivery',calls})});
  assert.equal(out.status,502);assert.equal(out.body.code,'delivery_unconfirmed');assert.equal(calls.length,2);
});
test('provider rejection of replayed one-time token prevents duplicate delivery', async () => {
  const calls=[], sentTokens=new Set();
  const fetchImpl=mockProviders({calls,sentTokens});
  assert.equal((await submit({calls,fetchImpl})).status,200);
  assert.equal((await submit({calls,fetchImpl})).status,400);
  assert.equal(calls.filter(x=>x.url.startsWith('https://api.brevo.com/')).length,1);
  assert.equal(calls.filter(x=>x.url.includes('siteverify')).length,2);
});

test('retries a transient provider fault only once',async()=>{
  const calls=[];
  const out=await submit({fetchImpl:mockProviders({calls,check:{success:false,'error-codes':['internal-error']}})});
  assert.equal(calls.length,2);
  assert.equal(out.status,503);
});
test('retries transient verification with one idempotency key and sends only once',async()=>{
  const calls=[], mock=mockProviders({calls});
  let key;
  const out=await submit({fetchImpl:async(url,opts)=>{
    if(!key){key=JSON.parse(opts.body).idempotency_key;throw new TypeError('network');}
    return mock(url,opts);
  }});
  assert.ok(key);
  assert.equal(JSON.parse(calls[0].opts.body).idempotency_key,key);
  assert.equal(calls.length,2);
  assert.equal(out.status,200);
});
test('invalid verification credentials fail closed before email',async()=>{
  const calls=[];
  const out=await submit({fetchImpl:mockProviders({calls,check:{success:false,'error-codes':['invalid-input-secret']}})});
  assert.equal(calls.length,1);
  assert.equal(out.status,503);
  assert.equal(out.body.code,'verification_unavailable');
});

const contacts = 'https://api.brevo.com/v3/contacts';
const email = valid().email;
const lookup = contacts + '/' + encodeURIComponent(email) + '?identifierType=email_id';
const add = contacts + '/lists/3/contacts/add';
const missing = [404,{code:'document_not_found'}];
const active = {emailBlacklisted:false,listIds:[],listUnsubscribed:[]};
const accepted = [201,{success:[email],failure:[]}];
function checklist(steps, calls, options = {}) {
  const mock=mockProviders({calls,...options});
  let offset=0, signal;
  return async (url,opts)=>{
    if (!url.startsWith(contacts)) return mock(url,opts);
    calls.push({url,opts});
    const step=steps[offset++];
    if(!step) throw new Error('unexpected provider call');
    assert.equal(url,step[0]); assert.equal(opts.method,step[1]);
    assert.equal(opts.headers['api-key'],ENV.BREVO_NEWSLETTER_API_KEY);
    assert.equal(opts.redirect,'error');
    if(!signal) signal=opts.signal;
    else assert.equal(opts.signal,signal);
    assert.deepEqual(opts.body===undefined?undefined:JSON.parse(opts.body),step[2]);
    if(step[3]==='timeout') throw new Error('offline');
    return result(...step[3]);
  };
}
const get = response => [lookup,'GET',undefined,response];
const create = response => [contacts,'POST',{email,listIds:[3],updateEnabled:false},response];
const addToList = response => [add,'POST',{emails:[email]},response];
for (const [name,steps,status] of [
  ['new contact',[get(missing),create([201,{id:123}])],'subscribed'],
  ['existing active contact',[get([200,active]),addToList(accepted)],'subscribed'],
  ['nested list receipt',[get([200,active]),addToList([201,{contacts:{success:[email],failure:[]}}])],'subscribed'],
  ['nested list failure',[get([200,active]),addToList([201,{contacts:{success:[],failure:[email]}}])],'unconfirmed'],
  ['success receipt without failure field',[get([200,active]),addToList([201,{contacts:{success:[email]}}])],'subscribed'],
  ['conflicting receipt',[get([200,active]),addToList([201,{success:[email],contacts:{failure:[email]}}])],'unconfirmed'],
  ['already subscribed',[get([200,{...active,listIds:[3]}])],'subscribed'],
  ['globally unsubscribed',[get([200,{...active,emailBlacklisted:true,listIds:[3]}])],'unconfirmed'],
  ['list unsubscribed',[get([200,{...active,listUnsubscribed:[3]}])],'unconfirmed'],
  ['malformed lookup',[get([200,{listIds:[]}])],'unconfirmed'],
  ['malformed opt-out list',[get([200,{...active,listUnsubscribed:'3'}])],'unconfirmed'],
  ['permission rejected',[get([403,{code:'permission_denied'}])],'unconfirmed'],
  ['timeout',[get('timeout')],'unconfirmed'],
  ['unknown 404',[get([404,{}])],'unconfirmed'],
  ['create without receipt',[get(missing),create([201,{}])],'unconfirmed'],
  ['create timeout',[get(missing),create('timeout')],'unconfirmed'],
  ['create rejection',[get(missing),create([400,{code:'invalid_parameter'}])],'unconfirmed'],
  ['list add partial failure',[get([200,active]),addToList([201,{success:[],failure:[email]}])],'unconfirmed'],
  ['list add wrong receipt',[get([200,active]),addToList([201,{success:['other@example.com'],failure:[]}])],'unconfirmed'],
  ['race existing active',[get(missing),create([400,{code:'duplicate_parameter'}]),get([200,active]),addToList(accepted)],'subscribed'],
  ['race existing unsubscribed',[get(missing),create([400,{code:'duplicate_parameter'}]),get([200,{...active,emailBlacklisted:true}])],'unconfirmed']
]) {
  test('single opt-in: '+name,async()=>{
    const calls=[];
    const out=await submit({payload:{...valid(),newsletter:true},fetchImpl:checklist(steps,calls)});
    assert.equal(calls.length,2+steps.length);
    for(let i=0;i<steps.length;i++){
      const [url,method,body]=steps[i], call=calls[i+2];
      assert.equal(call.url,url); assert.equal(call.opts.method,method);
      assert.deepEqual(call.opts.body===undefined?undefined:JSON.parse(call.opts.body),body);
      assert.equal(call.opts.headers['api-key'],ENV.BREVO_NEWSLETTER_API_KEY);
      assert.equal(call.opts.redirect,'error');
      assert.equal(call.opts.signal,calls[2].opts.signal);
    }
    assert.deepEqual(out.body,{ok:true,newsletter:status});
    assert.match(JSON.parse(calls[1].opts.body).textContent,/Newsletter consent: Sign up for our newsletter — checked on \/contact [(]single opt-in[)] at /);
    assert.ok(!calls.some(c=>c.url.includes('doubleOptinConfirmation')));
  });
}
for (const mode of ['unchecked','mail-failed','invalid','challenge-failed']) {
  test('no newsletter calls: '+mode,async()=>{
    const calls=[];
    const out=await submit({payload:{...valid(),newsletter:mode==='invalid'?'true':mode!=='unchecked'},fetchImpl:checklist([],calls,{deliveryStatus:mode==='mail-failed'?502:201,check:verdict({success:mode!=='challenge-failed'})})});
    assert.equal(calls.some(c=>c.url.startsWith(contacts)),false);
    assert.equal(out.body.ok,mode==='unchecked');
    if(mode==='unchecked') assert.doesNotMatch(JSON.parse(calls[1].opts.body).textContent,/Newsletter consent/);
  });
}

for(const [name,key] of [['missing',undefined],['blank',' '],['same as enquiry',ENV.BREVO_API_KEY],['invalid controls','not-a-key\nextra']]){
  test('newsletter credential '+name+' is isolated from enquiry success',async()=>{
    const calls=[], env={...ENV,BREVO_NEWSLETTER_API_KEY:key};
    const out=await submit({env,payload:{...valid(),newsletter:true},calls});
    assert.equal(out.status,200);
    assert.equal(calls.length,2);
    assert.deepEqual(out.body,{ok:true,newsletter:'unconfirmed'});
    const standard=await submit({env,payload:valid()});
    assert.deepEqual(standard.body,{ok:true});
    assert.equal(standard.calls.length,2);
  });
}
