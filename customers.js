// js/modules/customers.js
// Customers module. DEMO array only used when Supabase is not configured.
import { sb, hasDB } from './supabase.js';
import { $, C, btn, badge, esc, fmt, toast, setState, closeModal, registerActions } from './ui.js';
import { onPage } from './router.js';

// DEMO data — used only in DEMO mode.
let demoCustomers = [
  { id: 'cust-demo-1', name: 'Safari Tech Ltd', contact_name: 'Wanjiru Kamau', email: 'wanjiru@safaritech.co.ke', phone: '+254 722 111 222', status: 'active', total_spent: 450000 },
  { id: 'cust-demo-2', name: 'Mombasa Retail Group', contact_name: 'Fatuma Ali', email: 'fatuma@mrg.co.ke', phone: '+254 700 555 666', status: 'active', total_spent: 120000 },
];

// Called by leads.js on Convert. Returns the customer, creates only if email not already present.
export function addDemoCustomerFromLead(lead) {
  const existing = demoCustomers.find((c) => c.email && lead.email && c.email.toLowerCase() === lead.email.toLowerCase());
  if (existing) return existing;
  const customer = {
    id: `cust-demo-${Date.now()}`,
    name: lead.company_name,
    contact_name: lead.contact_name,
    email: lead.email,
    phone: lead.phone,
    status: 'active',
    total_spent: 0,
    source_lead_id: lead.id,
  };
  demoCustomers.unshift(customer);
  return customer;
}

let allCustomers = [];
const statusColor = (s) => ({ active: 'green', inactive: 'grey', prospect: 'yellow' }[s] || 'grey');
const cap = (s = '') => s ? s[0].toUpperCase() + s.slice(1) : '';

async function fetchCustomers() {
  if (hasDB()) allCustomers = await sb('customers?select=*&order=created_at.desc');
  else allCustomers = [...demoCustomers];
}

function filtered() {
  const q = ($('customers-search')?.value || '').toLowerCase();
  const status = $('customers-filter-status')?.value || '';
  return allCustomers.filter((c) => {
    if (status && c.status !== status) return false;
    if (q && !`${c.name} ${c.contact_name} ${c.email}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

function render() {
  const rows = filtered();
  const count = $('customers-count');
  if (count) count.textContent = rows.length;
  if (!allCustomers.length || !rows.length) return setState('customers', 'empty');
  setState('customers', 'table');
  const tbody = $('customers-tbody');
  if (!tbody) return;
  tbody.innerHTML = rows.map((c) => `
    <tr class="border-t border-line hover:bg-bg3/50">
      <td class="${C.tdMain}">${esc(c.name)}</td>
      <td class="${C.td}">${esc(c.contact_name || '—')}<div class="text-xs text-tx3">${esc(c.email || '')}</div></td>
      <td class="${C.td}">${esc(c.phone || '—')}</td>
      <td class="px-3.5 py-2.5">${badge(statusColor(c.status), cap(c.status))}</td>
      <td class="px-3.5 py-2.5 font-mono font-semibold">${fmt(c.total_spent)}</td>
      <td class="px-3.5 py-2.5 text-right whitespace-nowrap">
        <button data-act="customer-delete" data-id="${c.id}" class="${btn('danger')}">Delete</button>
      </td>
    </tr>`).join('');
}

async function load() {
  setState('customers', 'loading');
  try { await fetchCustomers(); render(); }
  catch (e) { toast(e.message || 'Failed to load customers', 'red'); setState('customers', 'empty'); }
}

registerActions({
  'customers-filter': () => render(),
  'customer-save': async (form) => {
    const data = Object.fromEntries(new FormData(form).entries());
    const payload = {
      name: (data.name || '').trim(),
      contact_name: (data.contact_name || '').trim(),
      email: (data.email || '').trim(),
      phone: (data.phone || '').trim(),
      status: data.status || 'active',
      total_spent: 0,
    };
    if (!payload.name) return toast('Customer name is required', 'yellow');
    try {
      if (hasDB()) await sb('customers', { method: 'POST', body: payload });
      else demoCustomers.unshift({ ...payload, id: `cust-demo-${Date.now()}` });
      closeModal('modal-add-customer');
      form.reset();
      toast('Customer saved', 'green');
      await fetchCustomers(); render();
    } catch (e) { toast(e.message || 'Failed to save customer', 'red'); }
  },
  'customer-delete': async (el) => {
    const id = el.dataset.id;
    const c = allCustomers.find((x) => String(x.id) === String(id));
    if (!confirm(`Delete customer "${c?.name || ''}"? This cannot be undone.`)) return;
    try {
      if (hasDB()) await sb(`customers?id=eq.${id}`, { method: 'DELETE' });
      else demoCustomers = demoCustomers.filter((x) => String(x.id) !== String(id));
      toast('Customer deleted', 'blue');
      await fetchCustomers(); render();
    } catch (e) { toast(e.message || 'Failed to delete customer', 'red'); }
  },
});

onPage('customers', load);