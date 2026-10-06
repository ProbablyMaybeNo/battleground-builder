import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

export const accountConfigured = Boolean(url && key);
export const googleAuthConfigured = import.meta.env.VITE_GOOGLE_AUTH_ENABLED?.trim().toLowerCase() === 'true';
export const supabase = accountConfigured
  ? createClient(url, key, {
      auth: {
        flowType: 'pkce',
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export const accountConfigMessage = 'Online account access is not available yet. Please try again later or contact support.';
