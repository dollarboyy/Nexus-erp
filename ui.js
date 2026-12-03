// Shared UI helpers + ONE delegated event system (no inline onclick needed).
export const $ = (id) => document.getElementById(id);
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = (n) => '$' + (parseFloat(n) || 0).toLocaleString('en', { maximumFractionDigits: 0 });

// Tailwind class strings reused by JS-rendered rows
export const C = {
  th: 'px-3.5 py-2.5 text-left text-[11px] font-semibold tracking-wide uppercase text-tx3 border-b border-line',
  td: 'px-3.5 py-3 border-b border-line text-tx2',
  tdMain: 'px-3.5 py-3 border-b border-line text-tx font-medium',
  btn: 'inline-flex items-center gap-1.5 rounded-lg px-3 py-[5px] text-xs font-semibold transition whitespace-nowrap',
  primary: 'bg-accent text-white hover:bg-accent2',
  ghost: 'bg-bg3 text-tx2 border border-line hover:border-accent hover:text-accent',
  danger: 'bg-bad-bg text-bad hover:opacity-80',
};
export const btn = (v = 'ghost') => `${C.btn} ${C[v]}`;

const BADGE = { green: 'text-ok bg-ok-bg', red: 'text-bad bg-bad-bg', yellow: 'text-warn bg-warn-bg', blue: 'text-accent bg-accent-glow', purple: 'text-violet bg-violet-bg', grey: 'text-tx3 bg-bg4' };
export const badge = (color, text) =>
  `<span class="inline-flex items-center gap-1 rounded-full px-2 py-[3px] text-[11.5px] font-semibold ${BADGE[color] || BADGE.grey}"><i class="w-[5px] h-[5px] rounded-full bg-current"></i>${esc(text)}</span>`;

export function toast(msg, color = 'accent') {
  const b = { green: 'border-l-ok', red: 'border-l-bad', yellow: 'border-l-warn', accent: 'border-l-accent' }[color] || 'border-l-accent';
  const t = document.createElement('div');
  t.className = `bg-bg2 border border-line border-l-4 ${b} rounded-xl px-5 py-3.5 text-sm font-semibold shadow-2xl max-w-xs animate-fade-in transition-opacity`;
  t.textContent = msg;
  $('toasts').append(t);
  setTimeout(() => { t.classList.add('opacity-0'); setTimeout(() => t.remove(), 300); }, 3500);
}

export const openModal = (id) => $(id)?.classList.add('open');
export const closeModal = (id) => $(id)?.classList.remove('open');

// Toggle <prefix>-loading / -empty / -table-wrap. state: 'loading' | 'empty' | 'table'
export function setState(prefix, state) {
  [['loading', 'loading'], ['empty', 'empty'], ['table-wrap', 'table']].forEach(([suf, st]) =>
    $(`${prefix}-${suf}`)?.classList.toggle('hidden', state !== st));
}

// ── Event delegation: data-act (click), data-change (change), data-submit (form submit) ──
const actions = {};
export const registerActions = (o) => Object.assign(actions, o);

document.addEventListener('click', (e) => {
  if (e.target.matches?.('[data-modal]')) return closeModal(e.target.id);   // click on backdrop
  const el = e.target.closest('[data-act]');
  if (el) actions[el.dataset.act]?.(el, e);
});
document.addEventListener('change', (e) => {
  const el = e.target.closest('[data-change]');
  if (el) actions[el.dataset.change]?.(el, e);
});
document.addEventListener('submit', (e) => {
  const f = e.target.closest('[data-submit]');
  if (f) { e.preventDefault(); actions[f.dataset.submit]?.(f, e); }
});

registerActions({
  'open-modal': (el) => openModal(el.dataset.target),
  'close-modal': (el) => closeModal(el.dataset.target),
});
