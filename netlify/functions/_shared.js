// Shared helpers for the Netlify functions (server side only).
import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';

// Created on first use, so a missing setting gives a clear message in the
// Netlify function log instead of crashing.
function required(name, ...alternatives) {
  for (const key of [name, ...alternatives]) if (process.env[key]) return process.env[key];
  throw new Error(`Missing setting ${name}: add it in Netlify > Site configuration > Environment variables.`);
}

let stripeClient;
export function getStripe() {
  stripeClient ??= new Stripe(required('STRIPE_SECRET_KEY'));
  return stripeClient;
}

// Service-role client: bypasses row-level security, so only ever used here.
let adminClient;
export function getAdmin() {
  adminClient ??= createClient(
    required('VITE_SUPABASE_URL', 'SUPABASE_URL'),
    required('SUPABASE_SERVICE_ROLE_KEY'),
    { auth: { persistSession: false } }
  );
  return adminClient;
}

export function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

// Works out who is calling from the Supabase login token the app sends.
export async function getCaller(req) {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const { data, error } = await getAdmin().auth.getUser(token);
  if (error) return null;
  return data.user;
}

export function siteUrl(req) {
  return process.env.URL || new URL(req.url).origin;
}

// Finds this person's Stripe customer, creating one the first time.
export async function getOrCreateCustomer(user) {
  const { data: profile } = await getAdmin()
    .from('profiles')
    .select('stripe_customer_id')
    .eq('id', user.id)
    .maybeSingle();
  if (profile?.stripe_customer_id) return profile.stripe_customer_id;

  const customer = await getStripe().customers.create({
    email: user.email,
    name: user.user_metadata?.name || undefined,
    metadata: { supabase_user_id: user.id },
  });
  await getAdmin()
    .from('profiles')
    .upsert({ id: user.id, email: user.email, stripe_customer_id: customer.id });
  return customer.id;
}
