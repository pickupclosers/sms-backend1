# Deploy to Render — step by step (free tier, ~10 min)

You'll put the `sms-backend/` folder online and get your server URL.

## Before you start
Have these from **console.twilio.com**:
- Account SID (starts `AC…`)
- Auth Token
- Your Twilio phone number in `+1XXXXXXXXXX` form (Phone Numbers → Active Numbers)

---

## Step 1 — Put the code on GitHub
1. Create a free account at github.com if you don't have one.
2. Make a new repository (e.g. `switchboard-sms`).
3. Upload the **contents of the `sms-backend/` folder** (server.js, package.json,
   README.md, .env.example, SETUP.md) to the repo.
   - Easiest no-terminal way: on the repo page click **Add file → Upload files**,
     drag the files in, and **Commit**.
   - ⚠ Do NOT upload a real `.env` file with your keys — keys go in Render (Step 4).

## Step 2 — Create the Render service
1. Sign up at **render.com** (you can log in with GitHub).
2. Dashboard → **New +** → **Web Service**.
3. Connect your GitHub and pick the `switchboard-sms` repo.

## Step 3 — Configure the service
Set these fields:
- **Runtime / Language:** Node
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Instance Type:** Free

## Step 4 — Add your environment variables
Scroll to **Environment Variables** and add each row (Add Environment Variable):

| Key                  | Value                                  |
|----------------------|----------------------------------------|
| `TWILIO_ACCOUNT_SID` | your Account SID (`AC…`)                |
| `TWILIO_AUTH_TOKEN`  | your Auth Token                         |
| `TWILIO_SENDER`      | `+1XXXXXXXXXX` (your Twilio number)     |
| `APP_SECRET`         | a long random string you make up        |
| `ALLOWED_ORIGIN`     | `*`  (tighten to your app URL later)    |

## Step 5 — Deploy
Click **Create Web Service**. Render installs and starts it (first build ~1–2 min).
When it's live, Render shows your URL at the top, like:

    https://switchboard-sms.onrender.com

**That is your server URL.**

## Step 6 — Test it
Open `https://YOUR-URL.onrender.com/health` in a browser.
You should see:

    {"ok":true}

## Step 7 — Connect the app
1. Open the Call Tracker app → sign-in screen.
2. Paste your URL into the **“SMS Backend (optional)”** field.
3. The dot turns green: **Live SMS**.
4. Enter your own (Twilio-verified) phone number → **Text me a code** → you get a real SMS.

---

### Notes
- **Free tier sleeps** after inactivity, so the first request after idle can take ~30s
  to wake. Fine for testing; upgrade to a paid instance for production.
- The login codes are stored in memory and clear if the server restarts — for production,
  add Redis (see README "Production hardening").
- **A2P 10DLC:** Twilio delivers to *verified* numbers immediately. To text any number
  freely, finish Brand + Campaign registration in the Twilio console.
