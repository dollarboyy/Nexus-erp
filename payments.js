// js/modules/payments.js
// Payments module. KES only. Methods: M-Pesa / Bank Transfer / Cash / Card.
// LIVE: if payments cover the invoice, invoice is PATCHed to 'paid'.
import { sb, hasDB } from './supabase.js';
import { $, C, btn, badge, esc, fmt, fmtDate, toast, setState, closeModal, registerActions } from './ui.js';
import { onPage } from './router.js';

let demoPayments = [
  { id: 'pay-demo-1', payment_no: 'PAY-4001', invoice_no: 'INV-3001', customer_name: 'Mombasa Retail Group', method: 'M-Pesa', reference: 'QK7X9AB12C', amount: 135000, payment_date: '2026-11-24' },
  { id: 'pay-demo-2', payment_no: 'PAY-4002', invoice_no: 'INV-3002', customer_name: 'Safari Tech Ltd', method: 'Bank Transfer', reference: 'TRF-8821', amount: 100000, payment_date: '2026-12-01' },
];

let allPayments = [];
const methodColor = (m) => ({ 'M-Pesa': 'green', 'Bank Transfer': 'blue', Cash: 'yellow', Card: 'purple' }[m] || 'grey');

async function fetchPayments() {
  if (hasDB()) allPayments = await sb('payments?select=*&order=payment_date.desc');
  else allPayments = [...demoPayments];
}

function filtered() {
  const q = ($('payments-search')?.value || '').toLowerCase();
  const method = $('payments-filter-method')?.value || '';
  return allPayments.filter((p) => {
    if (method && p.method !== method) return false;
    if (q && !`${p.payment_no} ${p.invoice_no} ${p.customer_name} ${p.reference}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

function render() {
  const rows = filtered();
  const count = $('payments-count'); if (count) count.textContent = rows.length;
  const totalEl = $('payments-total'); if (totalEl) totalEl.textContent = fmt(rows.reduce((s, r) => s + Number(r.amount || 0), 0));
  if (!allPayments.length || !rows.length) return setState('payments', 'empty');
  setState('payments', 'table');
  const tbody = $('payments-tbody'); if (!tbody) return;
  tbody.innerHTML = rows.map((p) => `
    <tr class="border-t border-line hover:bg-bg3/50">
      <td class="${C.tdMain} font-mono">${esc(p.payment_no)}</td>
      <td class="${C.td} font-mono">${esc(p.invoice_no || '—')}</td>
      <td class="${C.td}">${esc(p.customer_name)}</td>
      <td class="px-3.5 py-2.5">${badge(methodColor(p.method), esc(p.method))}</td>
      <td class="${C.td} font-mono">${esc(p.reference || '—')}</td>
      <td class="px-3.5 py-2.5 font-mono font-semibold text-ok">${fmt(p.amount)}</td>
      <td class="${C.td}">${fmtDate(p.payment_date)}</td>
      <td class="px-3.5 py-2.5 text-right whitespace-nowrap">
        <button data-act="payment-delete" data-id="${p.id}" class="${btn('danger')}">Delete</button>
      </td>
    </tr>`).join('');
}

async function load() {
  setState('payments', 'loading');
  try { await fetchPayments(); render(); }
  catch (e) { toast(e.message || 'Failed to load payments', 'red'); setState('payments', 'empty'); }
}

registerActions({
  'payments-filter': () => render(),
  'payment-save': async (form) => {
    const data = Object.fromEntries(new FormData(form).entries());
    const customer = (data.customer_name || '').trim();
    const amount = Number(data.amount || 0);
    if (!customer) return toast('Customer name is required', 'yellow');
    if (!amount || amount <= 0) return toast('Amount must be greater than 0', 'yellow');
    const paymentNo = `PAY-${4000 + allPayments.length + 1}`;
    const payload = {
      payment_no: paymentNo,
      invoice_no: (data.invoice_no || '').trim(),
      customer_name: customer,
      method: data.method || 'M-Pesa',
      reference: (data.reference || '').trim(),
      amount,
      payment_date: data.payment_date || new Date().toISOString().slice(0, 10),
    };
    try {
      if (hasDB()) {
        await sb('payments', { method: 'POST', body: payload });
        // If invoice is fully covered, mark it paid
        if (payload.invoice_no) {
          const inv = await sb(`invoices?select=*&invoice_no=eq.${encodeURIComponent(payload.invoice_no)}`).catch(() => []);
          if (inv?.length) {
            const paidSoFar = await sb(`payments?select=amount&invoice_no=eq.${encodeURIComponent(payload.invoice_no)}`).catch(() => []);
            const totalPaid = paidSoFar.reduce((s, r) => s + Number(r.amount || 0), 0);
            if (totalPaid >= Number(inv[0].amount || 0) && inv[0].status !== 'paid') {
              await sb(`invoices?id=eq.${inv[0].id}`, { method: 'PATCH', body: { status: 'paid' } });
            }
          }
        }
      } else {
        demoPayments.unshift({ ...payload, id: `pay-demo-${Date.now()}` });
      }
      closeModal('modal-add-payment');
      form.reset();
      toast(`Payment ${paymentNo} recorded`, 'green');
      await fetchPayments(); render();
    } catch (e) { toast(e.message || 'Failed to save payment', 'red'); }
  },
  'payment-delete': async (el) => {
    const id = el.dataset.id;
    const p = allPayments.find((x) => String(x.id) === String(id));
    if (!confirm(`Delete payment "${p?.payment_no || ''}" for ${fmt(p?.amount || 0)}? This cannot be undone.`)) return;
    try {
      if (hasDB()) await sb(`payments?id=eq.${id}`, { method: 'DELETE' });
      else demoPayments = demoPayments.filter((x) => String(x.id) !== String(id));
      toast('Payment deleted', 'blue');
      await fetchPayments(); render();
    } catch (e) { toast(e.message || 'Failed to delete payment', 'red'); }
  },
});

onPage('payments', load);