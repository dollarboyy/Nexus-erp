// js/modules/dashboard.js
// Dashboard KPIs from real leads data. No fake numbers, no USD, no emojis.
import { sb, hasDB } from './supabase.js';
import { $, esc, fmt } from './ui.js';
import { onPage } from './router.js';
import { cfg } from './config.js';

const STAGES = ['new', 'working', 'qualified', 'converted', 'lost'];
const cap = (s = '') => s ? s[0].toUpperCase() + s.slice(1) : '';

function greeting() {
  const h = new Date().getHours();
  const part = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const name = cfg.user?.user_metadata?.full_name || cfg.user?.email?.split('@')[0] || '';
  return name ? `${part}, ${name}` : part;
}

async function load() {
  const g = $('dash-greeting');
  if (g) g.textContent = greeting();
  const d = $('dash-date');
  if (d) d.textContent = new Date().toLocaleDateString('en-KE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  let rows = [];
  if (hasDB()) {
    try { rows = await sb('leads?select=*'); }
    catch { rows = []; }
  }
  // DEMO mode: dashboard shows empty state, not fake numbers.
  // Leads module owns the DEMO array — dashboard does not invent data.

  const total = rows.length;
  const hot = rows.filter((r) => (r.score || 0) >= 80).length;
  const converted = rows.filter((r) => r.stage === 'converted').length;
  const convRate = total ? ((converted / total) * 100).toFixed(1) + '%' : '0%';
  const avg = total ? Math.round(rows.reduce((s, r) => s + (r.score || 0), 0) / total) : 0;

  const set = (id, v) => { const el = $(id); if (el) el.textContent = v; };
  set('dash-kpi-leads', total);
  set('dash-kpi-leads-sub', total ? `${converted} converted` : 'No leads yet');
  set('dash-kpi-hot', hot);
  set('dash-kpi-converted', converted);
  set('dash-kpi-conv-rate', `${convRate} conversion rate`);
  set('dash-kpi-avg', avg);
  set('dash-sales-total', `${total} leads`);

  // Leads by stage — bars scale to the largest stage count
  const bars = $('dash-sales-bars');
  const labels = $('dash-sales-labels');
  if (bars && labels) {
    const counts = STAGES.map((s) => rows.filter((r) => r.stage === s).length);
    const max = Math.max(...counts, 1);
    bars.innerHTML = counts.map((c, i) =>
      `<div class="flex-1 ${STAGES[i] === 'converted' ? 'bg-ok' : 'bg-accent/70'} rounded-t" style="height:${Math.max((c / max) * 100, 4)}%" title="${cap(STAGES[i])}: ${c}"></div>`
    ).join('');
    labels.innerHTML = STAGES.map((s) => `<span>${cap(s)}</span>`).join('');
  }

  // Top performers — by assigned leads, converted first
  const wrap = $('dash-top-performers');
  const empty = $('dash-top-empty');
  if (wrap) {
    const byRep = {};
    rows.forEach((r) => {
      const rep = r.assigned_to || 'Unassigned';
      byRep[rep] = byRep[rep] || { total: 0, converted: 0 };
      byRep[rep].total += 1;
      if (r.stage === 'converted') byRep[rep].converted += 1;
    });
    const list = Object.entries(byRep).sort((a, b) => b[1].converted - a[1].converted || b[1].total - a[1].total).slice(0, 4);
    if (!list.length) {
      wrap.innerHTML = '';
      empty?.classList.remove('hidden');
    } else {
      empty?.classList.add('hidden');
      wrap.innerHTML = list.map(([name, v], i) => `
        <div class="flex justify-between py-2.5 border-b border-line text-[13px] last:border-0">
          <span class="text-tx2">${i + 1}. ${esc(name)}</span>
          <span class="font-mono font-semibold">${v.converted} converted / ${v.total} leads</span>
        </div>`).join('');
    }
  }
}

onPage('dashboard', load);