import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// With no Supabase keys the app runs in demo mode: accounts and logs are kept
// in this browser only and payments are simulated. Handy for previewing.
export const demoMode = !url || !anonKey;

export const supabase = demoMode ? null : createClient(url, anonKey);
