'use strict';

// Vercel Node function. Configuration is server-only except the separately
// configured public widget key. No preview bypass and no email delivery retries.
const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const BREVO_SEND = 'https://api.brevo.com/v3/smtp/email';
const BREVO_CONTACTS = 'https://api.brevo.com/v3/contacts';
const NEWSLETTER_LIST = 3;
const RECIPIENT = 'hello@izzylabs.ca';
const MAX_BODY_BYTES = 32 * 1024;
const SERVICES = new Set([
  'Product strategy & design',
  'Website development',
  'Mobile app development',
  'AI integration',
  'AI agents & workflow automation',
  'Quality assurance & testing',
  'A complete product',
  'Not sure yet'
]);
const SOURCES = new Map([
  ['web-development-sudbury', 'Web development in Sudbury'],
  ['ai-integration-canada', 'AI integration in Canada'],
  ['software-development-sudbury', 'Software development in Sudbury']
]);
const ALLOWED_FIELDS = new Set(['name', 'email', 'service', 'referral', 'brief', 'website', 'turnstileToken', 'source', 'newsletter']);
const ALLOWED_SENDERS = new Set(['hello@izzylabs.ca', 'hello@news.izzylabs.ca']);
const LINE_CONTROL = /[\u0000-\u001f\u007f]/u;
const BODY_CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u;

function parseList(value) {
  return typeof value === 'string' ? [...new Set(value.split(',').map(v => v.trim()).filter(Boolean))] : [];
}
function parseOrigin(value) {
  try {
    const u = new URL(value);
    if (u.origin !== value || u.username || u.password) return null;
    // Local HTTP is permitted solely when explicitly allowlisted for local dev.
    if (u.protocol !== 'https:' && !(u.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(u.hostname))) return null;
    return u;
  } catch { return null; }
}
function getConfig(env) {
  const origins = parseList(env.ENQUIRY_ALLOWED_ORIGINS);
  const hostnames = parseList(env.TURNSTILE_ALLOWED_HOSTNAMES).map(x => x.toLowerCase());
  const sender = typeof env.BREVO_SENDER_EMAIL === 'string' ? env.BREVO_SENDER_EMAIL.trim().toLowerCase() : '';
  const turnstileSecret = env.TURNSTILE_SECRET_KEY?.trim();
  const apiKey = env.BREVO_API_KEY?.trim();
  if (!origins.length || !hostnames.length || !ALLOWED_SENDERS.has(sender) ||
      typeof turnstileSecret !== 'string' || !turnstileSecret.trim() || LINE_CONTROL.test(turnstileSecret) ||
      typeof apiKey !== 'string' || !apiKey.trim() || LINE_CONTROL.test(apiKey)) return null;
  const parsed = origins.map(parseOrigin);
  if (parsed.some(v => !v) || hostnames.some(h => !/^[a-z\d](?:[a-z\d.-]*[a-z\d])?$/i.test(h) || h.includes('..')) ||
      parsed.some(u => !hostnames.includes(u.hostname.toLowerCase()))) return null;
  return { origins: new Set(origins), hostnames: new Set(hostnames), sender, turnstileSecret, apiKey };
}
function send(res, status, body) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.statusCode = status;
  return res.end(JSON.stringify(body));
}
function fail(res, status, code, error) {
  return send(res, status, { ok: false, error, code });
}
function header(req, name) {
  const value = req.headers?.[name];
  return typeof value === 'string' ? value : '';
}
function validEmail(value) {
  if (!value || value.length > 254 || LINE_CONTROL.test(value) || /\s/u.test(value)) return false;
  const at = value.lastIndexOf('@');
  if (at < 1 || at !== value.indexOf('@')) return false;
  const local = value.slice(0, at), domain = value.slice(at + 1);
  if (local.length > 64 || !/^[a-z\d.!#$%&'*+\/=?^_`{|}~-]+$/i.test(local) ||
      local.startsWith('.') || local.endsWith('.') || local.includes('..')) return false;
  // Restrict to conventional ASCII domains; internationalized domains can use punycode.
  const labels = domain.split('.');
  return labels.length >= 2 && labels.every(s => /^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?$/i.test(s));
}
function bounded(value, min, max, control) {
  if (typeof value !== 'string' || value.length > max || control.test(value)) return null;
  const result = value.trim();
  return result.length >= min ? result : null;
}
function validate(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload) ||
      ![Object.prototype, null].includes(Object.getPrototypeOf(payload)) ||
      Object.keys(payload).some(k => !ALLOWED_FIELDS.has(k))) return null;
  if (payload.newsletter !== undefined && typeof payload.newsletter !== "boolean") return null;
  const name = bounded(payload.name, 1, 120, LINE_CONTROL);
  const email = bounded(payload.email, 3, 254, LINE_CONTROL);
  const brief = bounded(payload.brief, 10, 6000, BODY_CONTROL);
  const referral = bounded(payload.referral ?? '', 0, 200, LINE_CONTROL);
  const service = bounded(payload.service, 1, 100, LINE_CONTROL);
  const website = bounded(payload.website ?? '', 0, 300, LINE_CONTROL);
  const token = bounded(payload.turnstileToken, 1, 2048, LINE_CONTROL);
  const source = bounded(payload.source ?? '', 0, 80, LINE_CONTROL);
  if (!name || !email || !validEmail(email) || !brief || referral === null ||
      !SERVICES.has(service) || website === null || !token || source === null ||
      (source !== '' && !SOURCES.has(source))) return null;
  return { name, email, service, referral, brief, website, token, source };
}
class BodyError extends Error {
  constructor(status) { super('Invalid body'); this.status = status; }
}
async function readPayload(req) {
  const sizeHeader = header(req, 'content-length');
  if (sizeHeader && (!/^\d+$/.test(sizeHeader) || Number(sizeHeader) > MAX_BODY_BYTES)) throw new BodyError(413);
  let body = req.body;
  if (body === undefined) {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      size += buffer.length;
      if (size > MAX_BODY_BYTES) throw new BodyError(413);
      chunks.push(buffer);
    }
    body = Buffer.concat(chunks);
  }
  if (typeof body === 'string' || Buffer.isBuffer(body)) {
    if (Buffer.byteLength(body) > MAX_BODY_BYTES) throw new BodyError(413);
    try { return JSON.parse(body.toString()); } catch { throw new BodyError(400); }
  }
  // Vercel can present already-parsed JSON via req.body.
  let serialized;
  try { serialized = JSON.stringify(body); } catch { throw new BodyError(400); }
  if (typeof serialized !== 'string') throw new BodyError(400);
  if (Buffer.byteLength(serialized) > MAX_BODY_BYTES) throw new BodyError(413);
  return body;
}
// Explicit contact-form consent only. Do not alter existing blocklist state,
// overwrite contacts, or re-add a contact with a recorded list opt-out.
async function subscribeNewsletter(fetchImpl, key, email) {
  const signal = AbortSignal.timeout(4000);
  const headers = {'Content-Type':'application/json','Accept':'application/json','api-key':key};
  const request = (url, method, body) => fetchImpl(url, {
    method, headers, signal, redirect:'error', ...(body === undefined ? {} : {body:JSON.stringify(body)})
  });
  const contactUrl = BREVO_CONTACTS + '/' + encodeURIComponent(email) + '?identifierType=email_id';
  async function existingContact(response) {
    if (!response.ok || response.status !== 200) return 'unconfirmed';
    const contact = await response.json();
    if (contact?.emailBlacklisted !== false || !Array.isArray(contact.listIds) ||
        (contact.listUnsubscribed !== undefined && !Array.isArray(contact.listUnsubscribed)) ||
        contact.listUnsubscribed?.includes(NEWSLETTER_LIST)) return 'unconfirmed';
    if (contact.listIds.includes(NEWSLETTER_LIST)) return 'subscribed';
    const added = await request(BREVO_CONTACTS + '/lists/' + NEWSLETTER_LIST + '/contacts/add', 'POST', {emails:[email]});
    if (added.status !== 201 || !added.ok) return 'unconfirmed';
    const receipt = await added.json();
    const matches = value => typeof value === 'string' && value.toLowerCase() === email.toLowerCase();
    // Brevo's list-add response may expose results directly or under contacts.
    const results = [receipt, receipt?.contacts].filter(Boolean);
    const succeeded = results.some(r => Array.isArray(r.success) && r.success.some(matches));
    const failed = results.some(r => (r.failure !== undefined &&
      (!Array.isArray(r.failure) || r.failure.some(matches))));
    return succeeded && !failed ? 'subscribed' : 'unconfirmed';
  }
  const contact = await request(contactUrl, 'GET');
  if (contact.status !== 404) return existingContact(contact);
  const missing = await contact.json();
  if (missing?.code !== 'document_not_found') return 'unconfirmed';
  const created = await request(BREVO_CONTACTS, 'POST', {email,listIds:[NEWSLETTER_LIST],updateEnabled:false});
  if (created.status === 201 && created.ok) {
    const receipt = await created.json();
    return Number.isSafeInteger(receipt?.id) && receipt.id > 0 ? 'subscribed' : 'unconfirmed';
  }
  // A simultaneous creation can race the lookup. Recheck once rather than
  // overwriting any contact or its preferences.
  if (created.status === 400 && (await created.json())?.code === 'duplicate_parameter')
    return existingContact(await request(contactUrl, 'GET'));
  return 'unconfirmed';
}
function createHandler({ env = process.env, fetchImpl = globalThis.fetch } = {}) {
  return async function enquiry(req, res) {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      return fail(res, 405, 'method', 'Please use the enquiry form to send your message.');
    }
    const config = getConfig(env);
    if (!config || typeof fetchImpl !== 'function') return fail(res, 503, 'unavailable', 'Our enquiry form is temporarily unavailable. Please email hello@izzylabs.ca instead.');
    const origin = header(req, 'origin');
    if (!config.origins.has(origin)) return fail(res, 403, 'origin', 'Please submit from the izzyLabs website.');
    const type = header(req, 'content-type').split(';', 1)[0].trim().toLowerCase();
    if (type !== 'application/json') return fail(res, 415, 'content_type', 'Please submit from the izzyLabs enquiry form.');
    let payload;
    try { payload = await readPayload(req); }
    catch (err) {
      if (err.status === 413) return fail(res, 413, 'too_large', 'Your message is too long. Please shorten it and try again.');
      return fail(res, 400, 'invalid_json', 'We could not read your message. Please try again.');
    }
    const fields = validate(payload);
    if (!fields) return fail(res, 400, 'fields', 'Please check the required fields and try again.');
    if (fields.website !== '') return fail(res, 400, 'verification', 'We could not verify this submission. Please refresh the page and try again.');

    // One-time Turnstile tokens are verified at the provider; expired or replayed
    // tokens fail without sending. No in-memory or durable rate-limit claim.
    try {
      const idempotency_key = require('node:crypto').randomUUID();
      let verdict;
      for (let attempt=0; attempt<2; attempt++) {
        try {
          const verification = await fetchImpl(SITEVERIFY, {
            method:'POST', headers:{'Content-Type':'application/json'},
            body:JSON.stringify({secret:config.turnstileSecret,response:fields.token,idempotency_key}),
            signal:AbortSignal.timeout(4000),redirect:'error'
          });
          if (verification.status >= 500 && !attempt) continue;
          verdict = await verification.json();
          const errors = verdict?.['error-codes'] || [];
          if (!attempt && errors.includes('internal-error')) continue;
          if (!verification.ok || errors.includes('invalid-input-secret') || errors.includes('missing-input-secret') || errors.includes('internal-error')) {
            console.error('enquiry_check',verification.status,errors.includes('invalid-input-secret')?'invalid-secret':errors.includes('internal-error')?'provider':'unavailable');
            return fail(res,503,'verification_unavailable','Verification unavailable. Please email hello@izzylabs.ca or retry shortly.');
          }
          break;
        } catch (err) {
          if (!attempt && ['TimeoutError','TypeError','AbortError'].includes(err.name)) continue;
          throw err;
        }
      }
      const hostname = typeof verdict?.hostname === 'string' ? verdict.hostname.toLowerCase() : '';
      // Bind the verified token to the exact request page, not merely some
      // other site that happens to be in the environment allowlist.
      if (verdict?.success !== true || verdict.action !== 'enquiry' ||
          !config.hostnames.has(hostname) || parseOrigin(origin).hostname.toLowerCase() !== hostname) {
        return fail(res, 400, 'verification', 'Verification expired or was unsuccessful. Please complete verification again.');
      }
    } catch {
      console.error('enquiry_check','network-or-response');
      return fail(res, 503, 'verification_unavailable', 'Verification is temporarily unavailable. Please try again later.');
    }

    const body = [
      'New izzyLabs project enquiry', '',
      'Name: ' + fields.name,
      'Email: ' + fields.email,
      'Service: ' + fields.service,
      'Referral: ' + (fields.referral || 'Not supplied'),
      ...(fields.source ? ['Service page: ' + SOURCES.get(fields.source)] : []),
      ...(payload.newsletter === true ? ['Newsletter consent: Sign up for our newsletter — checked on /contact (single opt-in) at ' + new Date().toISOString()] : []),
      '', 'Project brief:', fields.brief
    ].join('\n');
    try {
      const delivery = await fetchImpl(BREVO_SEND, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'api-key': config.apiKey
        },
        body: JSON.stringify({
          sender: { email: config.sender, name: 'izzyLabs Inc.' },
          to: [{ email: RECIPIENT, name: 'izzyLabs Inc.' }],
          replyTo: { email: fields.email },
          subject: 'izzyLabs project enquiry — ' + fields.service,
          textContent: body
        }),
        signal: AbortSignal.timeout(10000),
        redirect: 'error'
      });
      // Brevo's documented success is HTTP 201; other 2xx statuses are
      // not treated as success without the documented acceptance response.
      if (delivery.status !== 201 || !delivery.ok) {
        console.error("enquiry_delivery",delivery.status);
        return fail(res, 502, 'delivery_unconfirmed', 'We could not confirm your message was accepted. Please contact hello@izzylabs.ca instead.');
      }
      const receipt = await delivery.json();
      if (typeof receipt?.messageId !== 'string' || !receipt.messageId.trim()) {
        return fail(res, 502, 'delivery_unconfirmed', 'We could not confirm your message was accepted. Please contact hello@izzylabs.ca instead.');
      }
    } catch {
      // Do not automatically retry; an interrupted request may already have
      // been accepted upstream. Do not log response bodies or visitor data.
      return fail(res, 502, 'delivery_unconfirmed', 'We could not confirm your message was accepted. Please contact hello@izzylabs.ca instead.');
    }
    // Never retry or reverse a successful enquiry for an optional signup.
    if (payload.newsletter === true) {
      // Keep the Contacts credential independent of the transactional mail key.
      // A missing or misconfigured newsletter key must not disrupt enquiries.
      const newsletterKey = typeof env.BREVO_NEWSLETTER_API_KEY === 'string' ? env.BREVO_NEWSLETTER_API_KEY.trim() : '';
      if (!newsletterKey || LINE_CONTROL.test(newsletterKey) || newsletterKey === config.apiKey) {
        console.warn('newsletter_subscription', 'newsletter-key-unavailable');
        return send(res,200,{ok:true,newsletter:'unconfirmed'});
      }
      let newsletter = 'unconfirmed';
      try {
        newsletter = await subscribeNewsletter(fetchImpl, newsletterKey, fields.email);
        console.info('newsletter_subscription', newsletter);
      } catch { console.warn('newsletter_subscription','unavailable'); }
      return send(res,200,{ok:true,newsletter});
    }
    return send(res, 200, { ok: true });
  };
}
module.exports = createHandler();
module.exports.createHandler = createHandler;
