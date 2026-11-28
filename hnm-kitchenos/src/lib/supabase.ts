import { createClient } from '@supabase/supabase-js';

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env || {};

const supabaseUrl =
  env.VITE_SUPABASE_URL || 'https://kbdiptqwriexfdmepofr.supabase.co';
const supabaseAnonKey =
  env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtiZGlwdHF3cmlleGZkbWVwb2ZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ4ODM3MTYsImV4cCI6MjExMDQ1OTcxNn0.ymP_RIgNulZ31_Ss7BMZUtpwRVofedFaBzudF_lO_2g';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});