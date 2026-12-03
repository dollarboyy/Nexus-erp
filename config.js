// Fill these in (anon key is public by design; RLS protects the data).
export const cfg = {
  SUPABASE_URL: window.SUPABASE_URL || '',
  SUPABASE_ANON_KEY: window.SUPABASE_ANON_KEY || '',
  accessToken: null,                 // set after login so RLS sees the real user
  // Demo-only login used when SUPABASE_URL is empty. DELETE before going live.
  DEMO: { email: 'elijah@nexuserp.com', password: 'Admin1234!' },
};
