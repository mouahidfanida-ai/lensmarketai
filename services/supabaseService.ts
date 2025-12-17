
import { createClient } from '@supabase/supabase-js';

// NOTE: In a real app, these come from process.env
// For this demo structure, if you haven't set them up, the app will fallback to Local Mock Mode.
const SUPABASE_URL = process.env.REACT_APP_SUPABASE_URL || 'https://mnsnfrhibbrezztikfid.supabase.co';
const SUPABASE_ANON_KEY = process.env.REACT_APP_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1uc25mcmhpYmJyZXp6dGlrZmlkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU5NDEzNDYsImV4cCI6MjA4MTUxNzM0Nn0.p5BDEfxiPgmppb9hyFJiH08GcJ_MtB7VTGXCBWk9eGg';

export const supabase = (SUPABASE_URL && SUPABASE_ANON_KEY) 
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) 
  : null;

export const isSupabaseConfigured = () => !!supabase;
