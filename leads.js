// js/modules/leads.js
// Leads module — the template for all other modules.
// DEMO array is used only when Supabase is not configured.
import { sb, hasDB } from './supabase.js';
import { $, C, esc, badge, toast, setState, openModal, closeModal, registerActions } from './ui.js';
import { onPage } from './router.js';

// --- DEMO data (DEMO mode only, never sent to Supabase) ---
let DEMO = [
  { id: 'd1', company_name: 'Safari Tech Ltd', contact_name: 'Wanjiru Kamau', email: 'wanjiru@safaritech.co.ke', phone: '+254 722 111 222', source: 'Web Form', stage: 'qualified', score: 88, assigned_to: 'James Mwangi', notes: 'Interested in inventory + invoicing. Wants demo this week.', created_at: '2026-11-28' },
  { id: 'd2', company_name: 'Nairobi Fresh Foods', contact_name: 'Otis Onyango', email: 'otis@naifresh.co.ke', phone: '+254 733 444 555', source: 'Referral', stage: 'working', score: 72, assigned_to: 'Amina Hassan', notes: 'Needs stock tracking for 3 branches.', created_at: '2026-11-30' },
  { id: 'd3', company_name: 'Mombasa Logistics Co', contact_name: 'Fatima Ali', email: 'fatima@mombasalogistics.co.ke', phone: '+254 701 888 999', source: 'Cold Call', stage: 'new', score: 54, assigned_to: 'Brian Ochieng', notes: 'Asked for pricing sheet.', created_at: '2026-12-01' },
  { id: 'd4', company_name: 'Kisumu Agro Supplies', contact_name: 'Peter Oloo', email: 'peter@kisumuagro.co.ke', phone: '+254 720 333 444', source: 'LinkedIn', stage: 'converted', score: 91, assigned_to: 'James Mwangi', notes: 'Converted — onboarding started.', created_at: '2026-11-25' },
];

let rows = [];
let currentLead = null;
const STAGE_COLOR = { new: 'grey', working: 'blue', qualified: 'purple', converted: 'green', lost: 'red' };
const cap = (s = '') => s ? s[0].toUpperCase() + s.slice(1) : '';

async function fetchLeads() {
  if (hasDB()) return await sb('leads?select=*&order=created_at.desc');
  return [...DEMO];
}

function filtered() {
  const q = ($('leads-search')?.value || '').toLowerCase().trim();
  const stage = $('leads-stage-filter')?.value || '';
  return rows.filter((r) => {
    if (stage && r.stage !== stage) return false;
    if (!q) return true;
    return [r.company_name, r.contact_name, r.email, r.phone].join(' ').toLowerCase().includes(q);
  });
}

function render() {
  const list = filtered();
  const count = $('leads-count');
  if (count) count.textContent = list.length;
  if (!rows.length) return setState('leads', 'empty');
  if (!list.length) {
    setState('leads', 'table');
    $('leads-table-body').innerHTML = `<tr><td colspan="7" class="px-3.5 py-8 text-center text-tx3">No leads match your filters.</td></tr>`;
    return;
  }
  setState('leads', 'table');
  $('leads-table-body').innerHTML = list.map((r) => `
    <tr class="border-b border-line last:border-0 hover:bg-bg3/50">
      <td class="${C.tdMain}">${esc(r.company_name)}</td>
      <td class="${C.td}"><div class="font-medium text-tx">${esc(r.contact_name || '—')}</div><div class="text-xs text-tx3">${esc(r.email || '')}</div></td>
      <td class="${C.td}">${esc(r.source || '—')}</td>
      <td class="${C.td}"><span class="font-mono font-semibold ${r.score >= 80 ? 'text-bad' : r.score >= 60 ? 'text-warn' : 'text-tx2'}">${r.score ?? '—'}</span></td>
      <td class="${C.td}">${badge(STAGE_COLOR[r.stage] || 'grey', cap(r.stage))}</td>
      <td class="${C.td}">${esc(r.assigned_to || 'Unassigned')}</td>
      <td class="${C.td} text-right">
        <div class="flex justify-end gap-1">
          <button data-act="lead-view" data-id="${r.id}" title="View" class="w-7 h-7 rounded-md bg-bg3 border border-line text-tx2 hover:border-accent hover:text-accent inline-flex items-center justify-center">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
          </button>
          <button data-act="lead-delete" data-id="${r.id}" title="Delete" class="w-7 h-7 rounded-md bg-bg3 border border-line text-tx2 hover:border-bad hover:text-bad inline-flex items-center justify-center">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        </div>
      </td>
    </tr>`).join('');
}

async function load() {
  setState('leads', 'loading');
  try { rows = await fetchLeads(); }
  catch (e) { toast(e.message || 'Failed to load leads', 'red'); rows = []; }
  render();
}

function calcScore(form) {
  let s = 50;
  if (form.email) s += 10;
  if (form.phone) s += 10;
  if (form.notes) s += 10;
  if (form.source === 'Referral') s += 5;
  return Math.min(s, 95);
}

registerActions({
  'lead-save': async (form) => {
    const data = Object.fromEntries(new FormData(form).entries());
    if (!data.company_name?.trim()) return toast('Company name is required', 'yellow');
    const payload = {
      company_name: data.company_name.trim(),
      contact_name: data.contact_name?.trim() || null,
      email: data.email?.trim() || null,
      phone: data.phone?.trim() || null,
      source: data.source || 'Web Form',
      assigned_to: data.assigned_to || 'James Mwangi',
      notes: data.notes?.trim() || null,
      stage: 'new',
      score: calcScore(data),
    };
    try {
      if (hasDB()) {
        await sb('leads', { method: 'POST', body: payload });
      } else {
        DEMO.unshift({ ...payload, id: 'd' + Date.now(), created_at: new Date().toISOString().slice(0, 10) });
      }
      closeModal('modal-add-lead');
      form.reset();
      toast('Lead saved', 'green');
      await load();
    } catch (e) { toast(e.message || 'Failed to save lead', 'red'); }
  },

  'lead-view': (el) => {
    currentLead = rows.find((r) => String(r.id) === String(el.dataset.id));
    if (!currentLead) return;
    const set = (id, v) => { const n = $(id); if (n) n.textContent = v || '—'; };
    set('ld-name', currentLead.company_name);
    set('ld-contact', currentLead.contact_name);
    set('ld-source', currentLead.source);
    set('ld-score', currentLead.score);
    set('ld-stage', cap(currentLead.stage));
    set('ld-rep', currentLead.assigned_to);
    set('ld-notes', currentLead.notes);
    const conv = $('ld-convert-btn');
    if (conv) conv.style.display = currentLead.stage === 'converted' ? 'none' : '';
    openModal('modal-lead-detail');
  },

  'lead-convert': async () => {
    if (!selectedId) return;
    const lead = allLeads.find((x) => String(x.id) === String(selectedId));
    if (!lead) return;
    try {
      if (hasDB()) {
        await sb(`leads?id=eq.${selectedId}`, { method: 'PATCH', body: { stage: 'converted' } });
        // Create customer once — check by email first to avoid duplicates
        const existing = await sb(`customers?select=id&email=eq.${encodeURIComponent(lead.email || '')}`).catch(() => []);
        if (!existing?.length && lead.email) {
          await sb('customers', { method: 'POST', body: {
            name: lead.company_name, contact_name: lead.contact_name,
            email: lead.email, phone: lead.phone, status: 'active', total_spent: 0,
          }});
        }
      } else {
        const l = demoLeads.find((x) => String(x.id) === String(selectedId));
        if (l) l.stage = 'converted';
        addDemoCustomerFromLead(lead);
      }
      closeModal('modal-lead-detail');
      toast('Lead converted to customer', 'green');
      await fetchLeads();
      render();
    } catch (e) {
      toast(e.message || 'Failed to convert lead', 'red');
    }
  },

  'lead-delete': async (el) => {
    const id = el.dataset.id;
    const lead = rows.find((r) => String(r.id) === String(id));
    if (!lead) return;
    if (!confirm(`Delete lead "${lead.company_name}"? This cannot be undone.`)) return;
    try {
      if (hasDB()) await sb(`leads?id=eq.${id}`, { method: 'DELETE' });
      else DEMO = DEMO.filter((x) => String(x.id) !== String(id));
      toast('Lead deleted', 'blue');
      await load();
    } catch (e) { toast(e.message || 'Failed to delete lead', 'red'); }
  },
});

// Live filters — search on typing, stage on change
document.addEventListener('input', (e) => {
  if (e.target.id === 'leads-search') render();
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'leads-stage-filter') render();
});

onPage('leads', load);