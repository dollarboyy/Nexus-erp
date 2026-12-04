// js/modules/employees.js
// Employees module. Salary is monthly KES. No fake payroll runs.
import { sb, hasDB } from './supabase.js';
import { $, C, btn, badge, esc, fmt, fmtDate, toast, setState, closeModal, registerActions } from './ui.js';
import { onPage } from './router.js';

let demoEmployees = [
  { id: 'emp-demo-1', full_name: 'James Mwangi', email: 'james@company.co.ke', phone: '+254 722 100 100', role: 'Sales Lead', department: 'Sales', salary: 85000, status: 'active', hire_date: '2024-02-01' },
  { id: 'emp-demo-2', full_name: 'Amina Hassan', email: 'amina@company.co.ke', phone: '+254 733 200 200', role: 'Sales Rep', department: 'Sales', salary: 65000, status: 'active', hire_date: '2024-06-15' },
  { id: 'emp-demo-3', full_name: 'Brian Ochieng', email: 'brian@company.co.ke', phone: '+254 700 300 300', role: 'Operations Manager', department: 'Operations', salary: 95000, status: 'active', hire_date: '2023-11-01' },
  { id: 'emp-demo-4', full_name: 'Sarah Njeri', email: 'sarah@company.co.ke', phone: '+254 711 400 400', role: 'Accountant', department: 'Finance', salary: 75000, status: 'on_leave', hire_date: '2025-01-10' },
];

let allEmployees = [];
const statusColor = (s) => ({ active: 'green', on_leave: 'yellow', inactive: 'grey' }[s] || 'grey');
const cap = (s = '') => s ? s.replace('_', ' ').replace(/^\w/, (c) => c.toUpperCase()) : '';

async function fetchEmployees() {
  if (hasDB()) allEmployees = await sb('employees?select=*&order=created_at.desc');
  else allEmployees = [...demoEmployees];
}

function filtered() {
  const q = ($('employees-search')?.value || '').toLowerCase();
  const dept = $('employees-filter-dept')?.value || '';
  const status = $('employees-filter-status')?.value || '';
  return allEmployees.filter((e) => {
    if (dept && e.department !== dept) return false;
    if (status && e.status !== status) return false;
    if (q && !`${e.full_name} ${e.role} ${e.email}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

function render() {
  const rows = filtered();
  const count = $('employees-count'); if (count) count.textContent = rows.length;
  const payroll = $('employees-payroll'); if (payroll) payroll.textContent = fmt(rows.filter((r) => r.status === 'active').reduce((s, r) => s + Number(r.salary || 0), 0));
  if (!allEmployees.length || !rows.length) return setState('employees', 'empty');
  setState('employees', 'table');
  const tbody = $('employees-tbody'); if (!tbody) return;
  tbody.innerHTML = rows.map((e) => `
    <tr class="border-t border-line hover:bg-bg3/50">
      <td class="${C.tdMain}">${esc(e.full_name)}<div class="text-xs text-tx3">${esc(e.email || '')}</div></td>
      <td class="${C.td}">${esc(e.role || '—')}</td>
      <td class="${C.td}">${esc(e.department || '—')}</td>
      <td class="px-3.5 py-2.5 font-mono font-semibold">${fmt(e.salary)}</td>
      <td class="px-3.5 py-2.5">${badge(statusColor(e.status), cap(e.status))}</td>
      <td class="${C.td}">${fmtDate(e.hire_date)}</td>
      <td class="px-3.5 py-2.5 text-right whitespace-nowrap">
        <button data-act="employee-delete" data-id="${e.id}" class="${btn('danger')}">Delete</button>
      </td>
    </tr>`).join('');
}

async function load() {
  setState('employees', 'loading');
  try { await fetchEmployees(); render(); }
  catch (e) { toast(e.message || 'Failed to load employees', 'red'); setState('employees', 'empty'); }
}

registerActions({
  'employees-filter': () => render(),
  'employee-save': async (form) => {
    const data = Object.fromEntries(new FormData(form).entries());
    const name = (data.full_name || '').trim();
    if (!name) return toast('Employee name is required', 'yellow');
    const payload = {
      full_name: name,
      email: (data.email || '').trim(),
      phone: (data.phone || '').trim(),
      role: (data.role || '').trim(),
      department: data.department || 'Sales',
      salary: Number(data.salary || 0),
      status: data.status || 'active',
      hire_date: data.hire_date || new Date().toISOString().slice(0, 10),
    };
    try {
      if (hasDB()) await sb('employees', { method: 'POST', body: payload });
      else demoEmployees.unshift({ ...payload, id: `emp-demo-${Date.now()}` });
      closeModal('modal-add-employee');
      form.reset();
      toast('Employee saved', 'green');
      await fetchEmployees(); render();
    } catch (e) { toast(e.message || 'Failed to save employee', 'red'); }
  },
  'employee-delete': async (el) => {
    const id = el.dataset.id;
    const e = allEmployees.find((x) => String(x.id) === String(id));
    if (!confirm(`Delete employee "${e?.full_name || ''}"? This cannot be undone.`)) return;
    try {
      if (hasDB()) await sb(`employees?id=eq.${id}`, { method: 'DELETE' });
      else demoEmployees = demoEmployees.filter((x) => String(x.id) !== String(id));
      toast('Employee deleted', 'blue');
      await fetchEmployees(); render();
    } catch (e) { toast(e.message || 'Failed to delete employee', 'red'); }
  },
});

onPage('employees', load);