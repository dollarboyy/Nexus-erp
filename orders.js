// js/modules/orders.js
// Sales Orders module. Totals computed from line items. Status editable from table.
import { sb, hasDB } from './supabase.js';
import { $, C, btn, badge, esc, fmt, fmtDate, toast, setState, closeModal, registerActions } from './ui.js';
import { onPage } from './router.js';

let demoOrders = [
  { id: 'order-demo-1', order_no: 'SO-2001', customer_name: 'Mombasa Retail Group', status: 'delivered', created_at: '2026-11-22', items: [{ desc: 'POS Licences — 3 stores', qty: 3, price: 45000 }] },
  { id: 'order-demo-2', order_no: 'SO-2002', customer_name: 'Safari Tech Ltd', status: 'confirmed', created_at: '2026-11-30', items: [{ desc: 'ERP Setup — 40 users', qty: 1, price: 250000 }] },
];

let allOrders = [];
const statusColor = (s) => ({ pending: 'yellow', confirmed: 'blue', shipped: 'purple', delivered: 'green', cancelled: 'red' }[s] || 'grey');
const cap = (s = '') => s ? s[0].toUpperCase() + s.slice(1) : '';
const orderTotal = (o) => (o.items || []).reduce((sum, it) => sum + (Number(it.qty || 0) * Number(it.price || 0)), 0);
const STATUSES = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];

async function fetchOrders() {
  if (hasDB()) {
    const rows = await sb('orders?select=*&order=created_at.desc');
    allOrders = rows.map((r) => ({ ...r, items: typeof r.items === 'string' ? JSON.parse(r.items || '[]') : (r.items || []) }));
  } else allOrders = [...demoOrders];
}

function filtered() {
  const q = ($('orders-search')?.value || '').toLowerCase();
  const status = $('orders-filter-status')?.value || '';
  return allOrders.filter((row) => {
    if (status && row.status !== status) return false;
    if (q && !`${row.order_no} ${row.customer_name}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

function render() {
  const rows = filtered();
  const count = $('orders-count'); if (count) count.textContent = rows.length;
  const totalEl = $('orders-total'); if (totalEl) totalEl.textContent = fmt(rows.reduce((s, r) => s + orderTotal(r), 0));
  if (!allOrders.length || !rows.length) return setState('orders', 'empty');
  setState('orders', 'table');
  const tbody = $('orders-tbody'); if (!tbody) return;
  tbody.innerHTML = rows.map((row) => `
    <tr class="border-t border-line hover:bg-bg3/50">
      <td class="${C.tdMain} font-mono">${esc(row.order_no)}</td>
      <td class="${C.td}">${esc(row.customer_name)}</td>
      <td class="${C.td}">${(row.items || []).map((it) => `${esc(it.desc)} (${it.qty} x ${fmt(it.price)})`).join('<br>') || '—'}</td>
      <td class="px-3.5 py-2.5 font-mono font-semibold">${fmt(orderTotal(row))}</td>
      <td class="px-3.5 py-2.5">
        <select data-change="order-status" data-id="${row.id}" class="bg-bg3 border border-line rounded-lg px-2 py-1 text-xs outline-none">
          ${STATUSES.map((s) => `<option value="${s}" ${row.status === s ? 'selected' : ''}>${cap(s)}</option>`).join('')}
        </select>
      </td>
      <td class="${C.td}">${fmtDate(row.created_at)}</td>
      <td class="px-3.5 py-2.5 text-right whitespace-nowrap">
        <button data-act="order-delete" data-id="${row.id}" class="${btn('danger')}">Delete</button>
      </td>
    </tr>`).join('');
}

async function load() {
  setState('orders', 'loading');
  try { await fetchOrders(); render(); }
  catch (e) { toast(e.message || 'Failed to load orders', 'red'); setState('orders', 'empty'); }
}

function itemRow(item = { desc: '', qty: 1, price: 0 }) {
  const div = document.createElement('div');
  div.className = 'grid grid-cols-[1fr_64px_110px_28px] gap-2';
  div.innerHTML = `
    <input name="item-desc" value="${esc(item.desc)}" placeholder="Description" class="bg-bg3 border border-line rounded-lg px-3 py-2 text-[13px] outline-none focus:border-accent">
    <input name="item-qty" type="number" min="1" value="${item.qty}" data-change="order-recalc" class="bg-bg3 border border-line rounded-lg px-2 py-2 text-[13px] outline-none focus:border-accent">
    <input name="item-price" type="number" min="0" value="${item.price}" data-change="order-recalc" placeholder="Price (KES)" class="bg-bg3 border border-line rounded-lg px-2 py-2 text-[13px] outline-none focus:border-accent">
    <button type="button" data-act="order-remove-item" class="text-tx3 hover:text-bad text-lg leading-none">&times;</button>`;
  return div;
}

function recalc() {
  const wrap = $('order-items'); if (!wrap) return;
  let total = 0;
  wrap.querySelectorAll(':scope > div').forEach((row) => {
    total += Number(row.querySelector('[name="item-qty"]')?.value || 0) * Number(row.querySelector('[name="item-price"]')?.value || 0);
  });
  const el = $('order-total-preview'); if (el) el.textContent = fmt(total);
}

registerActions({
  'orders-filter': () => render(),
  'order-recalc': () => recalc(),
  'order-add-item': () => { $('order-items')?.appendChild(itemRow()); recalc(); },
  'order-remove-item': (el) => { el.closest('div.grid')?.remove(); recalc(); },
  'order-status': async (el) => {
    const id = el.dataset.id;
    const status = el.value;
    try {
      if (hasDB()) await sb(`orders?id=eq.${id}`, { method: 'PATCH', body: { status } });
      else { const o = demoOrders.find((x) => String(x.id) === String(id)); if (o) o.status = status; }
      toast(`Order status: ${cap(status)}`, 'green');
      await fetchOrders(); render();
    } catch (e) { toast(e.message || 'Failed to update status', 'red'); }
  },
  'order-save': async (form) => {
    const data = Object.fromEntries(new FormData(form).entries());
    const customer = (data.customer_name || '').trim();
    if (!customer) return toast('Customer name is required', 'yellow');
    const items = [];
    form.querySelectorAll('#order-items > div').forEach((row) => {
      const desc = row.querySelector('[name="item-desc"]')?.value.trim();
      const qty = Number(row.querySelector('[name="item-qty"]')?.value || 0);
      const price = Number(row.querySelector('[name="item-price"]')?.value || 0);
      if (desc && qty > 0) items.push({ desc, qty, price });
    });
    if (!items.length) return toast('Add at least one line item', 'yellow');
    const orderNo = `SO-${2000 + allOrders.length + 1}`;
    const payload = { order_no: orderNo, customer_name: customer, status: data.status || 'pending', items };
    try {
      if (hasDB()) await sb('orders', { method: 'POST', body: payload });
      else demoOrders.unshift({ ...payload, id: `order-demo-${Date.now()}`, created_at: new Date().toISOString().slice(0, 10) });
      closeModal('modal-add-order');
      form.reset();
      const wrap = $('order-items'); if (wrap) { wrap.innerHTML = ''; wrap.appendChild(itemRow()); }
      recalc();
      toast(`Order ${orderNo} saved`, 'green');
      await fetchOrders(); render();
    } catch (e) { toast(e.message || 'Failed to save order', 'red'); }
  },
  'order-delete': async (el) => {
    const id = el.dataset.id;
    const row = allOrders.find((x) => String(x.id) === String(id));
    if (!confirm(`Delete order "${row?.order_no || ''}"? This cannot be undone.`)) return;
    try {
      if (hasDB()) await sb(`orders?id=eq.${id}`, { method: 'DELETE' });
      else demoOrders = demoOrders.filter((x) => String(x.id) !== String(id));
      toast('Order deleted', 'blue');
      await fetchOrders(); render();
    } catch (e) { toast(e.message || 'Failed to delete order', 'red'); }
  },
});

onPage('orders', load);