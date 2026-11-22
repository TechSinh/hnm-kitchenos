import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://kbdiptqwriexfdmepofr.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtiZGlwdHF3cmlleGZkbWVwb2ZyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQ4ODM3MTYsImV4cCI6MjExMDQ1OTcxNn0.ymP_RIgNulZ31_Ss7BMZUtpwRVofedFaBzudF_lO_2g';

export const isSupabaseConfigured = true;

// Khởi tạo client cực kỳ cơ bản, không kích hoạt schema introspection
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false
  }
});