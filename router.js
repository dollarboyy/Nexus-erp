// Sidebar generation + page loading from /partials/<id>.html
import { $, esc, registerActions } from './ui.js';

// [id, label, icon, optional [badgeText, badgeClasses]]
export const NAV = [
  ['Overview', [['dashboard', 'Dashboard', '▦']]],
  ['Sales CRM', [['leads', 'Leads', '🎯', ['12', 'bg-accent']], ['customers', 'Customers', '🏢'], ['pipeline', 'Pipeline', '📈'], ['tasks', 'Tasks', '✅', ['5', 'bg-bad']]]],
  ['Finance', [['orders', 'Orders', '📦'], ['inventory', 'Inventory', '🗃', ['7', 'bg-bad']], ['invoices', 'Invoices', '🧾'], ['currency', 'Multi-Currency', '💱'], ['payments', 'Payments & A/R', '💳'], ['quotes', 'Quotes', '📄'], ['signature', 'Digital Signatures', '✍'], ['email', 'Email Notifications', '✉']]],
  ['Human Resources', [['employees', 'Employees', '👥'], ['attendance', 'Attendance', '🗓'], ['payroll', 'Payroll', '💰'], ['performance', 'Performance', '📊']]],
  ['Payments', [['mpesa', 'M-Pesa STK Push', '📱', ['Live', 'bg-ok']]]],
  ['Intelligence', [['ai', 'AI Assistant', '✦', ['Claude', 'bg-violet']]]],
  ['System', [['security', 'Security & Logs', '🛡'], ['supabase', 'Supabase Schema', '🗄']]],
];
const TITLES = Object.fromEntries(NAV.flatMap(([, items]) => items.map(([id, label]) => [id, label])));

const hooks = {};
export const onPage = (id, fn) => (hooks[id] ??= []).push(fn);
let current = 'dashboard', token = 0;
export const currentPage = () => current;
const cache = {};

export function renderNav() {
  $('nav').innerHTML = NAV.map(([group, items]) => `
    <div class="px-2 pt-3 pb-1.5 text-[10px] font-semibold tracking-[1.2px] uppercase text-tx3">${esc(group)}</div>
    ${items.map(([id, label, icon, b]) => `
      <button data-act="show-page" data-page="${id}" class="nav-btn w-full flex items-center gap-2.5 px-2.5 py-[9px] mb-px rounded-lg text-left text-[13.5px] font-medium text-tx2 hover:bg-bg3 hover:text-tx transition">
        <span class="w-4 text-center opacity-80">${icon}</span>${esc(label)}
        ${b ? `<span class="ml-auto ${b[1]} text-white text-[10px] font-bold px-1.5 py-px rounded-full">${b[0]}</span>` : ''}
      </button>`).join('')}`).join('');
}

async function loadPartial(id) {
  if (cache[id]) return cache[id];
  const r = await fetch(`partials/${id}.html`);
  if (!r.ok) throw new Error(r.status);
  return (cache[id] = await r.text());
}

export async function showPage(id) {
  const me = ++token;
  let html;
  try { html = await loadPartial(id); }
  catch { html = `<div class="text-center py-20 text-tx3"><div class="text-4xl mb-3">🚧</div><div class="font-bold text-tx mb-1">${esc(TITLES[id] || id)}</div>This page hasn't been migrated to partials/${esc(id)}.html yet.</div>`; }
  if (me !== token) return;                       // a newer navigation won
  current = id;
  $('content').innerHTML = html;
  $('topbar-title').textContent = TITLES[id] || id;
  document.querySelectorAll('.nav-btn').forEach((b) => {
    const on = b.dataset.page === id;
    b.classList.toggle('bg-accent-glow', on); b.classList.toggle('text-accent', on); b.classList.toggle('text-tx2', !on);
  });
  $('notif-panel').classList.add('hidden');
  $('sidebar').classList.add('-translate-x-full'); $('sidebar-overlay').classList.add('hidden');
  (hooks[id] || []).forEach((fn) => fn());
  document.dispatchEvent(new CustomEvent('nexus:page', { detail: id }));
}

registerActions({ 'show-page': (el) => showPage(el.dataset.page) });
