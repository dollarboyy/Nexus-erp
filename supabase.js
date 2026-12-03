import { cfg } from '../config.js';
export const hasDB = () => !!(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY);

export async function sb(path, { method = 'GET', body, prefer = 'return=representation' } = {}) {
  const res = await fetch(`${cfg.SUPABASE_URL}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: cfg.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${cfg.accessToken || cfg.SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
      Prefer: prefer,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e.message || e.hint || `HTTP ${res.status}`);
  }
  return method === 'DELETE' ? true : res.json().catch(() => ({}));
}
