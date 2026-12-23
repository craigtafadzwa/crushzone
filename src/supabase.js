import { createClient } from "@supabase/supabase-js";

export const supabaseProjectId = "pvklocgvhrdvlcssgxny";
export const supabaseUrl =
  import.meta.env.VITE_SUPABASE_URL ||
  `https://${supabaseProjectId}.supabase.co`;
const supabaseKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabaseConfigured = Boolean(supabaseUrl && supabaseKey);
export const supabase = supabaseConfigured
  ? createClient(supabaseUrl, supabaseKey)
  : null;
