// js/modules/quotes.js
// Quotes module. Line items stored as JSON array. Totals computed in JS, never hardcoded.
import { sb, hasDB } from './supabase.js';
import { $, C, btn, badge, esc, fmt, fmtDate, toast, setState, closeModal, openModal, registerActions } from './ui.js';
import { onPage } from './router.js';

let demoQuotes = [
  { id: 'quote-demo-1', quote_no: 'QT-1001', customer_name: 'Safari Tech Ltd', status: 'sent', created_at: '2026-11-28', items: [{ desc: 'ERP Setup — 40 users', qty: 1, price: 250000 }, { desc: 'Training — 2 days', qty: 1, price: 60000 }] },
  { id: 'quote-demo-2', quote_no: 'QT-1002', customer_name: 'Mombasa Retail Group', status: 'accepted', created_at: '2026-11-20', items: [{ desc: 'POS Licences — 3 stores', qty: 3, price: 45000 }] },
  { id: 'quote-demo-3', quote_no: 'QT-1003', customer_name: 'Nairobi Logistics', status: 'draft', created_at: '2026-12-01', items: [{ desc: 'Inventory Module', qty: 1, price: 180000 }] },
];

let allQuotes = [];
const statusColor = (s) => ({ draft: 'grey', sent: 'blue', accepted: 'green', rejected: 'red' }[s] || 'grey');
const cap = (s = '') => s ? s[0].toUpperCase() + s.slice(1) : '';
const quoteTotal = (q) => (q.items || []).reduce((sum, it) => sum + (Number(it.qty || 0) * Number(it.price || 0)), 0);

async function fetchQuotes() {22
  if (hasDB()) {
    const rows = await sb('quotes?select=*&order=created_at.desc');
    allQuotes = rows.map((r) => ({ ...r, items: typeof r.items === 'string' ? JSON.parse(r.items || '[]') : (r.items || []) }));
  } else allQuotes = [...demoQuotes];
}

function filtered() {
  const q = ($('quotes-search')?.value || '').toLowerCase();
  const status = $('quotes-filter-status')?.value || '';
  return allQuotes.filter((row) => {
    if (status && row.status !== status) return false;
    if (q && !`${row.quote_no} ${row.customer_name}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

function render() {
  const rows = filtered();
  const count = $('quotes-count'); if (count) count.textContent = rows.length;
  const totalEl = $('quotes-total'); if (totalEl) totalEl.textContent = fmt(rows.reduce((s, r) => s + quoteTotal(r), 0));
  if (!allQuotes.length || !rows.length) return setState('quotes', 'empty');
  setState('quotes', 'table');
  const tbody = $('quotes-tbody'); if (!tbody) return;
  tbody.innerHTML = rows.map((row) => `
    <tr class="border-t border-line hover:bg-bg3/50">
      <td class="${C.tdMain} font-mono">${esc(row.quote_no)}</td>
      <td class="${C.td}">${esc(row.customer_name)}</td>
      <td class="${C.td}">${(row.items || []).map((it) => `${esc(it.desc)} (${it.qty} x ${fmt(it.price)})`).join('<br>') || '—'}</td>
      <td class="px-3.5 py-2.5 font-mono font-semibold">${fmt(quoteTotal(row))}</td>
      <td class="px-3.5 py-2.5">${badge(statusColor(row.status), cap(row.status))}</td>
      <td class="${C.td}">${fmtDate(row.created_at)}</td>
      <td class="px-3.5 py-2.5 text-right whitespace-nowrap">
        <button data-act="quote-delete" data-id="${row.id}" class="${btn('danger')}">Delete</button>
      </td>
    </tr>`).join('');
}

async function load() {
  setState('quotes', 'loading');
  try { await fetchQuotes(); render(); }
  catch (e) { toast(e.message || 'Failed to load quotes', 'red'); setState('quotes', 'empty'); }
}

function itemRow(item = { desc: '', qty: 1, price: 0 }) {
  const div = document.createElement('div');
  div.className = 'grid grid-cols-[1fr_64px_110px_28px] gap-2';
  div.innerHTML = `
    <input name="item-desc" value="${esc(item.desc)}" placeholder="Description" class="bg-bg3 border border-line rounded-lg px-3 py-2 text-[13px] outline-none focus:border-accent">
    <input name="item-qty" type="number" min="1" value="${item.qty}" data-change="quote-recalc" class="bg-bg3 border border-line rounded-lg px-2 py-2 text-[13px] outline-none focus:border-accent">
    <input name="item-price" type="number" min="0" value="${item.price}" data-change="quote-recalc" placeholder="Price (KES)" class="bg-bg3 border border-line rounded-lg px-2 py-2 text-[13px] outline-none focus:border-accent">
    <button type="button" data-act="quote-remove-item" class="text-tx3 hover:text-bad text-lg leading-none">&times;</button>`;
  return div;
}

function recalc() {
  const wrap = $('quote-items'); if (!wrap) return;
  let total = 0;
  wrap.querySelectorAll(':scope > div').forEach((row) => {
    const qty = Number(row.querySelector('[name="item-qty"]')?.value || 0);
    const price = Number(row.querySelector('[name="item-price"]')?.value || 0);
    total += qty * price;
  });
  const el = $('quote-total-preview'); if (el) el.textContent = fmt(total);
}

registerActions({
  'quotes-filter': () => render(),
  'quote-recalc': () => recalc(),
  'quote-add-item': () => {
    $('quote-items')?.appendChild(itemRow());
    recalc();
  },
  'quote-remove-item': (el) => { el.closest('div.grid')?.remove(); recalc(); },
  'quote-save': async (form) => {
    const data = Object.fromEntries(new FormData(form).entries());
    const customer = (data.customer_name || '').trim();
    if (!customer) return toast('Customer name is required', 'yellow');
    const items = [];
    form.querySelectorAll('#quote-items > div').forEach((row) => {
      const desc = row.querySelector('[name="item-desc"]')?.value.trim();
      const qty = Number(row.querySelector('[name="item-qty"]')?.value || 0);
      const price = Number(row.querySelector('[name="item-price"]')?.value || 0);
      if (desc && qty > 0) items.push({ desc, qty, price });
    });
    if (!items.length) return toast('Add at least one line item', 'yellow');
    const quoteNo = `QT-${1000 + allQuotes.length + 1}`;
    const payload = { quote_no: quoteNo, customer_name: customer, status: data.status || 'draft', items };
    try {
      if (hasDB()) await sb('quotes', { method: 'POST', body: payload });
      else demoQuotes.unshift({ ...payload, id: `quote-demo-${Date.now()}`, created_at: new Date().toISOString().slice(0, 10) });
      closeModal('modal-add-quote');
      form.reset();
      const wrap = $('quote-items'); if (wrap) { wrap.innerHTML = ''; wrap.appendChild(itemRow()); }
      recalc();
      toast(`Quote ${quoteNo} saved`, 'green');
      await fetchQuotes(); render();
    } catch (e) { toast(e.message || 'Failed to save quote', 'red'); }
  },
  'quote-delete': async (el) => {
    const id = el.dataset.id;
    const row = allQuotes.find((x) => String(x.id) === String(id));
    if (!confirm(`Delete quote "${row?.quote_no || ''}"? This cannot be undone.`)) return;
    try {
      if (hasDB()) await sb(`quotes?id=eq.${id}`, { method: 'DELETE' });
      else demoQuotes = demoQuotes.filter((x) => String(x.id) !== String(id));
      toast('Quote deleted', 'blue');
      await fetchQuotes(); render();
    } catch (e) { toast(e.message || 'Failed to delete quote', 'red'); }
  },
});

onPage('quotes', load);