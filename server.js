import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import twilio from 'twilio';

/*
 * Switchboard Call Desk — SMS backend
 * Endpoints:
 *   POST /code    { phone }          -> texts a 6-digit code, returns { sent: true }
 *   POST /verify  { phone, code }    -> returns { ok: true, token } on match
 *   POST /notify  { phone, body }    -> sends an app notification text (auth-gated)
 *   GET  /health                     -> { ok: true }
 *
 * Secrets come ONLY from environment variables (see .env.example).
 * Never hardcode the auth token. Never return the code to the client.
 */

const {
  TWILIO_ACCOUNT_SID,
  TWILIO_AUTH_TOKEN,
  TWILIO_SENDER,            // your Twilio number, e.g. +14155550123
  APP_SECRET,              // any long random string — signs session tokens
  ALLOWED_ORIGIN,          // your app's URL for CORS, or * while testing
  PORT = 3000,
} = process.env;

if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_SENDER) {
  console.warn('⚠  Missing Twilio env vars — set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_SENDER.');
}

const client = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
const app = express();
app.use(express.json());
app.use(cors({ origin: ALLOWED_ORIGIN || '*' }));

// --- tiny in-memory store. Swap for Redis/Postgres in production. ---
const codes = new Map();     // phone -> { hash, exp, tries }
const sendLog = new Map();   // phone -> [timestamps]  (rate limiting)

const sha = (s) => crypto.createHash('sha256').update(String(s) + (APP_SECRET || '')).digest('hex');
const normalize = (p) => '+' + String(p).replace(/[^0-9]/g, '').replace(/^1?/, '1'); // assume US; adjust for intl

function rateOk(phone, max = 5, windowMs = 3600000) {
  const now = Date.now();
  const hits = (sendLog.get(phone) || []).filter((t) => now - t < windowMs);
  if (hits.length >= max) return false;
  hits.push(now);
  sendLog.set(phone, hits);
  return true;
}

// 1) Request a login code
app.post('/code', async (req, res) => {
  try {
    const phone = normalize(req.body.phone || '');
    if (phone.length < 12) return res.status(400).json({ error: 'invalid_phone' });
    if (!rateOk(phone)) return res.status(429).json({ error: 'too_many_requests' });

    const code = String(crypto.randomInt(100000, 1000000));
    codes.set(phone, { hash: sha(code), exp: Date.now() + 600000, tries: 0 }); // 10 min

    await client.messages.create({
      to: phone,
      from: TWILIO_SENDER,
      body: `Your Switchboard code is ${code}. It expires in 10 minutes.`,
    });
    res.json({ sent: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'send_failed' });
  }
});

// 2) Verify the code
app.post('/verify', (req, res) => {
  const phone = normalize(req.body.phone || '');
  const code = String(req.body.code || '');
  const rec = codes.get(phone);
  if (!rec) return res.status(400).json({ error: 'no_code' });
  if (Date.now() > rec.exp) { codes.delete(phone); return res.status(400).json({ error: 'expired' }); }
  if (rec.tries >= 5) { codes.delete(phone); return res.status(429).json({ error: 'too_many_attempts' }); }
  rec.tries++;
  if (sha(code) !== rec.hash) return res.status(400).json({ error: 'mismatch' });

  codes.delete(phone);
  res.json({ ok: true, token: signToken(phone) });
});

// Minimal signed session token. Use a real JWT lib for production claims/expiry.
function signToken(phone) {
  const payload = Buffer.from(JSON.stringify({ phone, iat: Date.now() })).toString('base64url');
  return payload + '.' + sha(payload);
}
function verifyToken(token) {
  const [payload, sig] = String(token || '').split('.');
  if (!payload || sig !== sha(payload)) return null;
  try { return JSON.parse(Buffer.from(payload, 'base64url').toString()); } catch { return null; }
}

// 3) Send an app notification (new-list alert / reminder / recap).
//    Two ways to authenticate:
//    - Bearer <session token>  -> texts ONLY that session's own phone (safe to call from the app).
//    - x-app-secret header     -> server-to-server; may text any phone (use from cron/back office).
app.post('/notify', async (req, res) => {
  try {
    const auth = req.headers['authorization'] || '';
    const session = auth.startsWith('Bearer ') ? verifyToken(auth.slice(7)) : null;
    let to;
    if (session) {
      to = normalize(session.phone);                       // self-notify, no secret needed
    } else if ((req.headers['x-app-secret'] || '') === APP_SECRET && APP_SECRET) {
      to = normalize(req.body.phone || '');                // trusted server caller
    } else {
      return res.status(401).json({ error: 'unauthorized' });
    }
    const body = String(req.body.body || '').slice(0, 480);
    if (!body) return res.status(400).json({ error: 'empty' });
    await client.messages.create({ to, from: TWILIO_SENDER, body });
    res.json({ sent: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'send_failed' });
  }
});

app.get('/health', (_req, res) => res.json({ ok: true }));

app.listen(PORT, () => console.log('Switchboard SMS backend on :' + PORT));
