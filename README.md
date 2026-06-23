# Switchboard Call Desk — SMS Backend

Tiny server that sends real SMS through Twilio for the Call Desk app. It exists because
**Twilio credentials must never live in the browser app** — they'd be public and abusable.

## Endpoints
| Method | Path      | Body                | Returns |
|--------|-----------|---------------------|---------|
| POST   | `/code`   | `{ phone }`         | `{ sent: true }` — texts a 6-digit code |
| POST   | `/verify` | `{ phone, code }`   | `{ ok: true, token }` on match |
| POST   | `/notify` | `{ phone, body }` + header `x-app-secret` | `{ sent: true }` |
| GET    | `/health` | —                   | `{ ok: true }` |

## Deploy checklist (≈10 min)

1. **Push this folder** (`sms-backend/`) to a GitHub repo.
2. **Create a service** on Render, Railway, Vercel, or Fly — pick "Node", build `npm install`, start `npm start`.
3. **Set the environment variables** from `.env.example` in the host's dashboard:
   - `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` — from console.twilio.com
   - `TWILIO_SENDER` — your Twilio number, E.164 format (`+1...`)
   - `APP_SECRET` — generate a long random string
   - `ALLOWED_ORIGIN` — your app's URL (or `*` while testing)
4. **Deploy**, then hit `https://YOUR-SERVICE.onrender.com/health` — you should get `{ "ok": true }`.
5. **Point the app at it:** open the app, go to the sign-in screen, and set the API base URL
   (see the app's `API_BASE` setting) to your service URL. Live mode turns on automatically.

## ⚠ Before real US sending works
Twilio will deliver test messages to **verified** numbers immediately, but for unrestricted
business texting you must complete **A2P 10DLC registration** (brand + campaign) in the Twilio
console. Unregistered traffic is throttled or blocked by carriers. Twilio walks you through it.

## Production hardening (not included here, by design)
- Swap the in-memory `Map` stores for Redis or a database (codes are lost on restart now).
- Use a real JWT library (`jsonwebtoken`) for session tokens with proper expiry.
- Add STOP/HELP keyword handling (Twilio Advanced Opt-Out can do this for you).
- Enforce quiet hours (8 PM–8 AM recipient-local) before `/notify` sends.
