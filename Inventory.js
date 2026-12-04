// js/modules/inventory.js
// Inventory module. Stock status computed from quantity vs reorder_level.
import { sb, hasDB } from './supabase.js';
import { $, C, btn, badge, esc, fmt, toast, setState, closeModal, registerActions } from './ui.js';
import { onPage } from './router.js';

let demoInventory = [
  { id: 'inv-item-1', name: 'ERP Licence — Standard', sku: 'ERP-STD-001', unit_cost: 25000, quantity: 12, reorder_level: 5 },
  { id: 'inv-item-2', name: 'POS Terminal', sku: 'POS-TRM-002', unit_cost: 18500, quantity: 3, reorder_level: 5 },
  { id: 'inv-item-3', name: 'Barcode Scanner', sku: 'BAR-SCN-003', unit_cost: 6500, quantity: 0, reorder_level: 4 },
  { id: 'inv-item-4', name: 'Receipt Printer', sku: 'RCP-PRN-004', unit_cost: 12000, quantity: 8, reorder_level: 3 },
];

let allItems = [];

function stockStatus(item) {
  if (Number(item.quantity || 0) <= 0) return 'out_of_stock';
  if (Number(item.quantity || 0) <= Number(item.reorder_level || 0)) return 'low_stock';
  return 'in_stock';
}
const statusColor = (s) => ({ in_stock: 'green', low_stock: 'yellow', out_of_stock: 'red' }[s] || 'grey');
const statusLabel = (s) => ({ in_stock: 'In Stock', low_stock: 'Low Stock', out_of_stock: 'Out of Stock' }[s] || s);

async function fetchItems() {
  if (hasDB()) allItems = await sb('inventory?select=*&order=name.asc');
  else allItems = [...demoInventory];
}

function filtered() {
  const q = ($('inventory-search')?.value || '').toLowerCase();
  const status = $('inventory-filter-status')?.value || '';
  return allItems.filter((it) => {
    if (status && stockStatus(it) !== status) return false;
    if (q && !`${it.name} ${it.sku}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

function render() {
  const rows = filtered();
  const count = $('inventory-count'); if (count) count.textContent = rows.length;
  const valueEl = $('inventory-value'); if (valueEl) valueEl.textContent = fmt(rows.reduce((s, r) => s + Number(r.quantity || 0) * Number(r.unit_cost || 0), 0));
  const lowEl = $('inventory-low'); if (lowEl) lowEl.textContent = allItems.filter((r) => stockStatus(r) !== 'in_stock').length;
  if (!allItems.length || !rows.length) return setState('inventory', 'empty');
  setState('inventory', 'table');
  const tbody = $('inventory-tbody'); if (!tbody) return;
  tbody.innerHTML = rows.map((it) => {
    const st = stockStatus(it);
    return `
    <tr class="border-t border-line hover:bg-bg3/50">
      <td class="${C.tdMain}">${esc(it.name)}</td>
      <td class="${C.td} font-mono">${esc(it.sku || '—')}</td>
      <td class="px-3.5 py-2.5 font-mono">${fmt(it.unit_cost)}</td>
      <td class="px-3.5 py-2.5">
        <span class="inline-flex items-center gap-1">
          <button data-act="inventory-adjust" data-id="${it.id}" data-delta="-1" class="w-6 h-6 rounded bg-bg3 border border-line text-tx2 hover:text-white">-</button>
          <span class="font-mono font-semibold min-w-[28px] text-center">${it.quantity}</span>
          <button data-act="inventory-adjust" data-id="${it.id}" data-delta="1" class="w-6 h-6 rounded bg-bg3 border border-line text-tx2 hover:text-white">+</button>
        </span>
      </td>
      <td class="px-3.5 py-2.5 font-mono">${it.reorder_level}</td>
      <td class="px-3.5 py-2.5 font-mono font-semibold">${fmt(Number(it.quantity || 0) * Number(it.unit_cost || 0))}</td>
      <td class="px-3.5 py-2.5">${badge(statusColor(st), statusLabel(st))}</td>
      <td class="px-3.5 py-2.5 text-right whitespace-nowrap">
        <button data-act="inventory-delete" data-id="${it.id}" class="${btn('danger')}">Delete</button>
      </td>
    </tr>`;
  }).join('');
}

async function load() {
  setState('inventory', 'loading');
  try { await fetchItems(); render(); }
  catch (e) { toast(e.message || 'Failed to load inventory', 'red'); setState('inventory', 'empty'); }
}

registerActions({
  'inventory-filter': () => render(),
  'inventory-adjust': async (el) => {
    const id = el.dataset.id;
    const delta = Number(el.dataset.delta || 0);
    const item = allItems.find((x) => String(x.id) === String(id));
    if (!item) return;
    const newQty = Math.max(0, Number(item.quantity || 0) + delta);
    try {
      if (hasDB()) await sb(`inventory?id=eq.${id}`, { method: 'PATCH', body: { quantity: newQty } });
      else { const d = demoInventory.find((x) => String(x.id) === String(id)); if (d) d.quantity = newQty; }
      await fetchItems(); render();
    } catch (e) { toast(e.message || 'Failed to update stock', 'red'); }
  },
  'inventory-save': async (form) => {
    const data = Object.fromEntries(new FormData(form).entries());
    const name = (data.name || '').trim();
    if (!name) return toast('Item name is required', 'yellow');
    const payload = {
      name,
      sku: (data.sku || '').trim() || `SKU-${Date.now().toString().slice(-5)}`,
      unit_cost: Number(data.unit_cost || 0),
      quantity: Number(data.quantity || 0),
      reorder_level: Number(data.reorder_level || 0),
    };
    try {
      if (hasDB()) await sb('inventory', { method: 'POST', body: payload });
      else demoInventory.unshift({ ...payload, id: `inv-item-${Date.now()}` });
      closeModal('modal-add-inventory');
      form.reset();
      toast('Item saved', 'green');
      await fetchItems(); render();
    } catch (e) { toast(e.message || 'Failed to save item', 'red'); }
  },
  'inventory-delete': async (el) => {
    const id = el.dataset.id;
    const it = allItems.find((x) => String(x.id) === String(id));
    if (!confirm(`Delete item "${it?.name || ''}"? This cannot be undone.`)) return;
    try {
      if (hasDB()) await sb(`inventory?id=eq.${id}`, { method: 'DELETE' });
      else demoInventory = demoInventory.filter((x) => String(x.id) !== String(id));
      toast('Item deleted', 'blue');
      await fetchItems(); render();
    } catch (e) { toast(e.message || 'Failed to delete item', 'red'); }
  },
});

onPage('inventory', load);