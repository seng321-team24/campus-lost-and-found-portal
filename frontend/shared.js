const API_BASE = '/api/v1';

function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));
}

function getToken() {
  return localStorage.getItem('token');
}

function setToken(token) {
  if (token) localStorage.setItem('token', token);
  else localStorage.removeItem('token');
}

async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }

  if (!res.ok) {
    const err = new Error((data && data.message) || `HTTP ${res.status}`);
    err.status = res.status;
    err.code = data && data.code;
    throw err;
  }
  return data;
}

async function renderNav() {
  const nav = document.getElementById('main-nav');
  if (!nav) return;

  let user = null;
  if (getToken()) {
    try {
      user = await api('/users/me');
    } catch {
      setToken(null);
    }
  }

  const links = [
    '<a href="/index.html">İlanlar</a>',
  ];

  if (user) {
    links.push('<a href="/create-item.html">İlan Ver</a>');
    links.push('<a href="/my-items.html">İlanlarım</a>');
    links.push('<a href="/my-claims.html">Taleplerim</a>');
    if (user.role === 'STAFF' || user.role === 'MODERATOR') {
      links.push('<a href="/staff-claims.html">Personel</a>');
    }
    if (user.role === 'MODERATOR') {
      links.push('<a href="/admin.html">Admin</a>');
    }
    links.push('<a href="/profile.html">Profil</a>');
    links.push('<button type="button" id="logout-btn">Çıkış</button>');
  } else {
    links.push('<a href="/login.html">Giriş</a>');
    links.push('<a href="/register.html">Kayıt Ol</a>');
  }

  nav.innerHTML = links.join(' | ');
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      setToken(null);
      window.location.href = '/login.html';
    });
  }
}

document.addEventListener('DOMContentLoaded', renderNav);
