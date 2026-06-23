# Where every key goes (do this once to go live)

There are **two places** that hold configuration. Only ONE of them is in the app.

---

## 1. Your KEYS → the server's Environment Variables (NEVER in the app)

After you deploy the `sms-backend/` folder to Render / Railway / Vercel / Fly,
open that service's dashboard → **Environment** (or "Variables" / "Secrets") and add:

| Variable name          | Paste this value                                   | Secret? |
|------------------------|----------------------------------------------------|---------|
| `TWILIO_ACCOUNT_SID`   | Account SID from console.twilio.com (starts `AC…`) | no      |
| `TWILIO_AUTH_TOKEN`    | Auth Token from console.twilio.com                 | **YES** |
| `TWILIO_SENDER`        | your Twilio number, E.164 form: `+1XXXXXXXXXX`      | no      |
| `APP_SECRET`           | any long random string you make up                 | **YES** |
| `ALLOWED_ORIGIN`       | your app's URL (or `*` while testing)              | no      |

> The Auth Token and APP_SECRET must live **only** here. Never paste them into the
> app, this chat, or any file you commit to git.

Find your Twilio values at: **console.twilio.com → Account Info** (SID + Auth Token)
and **Phone Numbers → Active Numbers** (your sender number).

---

## 2. Your SERVER URL → the app (the only thing you paste in the app)

1. After deploying, copy your service URL, e.g. `https://switchboard-sms.onrender.com`
2. Confirm it's alive: open `…/health` in a browser → you should see `{"ok":true}`
3. Open the **Call Tracker app → Sign-in screen**
4. In the **“SMS Backend (optional)”** field, paste that URL
5. The indicator turns green: **“Live SMS — codes texted via your server.”**

That's it. From now on:
- "Text me a code" sends a **real** Twilio SMS and the code is verified server-side.
- New-list alerts, call-window and follow-up reminders, and "Send me a test reminder"
  also arrive as **real texts** to the signed-in rep's phone.

---

## ⚠ One carrier requirement before it works for everyone

Twilio will text **verified** numbers right away (good for your own testing). To send to
any prospect/rep number without restriction, complete **A2P 10DLC registration**
(Brand + Campaign) in the Twilio console — Twilio guides you through it. Unregistered
US traffic is throttled or blocked by the carriers, not by this app.
