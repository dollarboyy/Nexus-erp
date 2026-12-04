// js/modules/invoices.js
// Invoices module. Overdue is computed from due_date, not stored.
// Mark Paid = PATCH status to 'paid'. No fake payment record.
import { sb, hasDB } from './supabase.js';
import { $, C, btn, badge, esc, fmt, fmtDate, toast, setState, closeModal, registerActions } from './ui.js';
import { onPage } from './router.js';

let demoInvoices = [
  { id: 'inv-demo-1', invoice_no: 'INV-3001', customer_name: 'Mombasa Retail Group', order_no: 'SO-2001', amount: 135000, status: 'paid', due_date: '2026-11-25', created_at: '2026-11-22' },
  { id: 'inv-demo-2', invoice_no: 'INV-3002', customer_name: 'Safari Tech Ltd', order_no: 'SO-2002', amount: 250000, status: 'unpaid', due_date: '2026-12-15', created_at: '2026-11-30' },
  { id: 'inv-demo-3', invoice_no: 'INV-3003', customer_name: 'Nairobi Logistics', order_no: '', amount: 180000, status: 'unpaid', due_date: '2026-11-10', created_at: '2026-11-05' },
];

let allInvoices = [];
const cap = (s = '') => s ? s[0].toUpperCase() + s.slice(1) : '';

// Effective status: unpaid + past due_date = overdue
function effectiveStatus(inv) {
  if (inv.status === 'paid') return 'paid';
  if (inv.due_date && new Date(inv.due_date) < new Date(new Date().toISOString().slice(0, 10))) return 'overdue';
  return 'unpaid';
}
const statusColor = (s) => ({ paid: 'green', unpaid: 'yellow', overdue: 'red' }[s] || 'grey');

async function fetchInvoices() {
  if (hasDB()) allInvoices = await sb('invoices?select=*&order=created_at.desc');
  else allInvoices = [...demoInvoices];
}

function filtered() {
  const q = ($('invoices-search')?.value || '').toLowerCase();
  const status = $('invoices-filter-status')?.value || '';
  return allInvoices.filter((inv) => {
    if (status && effectiveStatus(inv) !== status) return false;
    if (q && !`${inv.invoice_no} ${inv.customer_name} ${inv.order_no}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

function render() {
  const rows = filtered();
  const count = $('invoices-count'); if (count) count.textContent = rows.length;
  const outEl = $('invoices-outstanding'); if (outEl) outEl.textContent = fmt(rows.filter((r) => effectiveStatus(r) !== 'paid').reduce((s, r) => s + Number(r.amount || 0), 0));
  if (!allInvoices.length || !rows.length) return setState('invoices', 'empty');
  setState('invoices', 'table');
  const tbody = $('invoices-tbody'); if (!tbody) return;
  tbody.innerHTML = rows.map((inv) => {
    const st = effectiveStatus(inv);
    return `
    <tr class="border-t border-line hover:bg-bg3/50">
      <td class="${C.tdMain} font-mono">${esc(inv.invoice_no)}</td>
      <td class="${C.td}">${esc(inv.customer_name)}</td>
      <td class="${C.td} font-mono">${esc(inv.order_no || '—')}</td>
      <td class="px-3.5 py-2.5 font-mono font-semibold">${fmt(inv.amount)}</td>
      <td class="${C.td}">${fmtDate(inv.due_date)}</td>
      <td class="px-3.5 py-2.5">${badge(statusColor(st), cap(st))}</td>
      <td class="px-3.5 py-2.5 text-right whitespace-nowrap">
        ${st !== 'paid' ? `<button data-act="invoice-mark-paid" data-id="${inv.id}" class="${btn('primary')}">Mark Paid</button>` : ''}
        <button data-act="invoice-delete" data-id="${inv.id}" class="${btn('danger')}">Delete</button>
      </td>
    </tr>`;
  }).join('');
}

async function load() {
  setState('invoices', 'loading');
  try { await fetchInvoices(); render(); }
  catch (e) { toast(e.message || 'Failed to load invoices', 'red'); setState('invoices', 'empty'); }
}

registerActions({
  'invoices-filter': () => render(),
  'invoice-save': async (form) => {
    const data = Object.fromEntries(new FormData(form).entries());
    const customer = (data.customer_name || '').trim();
    const amount = Number(data.amount || 0);
    if (!customer) return toast('Customer name is required', 'yellow');
    if (!amount || amount <= 0) return toast('Amount must be greater than 0', 'yellow');
    const invoiceNo = `INV-${3000 + allInvoices.length + 1}`;
    const payload = {
      invoice_no: invoiceNo,
      customer_name: customer,
      order_no: (data.order_no || '').trim(),
      amount,
      status: 'unpaid',
      due_date: data.due_date || new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    };
    try {
      if (hasDB()) await sb('invoices', { method: 'POST', body: payload });
      else demoInvoices.unshift({ ...payload, id: `inv-demo-${Date.now()}`, created_at: new Date().toISOString().slice(0, 10) });
      closeModal('modal-add-invoice');
      form.reset();
      toast(`Invoice ${invoiceNo} saved`, 'green');
      await fetchInvoices(); render();
    } catch (e) { toast(e.message || 'Failed to save invoice', 'red'); }
  },
  'invoice-mark-paid': async (el) => {
    const id = el.dataset.id;
    try {
      if (hasDB()) await sb(`invoices?id=eq.${id}`, { method: 'PATCH', body: { status: 'paid' } });
      else { const inv = demoInvoices.find((x) => String(x.id) === String(id)); if (inv) inv.status = 'paid'; }
      toast('Invoice marked as paid', 'green');
      await fetchInvoices(); render();
    } catch (e) { toast(e.message || 'Failed to update invoice', 'red'); }
  },
  'invoice-delete': async (el) => {
    const id = el.dataset.id;
    const inv = allInvoices.find((x) => String(x.id) === String(id));
    if (!confirm(`Delete invoice "${inv?.invoice_no || ''}"? This cannot be undone.`)) return;
    try {
      if (hasDB()) await sb(`invoices?id=eq.${id}`, { method: 'DELETE' });
      else demoInvoices = demoInvoices.filter((x) => String(x.id) !== String(id));
      toast('Invoice deleted', 'blue');
      await fetchInvoices(); render();
    } catch (e) { toast(e.message || 'Failed to delete invoice', 'red'); }
  },
});

onPage('invoices', load);