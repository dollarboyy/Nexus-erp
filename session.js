// Login, logout, theme, mobile sidebar, notifications, inactivity timeout
import { cfg } from '../config.js';
import { $, registerActions } from './ui.js';

const SENSITIVE = ['payroll', 'employees', 'security', 'payments'];
let timer, page = 'dashboard';

async function login() {
  const email = $('login-email').value.trim(), password = $('login-pwd').value;
  try {
    if (cfg.SUPABASE_URL) {
      const r = await fetch(`${cfg.SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: 'POST', headers: { apikey: cfg.SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!r.ok) throw 0;
      cfg.accessToken = (await r.json()).access_token;
    } else if (email !== cfg.DEMO.email || password !== cfg.DEMO.password) throw 0;
    $('login-screen').classList.add('hidden');
    document.dispatchEvent(new CustomEvent('nexus:login'));
  } catch {
    const e = $('login-error'); e.classList.remove('hidden'); setTimeout(() => e.classList.add('hidden'), 3000);
  }
}
function logout() { cfg.accessToken = null; $('login-screen').classList.remove('hidden'); }

function toggleTheme() {
  const light = document.documentElement.classList.toggle('light');
  $('theme-btn').textContent = light ? '☀️' : '🌙';
  localStorage.setItem('nexus-theme', light ? 'light' : 'dark');
}

function resetTimer() {
  clearTimeout(timer);
  if (SENSITIVE.includes(page)) timer = setTimeout(() => { alert('⏱ Session expired after 15 minutes of inactivity.'); logout(); }, 15 * 60 * 1000);
}

export function initSession() {
  if (document.documentElement.classList.contains('light')) $('theme-btn').textContent = '☀️';
  registerActions({
    login, logout, 'toggle-theme': toggleTheme,
    'toggle-sidebar': () => { $('sidebar').classList.toggle('-translate-x-full'); $('sidebar-overlay').classList.toggle('hidden'); },
    'toggle-notif': () => $('notif-panel').classList.toggle('hidden'),
  });
  document.addEventListener('nexus:page', (e) => { page = e.detail; resetTimer(); });
  ['mousemove', 'keydown', 'click', 'touchstart', 'scroll'].forEach((ev) => document.addEventListener(ev, resetTimer, { passive: true }));
}
