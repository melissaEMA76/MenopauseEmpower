# Setting up the EMA app

This takes about 30 to 45 minutes and can all be done from an iPad or laptop
browser. You will set up three services:

| Service | What it does | Cost to start |
|---|---|---|
| **Supabase** | Client accounts and their symptom logs | Free plan |
| **Stripe** | Takes payment: $19.99/month after a 7-day free trial | Per-transaction fees only |
| **Netlify** | Hosts the website and connects everything | Free plan |

> **Never paste secret keys into a chat, email or this repository.** They only go into Netlify's settings (step 3).

Keep a private note open as you go. You will copy these values into it:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (secret)
- `STRIPE_SECRET_KEY` (secret)
- `STRIPE_PRICE_ID`
- `STRIPE_WEBHOOK_SECRET` (secret)

---

## 1. Supabase (accounts and data)

1. Go to **supabase.com**, sign up and click **New project**. Name it `ema-app`, choose the region closest to most of your clients and set a strong database password (save it somewhere safe).
2. When the project is ready, open **SQL Editor** in the left menu, then **New query**.
3. Open the file `supabase/schema.sql` in this repository, copy all of it, paste it into the editor and press **Run**. You should see "Success".
4. Go to **Project Settings → API** (or **Data API** / **API Keys**). Copy:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon / public** key → `VITE_SUPABASE_ANON_KEY`
   - **service_role** key → `SUPABASE_SERVICE_ROLE_KEY` (secret: it can read everyone's data)

You will come back to Supabase in step 4 to add your website address.

## 2. Stripe (payments)

Do this in **Test mode** first (the toggle at the top right of the Stripe dashboard) so you can try it with a test card. Repeat it in live mode when you are ready to launch.

1. **Create the membership product.** Go to **Product catalogue → Add product**.
   - Name: `EMA Membership`
   - Pricing: **Recurring**, **$19.99**, **Monthly**, in your currency
   - Save, then open the price and copy its **Price ID** (starts with `price_`) → `STRIPE_PRICE_ID`
   - Do not add a trial here. The app adds the 7-day trial itself, and only for people who have never had one.
2. **Get your secret key.** Go to **Developers → API keys** and copy the **Secret key** (starts with `sk_test_` in test mode) → `STRIPE_SECRET_KEY`.
3. **Turn on the customer billing page.** Go to **Settings → Billing → Customer portal** and click **Activate** (or **Save**). Allow customers to **update payment methods**, **view invoices** and **cancel subscriptions**. This is the page clients reach from **Account → Manage billing or cancel**.
4. (Recommended) Go to **Settings → Billing → Subscriptions and emails** and turn on emails for failed payments, and the reminder before a free trial ends if it is offered for your account.

The webhook secret comes in step 5, once the site has a web address.

## 3. Netlify (the website)

1. Go to **app.netlify.com → Add new site (or project) → Import an existing project → GitHub**, and choose **MenopauseEmpower**.
2. Netlify reads the settings from `netlify.toml`. Leave the build settings as they are and click **Deploy**.
3. Go to **Site configuration → Environment variables → Add a variable** and add each of these:

   | Key | Value |
   |---|---|
   | `VITE_SUPABASE_URL` | from step 1 |
   | `VITE_SUPABASE_ANON_KEY` | from step 1 |
   | `SUPABASE_SERVICE_ROLE_KEY` | from step 1 (mark it **secret** if offered) |
   | `STRIPE_SECRET_KEY` | from step 2 (secret) |
   | `STRIPE_PRICE_ID` | from step 2 |
   | `TRIAL_DAYS` | `7` |
   | `VITE_TRIAL_DAYS` | `7` |
   | `VITE_PRICE_LABEL` | `$19.99 / month` |
   | `VITE_PRICE_SHORT` | `$19.99` |
   | `VITE_BOOKING_URL` | your clinic's booking page address |

4. Go to **Deploys → Trigger deploy → Deploy site** so the new settings are used.
5. Copy your site's address, for example `https://ema-app.netlify.app`. You can add your own domain later under **Domain management**.

## 4. Tell Supabase your website address

In Supabase go to **Authentication → URL Configuration**:

- **Site URL**: your Netlify address
- **Redirect URLs**: add `https://YOUR-SITE/**`

This makes sign-up confirmation and password reset emails link back to your site.

## 5. Connect Stripe back to the site (webhook)

This is how the app finds out that someone has paid, renewed or cancelled.

1. In Stripe go to **Developers → Webhooks → Add endpoint** (it may say **Add destination**).
2. Endpoint URL: `https://YOUR-SITE/.netlify/functions/stripe-webhook`
3. Choose these events:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `customer.subscription.paused`
   - `customer.subscription.resumed`
4. Save, then click **Reveal** under **Signing secret** (starts with `whsec_`) → `STRIPE_WEBHOOK_SECRET`.
5. Add `STRIPE_WEBHOOK_SECRET` in Netlify's environment variables and trigger a deploy again.

## 6. Test it

1. Open your site and click **Start your 7-day free trial**.
2. Create an account. If Supabase asks you to confirm your email, click the link in the email.
3. On the payment page use Stripe's test card `4242 4242 4242 4242`, any future expiry date, any CVC and any postcode.
4. You should come back to **How are you today?**. Save an entry and check **Trends**.
5. Go to **Account → Manage billing or cancel** and check the Stripe page opens.
6. In Stripe, **Customers** should show the test client with a **Trialing** subscription.

## 7. Go live

1. In Stripe, switch off **Test mode** and repeat step 2 (product, secret key, customer portal) and step 5 (webhook) in live mode.
2. In Netlify, replace `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID` and `STRIPE_WEBHOOK_SECRET` with the live values, then trigger a deploy.
3. Sign up once yourself with a real card to check, then cancel from **Account**.

## How the trial and payment work

- A client creates an account, then enters their card on Stripe's secure checkout page. **The card is required to start the trial.**
- They are not charged for 7 days. On day 8 Stripe charges $19.99, then the same every month.
- If they cancel during the trial (Account → Manage billing or cancel), they are never charged.
- Each person only gets one free trial. If they come back later, they pay from day one.
- If a payment fails, access pauses until they update their card. Their history is kept.

## Previewing without any accounts

If the Supabase settings are missing, the app runs in **preview mode**: a banner says so, nothing is charged and data stays in that browser. That's useful for showing someone the app before it is connected.

## Changing things

- **Symptoms tracked:** `src/lib/symptoms.js` (and add matching columns in `supabase/schema.sql`)
- **Education articles:** `src/content/articles.js`
- **Clinic services and wording:** `src/config.js`
- **Colours and fonts:** the top of `src/styles.css`
