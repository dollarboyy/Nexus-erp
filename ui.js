// js/core/ui.js
// DOM helpers + toast + modal + delegated actions.
// No emojis. Icons are inline SVG. Currency comes from cfg.CURRENCY (KES).
import { cfg } from '../config.js';

export const $ = (id) => document.getElementById(id);

// Table cell classes — shared by all modules so tables look identical.
export const C = {
  tdMain: 'px-3.5 py-2.5 font-medium text-tx',
  td: 'px-3.5 py-2.5 text-tx2',
};

// Escape user input before injecting into HTML (XSS protection).
export const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Money: fmt(125000) -> "KES 125,000" — uses cfg.CURRENCY, never "$".
export const fmt = (n) =>
  `${cfg.CURRENCY} ${Number(n || 0).toLocaleString('en-KE', { maximumFractionDigits: 0 })}`;

// Date: fmtDate('2026-12-03') -> "03 Dec 2026"
export const fmtDate = (d) => {
  if (!d) return '—';
  const dt = new Date(d);
  return Number.isNaN(dt.getTime()) ? '—' : dt.toLocaleDateString('en-KE', { day: '2-digit', month: 'short', year: 'numeric' });
};

// Button styles shared by all modules.
export const btn = (kind = 'ghost') =>
  ({
    ghost: 'inline-flex items-center gap-1.5 rounded-lg px-3 py-[5px] text-xs font-semibold bg-bg3 text-tx2 border border-line hover:border-accent hover:text-accent transition',
    primary: 'inline-flex items-center gap-1.5 rounded-lg px-3 py-[5px] text-xs font-semibold bg-accent text-white hover:bg-accent2 transition',
    danger: 'inline-flex items-center gap-1.5 rounded-lg px-3 py-[5px] text-xs font-semibold bg-bad-bg text-bad border border-line hover:border-bad transition',
  }[kind] || '');

// Status badge. color: grey | blue | green | purple | red | yellow
export const badge = (color, label) => {
  const map = {
    grey: 'bg-bg3 text-tx2',
    blue: 'bg-accent/10 text-accent',
    green: 'bg-ok-bg text-ok',
    purple: 'bg-violet-bg text-violet',
    red: 'bg-bad-bg text-bad',
    yellow: 'bg-warn-bg text-warn',
  };
  return `<span class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${map[color] || map.grey}"><span class="w-1.5 h-1.5 rounded-full bg-current"></span>${esc(label)}</span>`;
};

// Toast. type: green | red | yellow | blue. No emojis — color bar only.
export const toast = (msg, type = 'blue') => {
  const el = document.createElement('div');
  const colors = { green: 'border-ok text-ok', red: 'border-bad text-bad', yellow: 'border-warn text-warn', blue: 'border-accent text-accent' };
  el.className = `bg-bg2 border border-line2 border-l-4 ${colors[type] || colors.blue} rounded-lg px-4 py-3 text-[13px] shadow-2xl animate-fade-in max-w-[340px]`;
  el.textContent = msg;
  $('toasts')?.appendChild(el);
  setTimeout(() => el.remove(), 3500);
};

// Show one state: 'loading' | 'empty' | 'table'.
// Expects ids: <prefix>-loading, <prefix>-empty, <prefix>-table-wrap
export function setState(prefix, state) {
  ['loading', 'empty', 'table'].forEach((s) => {
    const wrap = $(`${prefix}-${s === 'table' ? 'table-wrap' : s}`);
    if (wrap) wrap.classList.toggle('hidden', s !== state);
  });
}

export const openModal = (id) => $(id)?.classList.add('open');
export const closeModal = (id) => $(id)?.classList.remove('open');
export const closeAllModals = () => document.querySelectorAll('[data-modal].open').forEach((m) => m.classList.remove('open'));

// --- Delegated actions ---
// Modules register: registerActions({ 'lead-save': (el, e) => {...} })
// HTML uses: <button data-act="lead-delete" data-id="123">, <select data-change="leads-filter">, <form data-submit="lead-save">
const actions = {};

export function registerActions(map) {
  Object.assign(actions, map);
}

function runAction(name, el, e) {
  const fn = actions[name];
  if (!fn) return;
  const out = fn(el, e);
  if (out instanceof Promise) out.catch((err) => toast(err.message || 'Action failed', 'red'));
}

document.addEventListener('click', (e) => {
  // Click on modal backdrop closes that modal
  const backdrop = e.target.closest('[data-modal]');
  if (backdrop && e.target === backdrop) return closeModal(backdrop.id);
  // Close modal button
  const closer = e.target.closest('[data-act="close-modal"]');
  if (closer) return closeModal(closer.dataset.target);
  // Open modal button
  const opener = e.target.closest('[data-act="open-modal"]');
  if (opener) return openModal(opener.dataset.target);
  // Any registered action
  const act = e.target.closest('[data-act]');
  if (act) runAction(act.dataset.act, act, e);
});

document.addEventListener('change', (e) => {
  const el = e.target.closest('[data-change]');
  if (el) runAction(el.dataset.change, el, e);
});

document.addEventListener('submit', (e) => {
  const form = e.target.closest('[data-submit]');
  if (!form) return;
  e.preventDefault();
  runAction(form.dataset.submit, form, e);
});

// Theme helpers — used by session.js / main.js
export function applyTheme(theme) {
  document.documentElement.classList.toggle('light', theme === 'light');
  $('theme-icon-moon')?.classList.toggle('hidden', theme === 'light');
  $('theme-icon-sun')?.classList.toggle('hidden', theme !== 'light');
  localStorage.setItem('nexus-theme', theme);
}