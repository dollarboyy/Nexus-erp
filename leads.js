import { sb, hasDB } from '../core/supabase.js';
import { $, C, btn, badge, esc, toast, setState, openModal, closeModal, registerActions } from '../core/ui.js';
import { onPage } from '../core/router.js';

let all = [];
const DEMO = [
  { id: 'demo-1', company_name: 'TechPlex Industries', contact_name: 'Samuel Karimi', source: 'Web Form', score: 92, stage: 'qualified', assigned_to: 'James M.' },
  { id: 'demo-2', company_name: 'Nairobi Motors Ltd', contact_name: 'Grace Otieno', source: 'Referral', score: 74, stage: 'working', assigned_to: 'Amina H.' },
  { id: 'demo-3', company_name: 'EastAfrica Feeds', contact_name: 'Peter Ngugi', source: 'Cold Call', score: 45, stage: 'new', assigned_to: 'Brian O.' },
  { id: 'demo-4', company_name: 'Savannah Retail Co.', contact_name: 'Diana Muthoni', source: 'LinkedIn', score: 88, stage: 'converted', assigned_to: 'James M.' },
  { id: 'demo-5', company_name: 'LakeView Logistics', contact_name: 'Mark Oduya', source: 'Email Campaign', score: 61, stage: 'working', assigned_to: 'Fatuma W.' },
];
const STAGE = { new: 'grey', working: 'blue', qualified: 'green', converted: 'purple', lost: 'red' };
const scoreCls = (s) => (s >= 80 ? 'text-bad' : s >= 60 ? 'text-warn' : 'text-tx2');
const cap = (s = 'new') => s[0].toUpperCase() + s.slice(1);

async function load() {
  if (!hasDB()) all = structuredClone(DEMO);
  else {
    setState('leads', 'loading');
    try { all = await sb('leads?select=*&order=created_at.desc'); }
    catch (e) { toast('⚠ Leads: ' + e.message, 'red'); all = structuredClone(DEMO); }
  }
  render();
}

function kpis(rows) {
  const conv = rows.length ? ((rows.filter((r) => r.stage === 'converted').length / rows.length) * 100).toFixed(1) + '%' : '0%';
  const avg = rows.length ? Math.round(rows.reduce((s, r) => s + (r.score || 0), 0) / rows.length) : 0;
  $('leads-kpi-total').textContent = rows.length;
  $('leads-kpi-hot').textContent = rows.filter((r) => r.score >= 80).length;
  $('leads-kpi-conv').textContent = conv;
  $('leads-kpi-avg').textContent = avg;
}

function render() {
  if (!$('leads-tbody')) return;                       // page not on screen
  kpis(all);
  const stage = $('leads-filter-stage')?.value;
  const rows = stage ? all.filter((r) => r.stage === stage) : all;
  if (!rows.length) return setState('leads', 'empty');
  setState('leads', 'table');
  $('leads-tbody').innerHTML = rows.map((r) => `
    <tr class="hover:bg-bg3">
      <td class="${C.tdMain}">${esc(r.company_name)}</td>
      <td class="${C.td}">${esc(r.contact_name) || '—'}</td>
      <td class="${C.td}">${esc(r.source) || '—'}</td>
      <td class="${C.td}"><strong class="${scoreCls(r.score)}">${r.score || 0}</strong></td>
      <td class="${C.td}">${badge(STAGE[r.stage], cap(r.stage))}</td>
      <td class="${C.td}">${esc(r.assigned_to) || '—'}</td>
      <td class="${C.td}"><div class="flex gap-1.5">
        <button data-act="lead-view" data-id="${esc(r.id)}" class="${btn('ghost')}">View</button>
        <button data-act="lead-delete" data-id="${esc(r.id)}" class="${btn('danger')}">✕</button>
      </div></td>
    </tr>`).join('');
}

async function save(form) {
  const d = Object.fromEntries(new FormData(form));
  if (!d.company_name?.trim()) return toast('⚠ Company name is required', 'red');
  Object.assign(d, { score: 50, stage: 'new' });
  if (!hasDB()) { all.unshift({ ...d, id: 'demo-' + Date.now() }); render(); }
  else {
    try { await sb('leads', { method: 'POST', body: d }); await load(); }
    catch (e) { return toast('⚠ Save failed: ' + e.message, 'red'); }
  }
  form.reset(); closeModal('modal-add-lead'); toast('✅ Lead saved', 'green');
}

async function remove(id) {
  const lead = all.find((r) => r.id === id);
  if (!lead || !confirm(`Delete lead "${lead.company_name}"?`)) return;
  if (!hasDB() || id.startsWith('demo-')) { all = all.filter((r) => r.id !== id); render(); }
  else {
    try { await sb(`leads?id=eq.${id}`, { method: 'DELETE' }); await load(); }
    catch (e) { return toast('⚠ Delete failed: ' + e.message, 'red'); }
  }
  toast('🗑 Lead deleted', 'yellow');
}

function view(id) {
  const l = all.find((r) => r.id === id); if (!l) return;
  $('ld-name').textContent = l.company_name;
  $('ld-contact').textContent = l.contact_name || '—';
  $('ld-source').textContent = l.source || '—';
  $('ld-score').textContent = l.score || 0;
  $('ld-stage').textContent = l.stage || 'new';
  $('ld-rep').textContent = l.assigned_to || '—';
  $('ld-notes').textContent = l.notes || 'No notes yet.';
  $('ld-convert-btn').dataset.id = id;
  openModal('modal-lead-detail');
}

async function convert(el) {
  const lead = all.find((r) => r.id === el.dataset.id); if (!lead) return;
  if (!confirm(`Convert "${lead.company_name}" to a customer?`)) return;
  // PATCH the existing lead (the old code POSTed a duplicate row here)
  if (hasDB() && !lead.id.startsWith('demo-')) {
    try { await sb(`leads?id=eq.${lead.id}`, { method: 'PATCH', body: { stage: 'converted' } }); }
    catch (e) { return toast('⚠ ' + e.message, 'red'); }
  }
  lead.stage = 'converted'; render(); closeModal('modal-lead-detail');
  document.dispatchEvent(new CustomEvent('lead:converted', { detail: lead }));   // customers module will listen
  toast('🎉 Lead converted to Customer!', 'green');
}

registerActions({
  'leads-refresh': load, 'leads-filter': render, 'lead-save': save, 'lead-convert': convert,
  'lead-view': (el) => view(el.dataset.id), 'lead-delete': (el) => remove(el.dataset.id),
});
onPage('leads', load);
