// Stripe calls this whenever a subscription starts, renews, changes or ends.
// It keeps each member's access in Supabase in step with Stripe.
import { getAdmin, getStripe, json } from './_shared.js';

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'Method not allowed' });

  const body = await req.text();
  let event;
  try {
    event = await getStripe().webhooks.constructEventAsync(
      body,
      req.headers.get('stripe-signature'),
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.error('webhook signature failed', err.message);
    return json(400, { error: 'Invalid signature' });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object;
        if (session.mode === 'subscription' && session.subscription) {
          const sub = await getStripe().subscriptions.retrieve(session.subscription);
          await saveSubscription(sub, session.client_reference_id);
        }
        break;
      }
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
      case 'customer.subscription.paused':
      case 'customer.subscription.resumed':
        await saveSubscription(event.data.object);
        break;
      default:
        break;
    }
    return json(200, { received: true });
  } catch (err) {
    console.error('webhook handling failed', err);
    return json(500, { error: 'Webhook handling failed' });
  }
};

async function saveSubscription(sub, userIdHint) {
  const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id;
  let userId = userIdHint || sub.metadata?.supabase_user_id;

  if (!userId) {
    const { data } = await getAdmin()
      .from('profiles')
      .select('id')
      .eq('stripe_customer_id', customerId)
      .maybeSingle();
    userId = data?.id;
  }
  if (!userId) {
    console.warn('No member found for Stripe customer', customerId);
    return;
  }

  // Newer Stripe API versions keep the period end on the subscription item.
  const periodEnd = sub.items?.data?.[0]?.current_period_end ?? sub.current_period_end;
  const update = {
    id: userId,
    stripe_customer_id: customerId,
    stripe_subscription_id: sub.id,
    subscription_status: sub.status,
    current_period_end: periodEnd ? new Date(periodEnd * 1000).toISOString() : null,
    cancel_at_period_end: !!sub.cancel_at_period_end,
    updated_at: new Date().toISOString(),
  };
  if (sub.trial_start) update.had_trial = true;

  const { error } = await getAdmin().from('profiles').upsert(update);
  if (error) throw error;
}
