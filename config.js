// js/config.js
// Single source of truth for environment + session state.
// No secrets are committed here. Fill the values in your local copy only.

export const cfg = {
  // Supabase — paste from Supabase Dashboard > Project Settings > API
  // Leave empty to run in DEMO mode (no DB).
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: "",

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