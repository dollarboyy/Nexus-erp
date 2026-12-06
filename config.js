// config.js
// Single source of truth for environment + session state.
// No secrets are committed here. Values come from .env / Vercel env vars.

export const cfg = {
  // From Vite env - set in .env.development locally, and in Vercel dashboard for prod
  SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL || "https://eethpxzxjghwflfvdgmk.supabase.co",
  SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_DnshtPsg2ghqCMZms2F7Jg_w2XGP0DE",

  // Aliases - in case any file uses lowercase names
  supabaseUrl: import.meta.env.VITE_SUPABASE_URL || "https://eethpxzxjghwflfvdgmk.supabase.co",
  supabaseKey: import.meta.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_DnshtPsg2ghqCMZms2F7Jg_w2XGP0DE",
  env: import.meta.env.VITE_ENV || 'production',

  // In-memory session. Set by core/session.js after login.
  // Never store the access token in this file.
  accessToken: null,
  refreshToken: null,
  user: null,

  // App defaults
  CURRENCY: "KES",
  APP_NAME: "NEXUS ERP",
};

// localStorage keys used across the app
export const LS = {
  THEME: "nexus-theme",
  SESSION: "nexus-session",
};

// Demo mode flag — true when Supabase is not configured.
// Demo data lives in each module (e.g. modules/leads.js), not here.
export const isDemo = () => !cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY;
export const inDemoMode = () => isDemo();