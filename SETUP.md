# Switching on paid memberships (website)

The app already has the membership screen built in. It uses **Memberstack**
(client sign-up and sign-in) connected to **Stripe** (payments). Once the two
IDs below are filled in, the Today, Journal, Graphs and Wellness tabs need an
active membership or trial.

> Never paste Stripe secret keys into the app, this repository or a chat.
> Memberstack connects to Stripe for you; the app only needs two public IDs.

## 1. Memberstack

1. Sign up at **memberstack.com** and create a new app called `EMA`.
2. **Connect Stripe:** in Memberstack go to **Settings → Payments / Stripe** and click **Connect Stripe**. Sign in to your Stripe account when asked. Start in **test mode**.
3. **Create the plan:** go to **Plans → Create plan → Paid plan**, named `EMA Membership`. Add a price:
   - **AU$19.99**, **recurring monthly**
   - **Free trial: 7 days**
   - If there is an option to require a card or payment method for the trial, **turn it on**, so the card is taken at sign-up and charged on day 8.
4. Copy two values:
   - **App ID** (Settings / Install code; starts with `app_`)
   - The price's **Price ID** (starts with `prc_`)
5. In **Settings → Domains**, add your website address (for example your Netlify address) so sign-in works there.
6. Turn on Memberstack's **customer portal** so members can update their card or cancel.

## 2. Put the IDs in the app

Open `index.html`, search for `EMA_MEMBERSHIP` and fill in the two blanks:

```js
var EMA_MEMBERSHIP = {
  buildFor: "web",
  memberstackAppId: "app_...",   // your App ID
  priceId: "prc_...",            // your Price ID
  ...
```

Save and commit. (Or send the two IDs to Claude and ask for them to be added.
They are public IDs, not secrets, so that's safe.)

## 3. Put the site online with Netlify

1. **app.netlify.com → Add new site → Import an existing project → GitHub → MenopauseEmpower**.
2. There is no build step; `netlify.toml` already tells Netlify to publish the files as they are. Click **Deploy**.
3. Copy the site address and add it in Memberstack (step 1.5).

## 4. Test

1. Open the site, tap **Start your free trial**, create an account and pay with Stripe's test card `4242 4242 4242 4242` (any future date, any CVC).
2. The locked tabs should open. In Stripe, **Customers** should show you with a **Trialing** subscription.
3. Check **More → My membership** lets you manage or cancel.

## 5. Go live

Switch Memberstack and Stripe to **live mode**, recreate the plan if Memberstack asks, update the Price ID in `index.html` if it changed, and do one real sign-up yourself.

## App Store and Google Play

The same `index.html` switches to in-app purchases when `buildFor` is set to `"store"`. Apple and Google require their own payment systems for subscriptions bought inside the app, so the store builds don't use Stripe.
