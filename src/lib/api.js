// One place for every data call. Uses Supabase when it is configured,
// otherwise keeps everything in this browser (demo mode).
import { supabase, demoMode } from './supabase.js';

export const ACTIVE_STATUSES = ['active', 'trialing'];

export function hasAccess(profile) {
  return !!profile && ACTIVE_STATUSES.includes(profile.subscription_status);
}

// ---------------- demo storage ----------------
const DEMO_KEY = 'ema-demo';
function demoRead() {
  try {
    return JSON.parse(localStorage.getItem(DEMO_KEY)) || { user: null, profile: null, logs: [] };
  } catch {
    return { user: null, profile: null, logs: [] };
  }
}
function demoWrite(data) {
  localStorage.setItem(DEMO_KEY, JSON.stringify(data));
  window.dispatchEvent(new Event('ema-demo-change'));
}

// ---------------- auth ----------------
export async function getUser() {
  if (demoMode) return demoRead().user;
  const { data } = await supabase.auth.getSession();
  return data.session?.user ?? null;
}

export function onAuthChange(callback) {
  if (demoMode) {
    const handler = () => callback(demoRead().user);
    window.addEventListener('ema-demo-change', handler);
    return () => window.removeEventListener('ema-demo-change', handler);
  }
  const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(session?.user ?? null));
  return () => data.subscription.unsubscribe();
}

export async function signUp(email, password, name) {
  if (demoMode) {
    const d = demoRead();
    d.user = { id: 'demo-user', email, user_metadata: { name } };
    d.profile = { id: 'demo-user', email, subscription_status: null };
    demoWrite(d);
    return { needsConfirmation: false };
  }
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { name }, emailRedirectTo: `${window.location.origin}/subscribe` },
  });
  if (error) throw error;
  return { needsConfirmation: !data.session };
}

export async function signIn(email, password) {
  if (demoMode) {
    const d = demoRead();
    if (!d.user || d.user.email !== email) {
      d.user = { id: 'demo-user', email, user_metadata: {} };
      d.profile = d.profile || { id: 'demo-user', email, subscription_status: null };
    }
    demoWrite(d);
    return;
  }
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

export async function resetPassword(email) {
  if (demoMode) return;
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/account`,
  });
  if (error) throw error;
}

export async function signOut() {
  if (demoMode) {
    const d = demoRead();
    d.user = null;
    demoWrite(d);
    return;
  }
  await supabase.auth.signOut();
}

// ---------------- profile & billing ----------------
export async function getProfile() {
  if (demoMode) return demoRead().profile;
  const user = await getUser();
  if (!user) return null;
  const { data, error } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (error) throw error;
  return data;
}

async function callFunction(name) {
  const { data } = await supabase.auth.getSession();
  const res = await fetch(`/api/${name}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${data.session?.access_token}` },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || 'Something went wrong. Please try again.');
  return body;
}

// Sends the client to Stripe's secure payment page.
export async function startCheckout() {
  if (demoMode) {
    const d = demoRead();
    d.profile = { ...d.profile, subscription_status: 'trialing' };
    demoWrite(d);
    return '/app?checkout=success';
  }
  const { url } = await callFunction('create-checkout-session');
  return url;
}

// Stripe's page where clients update their card, see invoices or cancel.
export async function openBillingPortal() {
  if (demoMode) {
    const d = demoRead();
    d.profile = { ...d.profile, subscription_status: null };
    demoWrite(d);
    return '/subscribe';
  }
  const { url } = await callFunction('create-portal-session');
  return url;
}

// ---------------- symptom logs ----------------
export async function listLogs(days = 90) {
  const since = new Date();
  since.setDate(since.getDate() - days);
  const sinceStr = toDateStr(since);
  if (demoMode) {
    return demoRead()
      .logs.filter((l) => l.log_date >= sinceStr)
      .sort((a, b) => a.log_date.localeCompare(b.log_date));
  }
  const { data, error } = await supabase
    .from('symptom_logs')
    .select('*')
    .gte('log_date', sinceStr)
    .order('log_date', { ascending: true });
  if (error) throw error;
  return data;
}

export async function saveLog(log) {
  if (demoMode) {
    const d = demoRead();
    d.logs = d.logs.filter((l) => l.log_date !== log.log_date).concat(log);
    demoWrite(d);
    return log;
  }
  const user = await getUser();
  const { data, error } = await supabase
    .from('symptom_logs')
    .upsert({ ...log, user_id: user.id }, { onConflict: 'user_id,log_date' })
    .select()
    .single();
  if (error) throw error;
  return data;
}

// Demo only: fills the last few weeks with example entries so the trend
// charts have something to show.
export function addSampleData() {
  const d = demoRead();
  const logs = [];
  for (let i = 27; i >= 1; i--) {
    const day = new Date();
    day.setDate(day.getDate() - i);
    const t = (27 - i) / 27;
    const wobble = (n) => Math.round(Math.sin(i * 1.7 + n) * 1.2);
    logs.push({
      log_date: toDateStr(day),
      hot_flushes: Math.max(0, Math.round(8 - t * 4 + wobble(1))),
      night_sweats: Math.max(0, Math.round(3 - t * 2 + wobble(2) / 2)),
      sleep_quality: clamp(Math.round(4 + t * 3 + wobble(3)), 0, 10),
      mood: clamp(Math.round(5 + t * 2 + wobble(4)), 0, 10),
      energy: clamp(Math.round(4 + t * 2 + wobble(5)), 0, 10),
      brain_fog: clamp(Math.round(6 - t * 3 + wobble(6)), 0, 10),
      aches: clamp(Math.round(4 - t + wobble(7)), 0, 10),
      bleeding: i % 26 === 3,
      notes: '',
      sample: true,
    });
  }
  const existing = new Set(d.logs.map((l) => l.log_date));
  d.logs = d.logs.concat(logs.filter((l) => !existing.has(l.log_date)));
  demoWrite(d);
}

export function toDateStr(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

function clamp(n, lo, hi) {
  return Math.min(hi, Math.max(lo, n));
}
