// js/modules/settings.js
// Settings page. Shows real connection state, never fake status.
import { sb, hasDB } from './supabase.js';
import { $, toast, registerActions } from './ui.js';
import { onPage } from './router.js';
import { cfg } from './config.js';

async function load() {
  const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
  set('set-mode', hasDB() ? 'LIVE — Supabase' : 'DEMO — Local');
  set('set-url', cfg.supabaseUrl && !cfg.supabaseUrl.includes('YOUR') ? cfg.supabaseUrl : 'Not configured');
  set('set-tables', 'leads, customers, quotes, orders, invoices, payments, employees, inventory');
  set('set-email', cfg.user?.email || 'Not signed in');
  set('set-user-id', cfg.user?.id || '—');
}

registerActions({
  'settings-test': async () => {
    const el = $('set-test-result');
    if (!hasDB()) {
      if (el) { el.textContent = 'DEMO mode — no Supabase configured'; el.style.color = 'var(--warn)'; }
      return;
    }
    if (el) el.textContent = 'Testing...';
    try {
      await sb('leads?select=id&limit=1');
      if (el) { el.textContent = 'Connected — leads table reachable'; el.style.color = 'var(--ok)'; }
      toast('Connection OK', 'green');
    } catch (e) {
      if (el) { el.textContent = `Failed: ${e.message}`; el.style.color = 'var(--bad)'; }
      toast(e.message || 'Connection failed', 'red');
    }
  },
});

onPage('settings', load);