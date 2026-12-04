// js/core/session.js
// Auth + persistence + theme + sidebar + notifications shell.
// No emojis. No demo login.
import { cfg, LS } from '../config.js';
import { $, toast, applyTheme, openModal, registerActions } from './ui.js';
import { auth } from './supabase.js';
import { navigate, getCurrentPage } from './router.js';

let refreshTimer = null;
let inactivityTimer = null;
const INACTIVITY_MS = 30 * 60 * 1000; // 30 minutes

// --- Session persistence ---
function saveSession(data) {
  cfg.accessToken = data.access_token || null;
  cfg.refreshToken = data.refresh_token || null;
  cfg.user = data.user || null;
  localStorage.setItem(LS.SESSION, JSON.stringify({
    access_token: cfg.accessToken,
    refresh_token: cfg.refreshToken,
    user: cfg.user,
    expires_at: data.expires_at || null,
  }));
}

function clearSession() {
  cfg.accessToken = null;
  cfg.refreshToken = null;
  cfg.user = null;
  localStorage.removeItem(LS.SESSION);
  clearTimeout(refreshTimer);
  clearTimeout(inactivityTimer);
}

function scheduleRefresh(expiresAt) {
  clearTimeout(refreshTimer);
  if (!expiresAt || !cfg.refreshToken) return;
  // Refresh 60 seconds before expiry
  const delay = Math.max(expiresAt * 1000 - Date.now() - 60000, 5000);
  refreshTimer = setTimeout(() => refreshSession().catch(() => doLogout(true)), delay);
}

export async function refreshSession() {
  if (!cfg.refreshToken) throw new Error('No refresh token');
  const data = await auth('token?grant_type=refresh_token', { refresh_token: cfg.refreshToken });
  saveSession(data);
  scheduleRefresh(data.expires_at);
  return data;
}

// Restore session on page load. Returns true if logged in.
export async function restoreSession() {
  // Theme first — no flash
  const theme = localStorage.getItem(LS.THEME) || 'dark';
  applyTheme(theme);
  const raw = localStorage.getItem(LS.SESSION);
  if (!raw) return false;
  try {
    const saved = JSON.parse(raw);
    if (!saved.access_token) return false;
    saveSession({
      access_token: saved.access_token,
      refresh_token: saved.refresh_token,
      user: saved.user,
      expires_at: saved.expires_at,
    });
    // If token looks expired, try refresh once
    if (saved.expires_at && saved.expires_at * 1000 < Date.now() + 60000) {
      await refreshSession();
    } else {
      scheduleRefresh(saved.expires_at);
    }
    updateSidebarUser();
    return true;
  } catch {
    clearSession();
    return false;
  }
}

// --- Login / Logout ---
export async function doLogin(email, password) {
  const data = await auth('token?grant_type=password', { email, password });
  saveSession(data);
  scheduleRefresh(data.expires_at);
  updateSidebarUser();
  resetInactivity();
  return data.user;
}

export async function doLogout(silent = false) {
  // Best-effort revoke on server, never block logout on network failure
  try {
    if (cfg.accessToken) await auth('logout', {});
  } catch { /* ignore */ }
  clearSession();
  updateSidebarUser();
  $('login-screen')?.classList.remove('hidden');
  if (!silent) toast('Signed out', 'blue');
}

function updateSidebarUser() {
  const email = cfg.user?.email || '';
  const name = cfg.user?.user_metadata?.full_name || email.split('@')[0] || 'Not signed in';
  const role = cfg.user?.user_metadata?.role || (cfg.user ? 'User' : '—');
  const initials = name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '--';
  const n = $('sidebar-user-name'); if (n) n.textContent = cfg.user ? name : 'Not signed in';
  const r = $('sidebar-user-role'); if (r) r.textContent = cfg.user ? role : '—';
  const i = $('sidebar-user-initials'); if (i) i.textContent = cfg.user ? initials : '--';
}

// --- Inactivity ---
function resetInactivity() {
  clearTimeout(inactivityTimer);
  if (!cfg.accessToken) return;
  inactivityTimer = setTimeout(() => {
    doLogout(true);
    toast('Session expired due to inactivity. Please sign in again.', 'yellow');
  }, INACTIVITY_MS);
}
['click', 'keydown', 'mousemove', 'touchstart'].forEach((ev) =>
  document.addEventListener(ev, resetInactivity, { passive: true }));

// --- Global actions (header / sidebar / login) ---
registerActions({
  login: async (form) => {
    const email = $('login-email')?.value.trim();
    const pwd = $('login-pwd')?.value;
    const err = $('login-error');
    if (!email || !pwd) {
      if (err) err.classList.remove('hidden');
      return;
    }
    try {
      await doLogin(email, pwd);
      if (err) err.classList.add('hidden');
      $('login-screen')?.classList.add('hidden');
      toast('Welcome back', 'green');
      navigate('dashboard');
    } catch (e) {
      if (err) err.classList.remove('hidden');
      toast(e.message || 'Login failed', 'red');
    }
  },
  logout: () => doLogout(),
  'toggle-theme': () => {
    const next = document.documentElement.classList.contains('light') ? 'dark' : 'light';
    applyTheme(next);
  },
  'toggle-sidebar': () => {
    $('sidebar')?.classList.toggle('-translate-x-full');
    $('sidebar-overlay')?.classList.toggle('hidden');
  },
  'toggle-notif': () => {
    $('notif-panel')?.classList.toggle('hidden');
  },
  'quick-add': () => {
    // Per-page quick add. Leads is the only add modal so far.
    if (getCurrentPage() === 'leads') openModal('modal-add-lead');
    else navigate('leads').then(() => openModal('modal-add-lead'));
  },
});