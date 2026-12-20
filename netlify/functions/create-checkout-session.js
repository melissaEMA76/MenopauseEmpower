// Starts a Stripe Checkout page for the monthly membership.
import { getAdmin, getCaller, getOrCreateCustomer, getStripe, json, siteUrl } from './_shared.js';

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'Method not allowed' });
  try {
    const user = await getCaller(req);
    if (!user) return json(401, { error: 'Please sign in again.' });

    const customer = await getOrCreateCustomer(user);

    // Only offer the free trial to people who have never subscribed before.
    const { data: profile } = await getAdmin()
      .from('profiles')
      .select('had_trial')
      .eq('id', user.id)
      .maybeSingle();
    const trialDays = Number(process.env.TRIAL_DAYS || 0);
    const offerTrial = trialDays > 0 && !profile?.had_trial;

    const base = siteUrl(req);
    const session = await getStripe().checkout.sessions.create({
      mode: 'subscription',
      customer,
      client_reference_id: user.id,
      line_items: [{ price: process.env.STRIPE_PRICE_ID, quantity: 1 }],
      subscription_data: {
        metadata: { supabase_user_id: user.id },
        ...(offerTrial
          ? {
              trial_period_days: trialDays,
              trial_settings: { end_behavior: { missing_payment_method: 'cancel' } },
            }
          : {}),
      },
      // Always take a card up front, even during the free trial. Stripe
      // charges it automatically when the trial ends unless they cancel.
      payment_method_collection: 'always',
      allow_promotion_codes: true,
      success_url: `${base}/app?checkout=success`,
      cancel_url: `${base}/subscribe?checkout=cancelled`,
    });

    return json(200, { url: session.url });
  } catch (err) {
    console.error('checkout error', err);
    return json(500, { error: 'We could not open the payment page. Please try again.' });
  }
};
