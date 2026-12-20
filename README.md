# EMA app

A members-only menopause support web app: daily symptom tracking, trend charts,
an education library and clinic booking, sold as a monthly subscription with
a free trial (card taken up front).

**To get it running for paying clients, follow [SETUP.md](SETUP.md).**

## How it is built

- **React + Vite**, hosted on **Netlify**
- **Supabase** for logins and the database (row-level security: each member only sees their own data; only current members can add entries)
- **Stripe Checkout** for the subscription and trial, **Stripe customer portal** for card changes and cancellations
- Three Netlify functions in `netlify/functions/`: start checkout, open billing portal, and the Stripe webhook that keeps each member's access in step with Stripe

## Run it on a computer

```bash
npm install
npm run dev
```

With no `.env` file it runs in preview mode (no real accounts or payments).
Copy `.env.example` to `.env` and fill it in to connect real services.
