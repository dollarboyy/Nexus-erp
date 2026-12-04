// js/modules/reports.js
// Reports computed from real Supabase tables. No fake numbers, no hardcoded charts.
// DEMO mode: shows empty state, does not invent data.
import { sb, hasDB } from './supabase.js';
import { $, esc, fmt } from './ui.js';
import { onPage } from './router.js';

const cap = (s = '') => s ? s.replace('_', ' ').replace(/^\w/, (c) => c.toUpperCase()) : '';
const sum = (rows, key) => rows.reduce((s, r) => s + Number(r[key] || 0), 0);
const itemsTotal = (rows) => rows.reduce((s, r) => s + (r.items || (typeof r.items === 'string' ? JSON.parse(r.items || '[]') : [])).reduce((a, it) => a + Number(it.qty || 0) * Number(it.price || 0), 0), 0);

function breakdown(elId, groups) {
  const el = $(elId);
  if (!el) return;
  const entries = Object.entries(groups);
  const total = entries.reduce((s, [, v]) => s + v, 0);
  if (!entries.length || !total) {
    el.innerHTML = '<div class="text-[13px] text-tx3 py-3 text-center">No data yet</div>';
    return;
  }
  const max = Math.max(...entries.map(([, v]) => v), 1);
  el.innerHTML = entries.map(([label, value]) => `
    <div class="flex items-center gap-3 py-2 border-b border-line last:border-0 text-[13px]">
      <span class="text-tx2 w-[110px] shrink-0">${esc(cap(label))}</span>
      <div class="flex-1 h-2 bg-bg3 rounded-full overflow-hidden"><div class="h-full bg-accent rounded-full" style="width:${Math.max((value / max) * 100, 4)}%"></div></div>
      <span class="font-mono font-semibold w-[110px] text-right">${fmt(value)}</span>
    </div>`).join('');
}

function breakdownCount(elId, groups) {
  const el = $(elId);
  if (!el) return;
  const entries = Object.entries(groups);
  if (!entries.length) {
    el.innerHTML = '<div class="text-[13px] text-tx3 py-3 text-center">No data yet</div>';
    return;
  }
  const max = Math.max(...entries.map(([, v]) => v), 1);
  el.innerHTML = entries.map(([label, value]) => `
    <div class="flex items-center gap-3 py-2 border-b border-line last:border-0 text-[13px]">
      <span class="text-tx2 w-[110px] shrink-0">${esc(cap(label))}</span>
      <div class="flex-1 h-2 bg-bg3 rounded-full overflow-hidden"><div class="h-full bg-accent rounded-full" style="width:${Math.max((value / max) * 100, 4)}%"></div></div>
      <span class="font-mono font-semibold w-[60px] text-right">${value}</span>
    </div>`).join('');
}

async function load() {
  const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
  if (!hasDB()) {
    $('reports-demo-note')?.classList.remove('hidden');
    ['rep-collected', 'rep-outstanding', 'rep-orders', 'rep-quotes', 'rep-leads', 'rep-customers', 'rep-employees', 'rep-stock'].forEach((id) => set(id, '—'));
    set('rep-orders-count', 'Connect Supabase');
    set('rep-quotes-count', 'Connect Supabase');
    ['rep-payments-by-method', 'rep-invoices-by-status', 'rep-leads-by-stage', 'rep-orders-by-status'].forEach((id) => {
      const el = $(id); if (el) el.innerHTML = '<div class="text-[13px] text-tx3 py-3 text-center">No data yet</div>';
    });
    return;
  }
  $('reports-demo-note')?.classList.add('hidden');

  const [leads, customers, quotes, orders, invoices, payments, employees, inventory] = await Promise.all([
    sb('leads?select=*').catch(() => []),
    sb('customers?select=*').catch(() => []),
    sb('quotes?select=*').catch(() => []),
    sb('orders?select=*').catch(() => []),
    sb('invoices?select=*').catch(() => []),
    sb('payments?select=*').catch(() => []),
    sb('employees?select=*').catch(() => []),
    sb('inventory?select=*').catch(() => []),
  ]);

  // KPIs
  const collected = sum(payments, 'amount');
  const outstanding = invoices.filter((i) => i.status !== 'paid').reduce((s, i) => s + Number(i.amount || 0), 0);
  const ordersValue = itemsTotal(orders);
  const quotesValue = itemsTotal(quotes);
  const stockValue = inventory.reduce((s, i) => s + Number(i.quantity || 0) * Number(i.unit_cost || 0), 0);

  set('rep-collected', fmt(collected));
  set('rep-outstanding', fmt(outstanding));
  set('rep-orders', fmt(ordersValue));
  set('rep-orders-count', `${orders.length} orders`);
  set('rep-quotes', fmt(quotesValue));
  set('rep-quotes-count', `${quotes.length} quotes`);
  set('rep-leads', leads.length);
  set('rep-customers', customers.filter((c) => c.status === 'active').length);
  set('rep-employees', employees.filter((e) => e.status === 'active').length);
  set('rep-stock', fmt(stockValue));

  // Breakdowns
  const byMethod = {};
  payments.forEach((p) => { byMethod[p.method || 'Other'] = (byMethod[p.method || 'Other'] || 0) + Number(p.amount || 0); });
  breakdown('rep-payments-by-method', byMethod);

  const invByStatus = {};
  invoices.forEach((i) => {
    const st = i.status === 'paid' ? 'paid' : (i.due_date && new Date(i.due_date) < new Date(new Date().toISOString().slice(0, 10)) ? 'overdue' : 'unpaid');
    invByStatus[st] = (invByStatus[st] || 0) + Number(i.amount || 0);
  });
  breakdown('rep-invoices-by-status', invByStatus);

  const leadsByStage = {};
  leads.forEach((l) => { leadsByStage[l.stage || 'new'] = (leadsByStage[l.stage || 'new'] || 0) + 1; });
  breakdownCount('rep-leads-by-stage', leadsByStage);

  const ordersByStatus = {};
  orders.forEach((o) => { ordersByStatus[o.status || 'pending'] = (ordersByStatus[o.status || 'pending'] || 0) + 1; });
  breakdownCount('rep-orders-by-status', ordersByStatus);
}

onPage('reports', load);