// js/main.js
// App entry point. Boots session -> modals -> router -> first page.
import { $, registerActions } from './ui.js';
import { navigate, renderNav } from './router.js';
import { restoreSession } from './session.js';
import './leads.js'; // registers Leads actions + onPage hook
import './dashboard.js';
import './customers.js';
import './quotes.js';
import './orders.js';
import './invoices.js';
import './payments.js';
import './employees.js';
import './inventory.js';
import './reports.js';
import './settings.js';

async function loadModals() {
  try {
    const res = await fetch('partials/modals.html');
    if (!res.ok) return;
    const el = $('modals');
    if (el) el.innerHTML = await res.text();
  } catch {
    // Modals are optional until their module loads — Leads will still render.
  }
}

async function boot() {
  renderNav();
  await loadModals();

  const loggedIn = await restoreSession().catch(() => false);
  if (loggedIn) {
    $('login-screen')?.classList.add('hidden');
    await navigate('dashboard');
  } else {
    $('login-screen')?.classList.remove('hidden');
    // Load dashboard behind the login overlay so it is ready after sign-in
    await navigate('dashboard');
  }
}

// Close notifications when clicking outside
document.addEventListener('click', (e) => {
  const panel = $('notif-panel');
  if (!panel || panel.classList.contains('hidden')) return;
  if (e.target.closest('[data-act="toggle-notif"]') || e.target.closest('#notif-panel')) return;
  panel.classList.add('hidden');
});

boot();