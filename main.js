import './config.js';
import './core/ui.js';
import { renderNav, showPage } from './core/router.js';
import { initSession } from './core/session.js';

// Feature modules register their own actions + page hooks on import.
import './modules/leads.js';
// (next batches) customers, pipeline, tasks, orders, invoices, payments, quotes,
// employees, attendance, payroll, performance, mpesa, currency, security, ai, signature

async function boot() {
  renderNav();
  initSession();
  const r = await fetch('partials/modals.html');          // all modal dialogs live here
  if (r.ok) document.getElementById('modals').innerHTML = await r.text();
  showPage('dashboard');
}
boot();
