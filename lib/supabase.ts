import { createClient } from '@supabase/supabase-js';

// Helper to safely get environment variables with fallbacks
const getEnv = (key: string) => {
  // 1. Try to access import.meta.env (Vite standard) safely
  try {
    const meta = import.meta as any;
    if (meta && meta.env && meta.env[key]) {
      return meta.env[key];
    }
  } catch (e) {
    // Ignore errors accessing import.meta
  }

  // 2. Fallbacks from your project configuration
  if (key === 'VITE_SUPABASE_URL') return 'https://tnlgyfafvvkgtwdlwtrn.supabase.co';
  if (key === 'VITE_SUPABASE_ANON_KEY') return 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRubGd5ZmFmdnZrZ3R3ZGx3dHJuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg3NDA0NjUsImV4cCI6MjA4NDMxNjQ2NX0.a6WwV9dANNUmBxURT4tuFldVD_gT3cL9Txj87fbZLwY';

  return '';
};

const supabaseUrl = getEnv('VITE_SUPABASE_URL');
const supabaseAnonKey = getEnv('VITE_SUPABASE_ANON_KEY');

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase credentials missing. App may not function correctly.');
}

// Create the Supabase client
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co', 
  supabaseAnonKey || 'placeholder'
);