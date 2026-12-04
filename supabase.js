// js/core/supabase.js
// Thin wrapper around Supabase PostgREST (plain fetch, no SDK).
import { cfg, isDemo } from '../config.js';

// True when Supabase is configured. False = DEMO mode (local arrays).
export const hasDB = () => !isDemo();

// Build headers for every request.
// - apikey: always the anon key (Supabase requires it)
// - Authorization: user access token when logged in, else anon key
function headers(extra = {}) {
  return {
    apikey: cfg.SUPABASE_ANON_KEY,
    Authorization: `Bearer ${cfg.accessToken || cfg.SUPABASE_ANON_KEY}`,
    'Content-Type': 'application/json',
    Prefer: 'return=representation',
    ...extra,
  };
}

/**
 * sb(path, options)
 * Example: sb('leads?select=*&order=created_at.desc')
 *          sb('leads', { method: 'POST', body: { company_name: 'Acme' } })
 *          sb('leads?id=eq.123', { method: 'PATCH', body: { stage: 'converted' } })
 *          sb('leads?id=eq.123', { method: 'DELETE' })
 * Returns parsed JSON. Throws on HTTP error with Supabase message.
 */
export async function sb(path, { method = 'GET', body, headers: extraHeaders } = {}) {
  if (isDemo()) throw new Error('Supabase not configured — running in DEMO mode.');
  const res = await fetch(`${cfg.SUPABASE_URL}/rest/v1/${path}`, {
    method,
    headers: headers(extraHeaders),
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) throw new Error(data?.message || data?.msg || `Request failed (${res.status})`);
  return data;
}

// Supabase Auth endpoint helper (login / refresh / logout).
export async function auth(path, body) {
  const res = await fetch(`${cfg.SUPABASE_URL}/auth/v1/${path}`, {
    method: 'POST',
    headers: {
      apikey: cfg.SUPABASE_ANON_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error_description || data.msg || 'Auth request failed');
  return data;
}