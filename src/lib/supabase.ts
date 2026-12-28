import { createClient } from '@supabase/supabase-js';

const env = import.meta.env;
// The connected Supabase project is exposed through the NEXT_PUBLIC_* names; older VITE_*
// values in the environment can still point at a previous project, so they rank second.
const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL || env.VITE_SUPABASE_URL;
const supabaseKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  || env.VITE_SUPABASE_PUBLISHABLE_KEY
  || env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

/** Host of the active Supabase project, safe to log (never includes the key). */
export const supabaseHost = (() => {
  if (!supabaseUrl) return 'not-configured';
  try {
    return new URL(supabaseUrl).host;
  } catch {
    return 'invalid-url';
  }
})();

const clientUrl = supabaseUrl || 'https://not-configured.supabase.co';
const clientKey = supabaseKey || 'supabase-not-configured';

export const createIsolatedAuthClient = () => createClient(clientUrl, clientKey, {
  auth: { autoRefreshToken: false, detectSessionInUrl: false, persistSession: false },
});

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    autoRefreshToken: true,
    detectSessionInUrl: true,
    persistSession: true,
  },
});
