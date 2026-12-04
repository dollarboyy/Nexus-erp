// js/core/router.js
// Navigation + partial loading. No emojis — nav icons are inline SVG.
import { $, closeAllModals } from './ui.js';

// --- NAV definition ---
// id = partial file name (partials/<id>.html) + onPage key.
// group = sidebar section header.
const ICON = {
  grid: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8M16 17H8M10 9H8"/>',
  cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
  dollar: '<path d="M12 2v20"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  briefcase: '<path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect x="2" y="6" width="20" height="14" rx="2"/>',
  calendar: '<path d="M8 2v4M16 2v4"/><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M3 10h18"/>',
  chart: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="m7 14 4-4 3 3 5-6"/>',
  settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
};

export const NAV = [
  { group: 'Overview' },
  { id: 'dashboard', label: 'Dashboard', icon: 'grid', group: 'Overview' },
  { group: 'Sales' },
  { id: 'leads', label: 'Leads', icon: 'users', group: 'Sales' },
  { id: 'customers', label: 'Customers', icon: 'users', group: 'Sales' },
  { id: 'quotes', label: 'Quotes', icon: 'file', group: 'Sales' },
  { id: 'orders', label: 'Sales Orders', icon: 'cart', group: 'Sales' },
  { group: 'Finance' },
  { id: 'invoices', label: 'Invoices', icon: 'file', group: 'Finance' },
  { id: 'payments', label: 'Payments', icon: 'dollar', group: 'Finance' },
  { id: 'expenses', label: 'Expenses', icon: 'dollar', group: 'Finance' },
  { group: 'Inventory' },
  { id: 'products', label: 'Products', icon: 'box', group: 'Inventory' },
  { id: 'inventory', label: 'Inventory', icon: 'box', group: 'Inventory' },
  { id: 'purchase-orders', label: 'Purchase Orders', icon: 'cart', group: 'Inventory' },
  { group: 'People' },
  { id: 'employees', label: 'Employees', icon: 'users', group: 'People' },
  { id: 'payroll', label: 'Payroll', icon: 'dollar', group: 'People' },
  { id: 'leave', label: 'Leave', icon: 'calendar', group: 'People' },
  { id: 'attendance', label: 'Attendance', icon: 'calendar', group: 'People' },
  { group: 'Operations' },
  { id: 'projects', label: 'Projects', icon: 'briefcase', group: 'Operations' },
  { id: 'tasks', label: 'Tasks', icon: 'file', group: 'Operations' },
  { group: 'System' },
  { id: 'reports', label: 'Reports', icon: 'chart', group: 'System' },
  { id: 'settings', label: 'Settings', icon: 'settings', group: 'System' },
  { id: 'audit-log', label: 'Audit Log', icon: 'file', group: 'System' },
];

const hooks = {};
export const onPage = (id, fn) => { hooks[id] = fn; };

let current = 'dashboard';
export const getCurrentPage = () => current;

function navIcon(name) {
  return `<svg class="w-[18px] h-[18px] flex-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[name] || ICON.grid}</svg>`;
}

export function renderNav() {
  const el = $('nav');
  if (!el) return;
  let lastGroup = '';
  el.innerHTML = NAV.map((item) => {
    if (!item.id) return ''; // group header handled below via lookahead
    const header = item.group !== lastGroup ? `<div class="px-3 pt-4 pb-1 text-[10px] font-bold tracking-widest uppercase text-tx3">${item.group}</div>` : '';
    lastGroup = item.group;
    const active = item.id === current;
    return `${header}<button data-nav="${item.id}" class="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13.5px] font-medium transition ${active ? 'bg-accent text-white' : 'text-tx2 hover:bg-bg3 hover:text-tx'}">${navIcon(item.icon)}<span>${item.label}</span></button>`;
  }).join('');
}

export async function navigate(id) {
  if (!NAV.some((n) => n.id === id)) id = 'dashboard';
  current = id;
  closeAllModals();
  $('notif-panel')?.classList.add('hidden');
  const meta = NAV.find((n) => n.id === id);
  const title = $('topbar-title');
  if (title) title.textContent = meta?.label || 'Dashboard';
  renderNav();
  const content = $('content');
  if (!content) return;
  try {
    const res = await fetch(`${id}.html`);
    if (!res.ok) throw new Error('Page not found');
    content.innerHTML = await res.text();
  } catch {
    content.innerHTML = `<div class="bg-bg2 border border-line rounded-xl p-8 text-center"><div class="font-bold mb-1">Page coming soon</div><div class="text-[13px] text-tx3">The ${meta?.label || id} module is being built.</div></div>`;
  }
  await hooks[id]?.();
  // Close mobile sidebar after navigation
  if (window.innerWidth < 768) {
    $('sidebar')?.classList.add('-translate-x-full');
    $('sidebar-overlay')?.classList.add('hidden');
  }
  window.scrollTo({ top: 0 });
}

// Sidebar nav clicks (delegated, survives re-render)
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-nav]');
  if (btn) navigate(btn.dataset.nav);
});