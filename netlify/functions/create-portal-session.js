// Opens Stripe's billing page, where members update their card,
// see invoices or cancel.
import { getCaller, getOrCreateCustomer, getStripe, json, siteUrl } from './_shared.js';

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'Method not allowed' });
  try {
    const user = await getCaller(req);
    if (!user) return json(401, { error: 'Please sign in again.' });
    const customer = await getOrCreateCustomer(user);
    const session = await getStripe().billingPortal.sessions.create({
      customer,
      return_url: `${siteUrl(req)}/account`,
    });
    return json(200, { url: session.url });
  } catch (err) {
    console.error('portal error', err);
    return json(500, { error: 'We could not open the billing page. Please try again.' });
  }
};
