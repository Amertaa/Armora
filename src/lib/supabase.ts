import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
// Publishable key (sb_publishable_…); the legacy anon key also works.
// Never put a secret / service_role key in a VITE_ variable.
const key = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
  import.meta.env.VITE_SUPABASE_ANON_KEY
)?.trim();

export type ArmoraClient = SupabaseClient<Database>;

// Null until .env.local is filled in, so the landing page still works
// without a backend; shop pages show a "not connected" notice instead.
export const supabase: ArmoraClient | null =
  url && key ? createClient<Database>(url, key) : null;
