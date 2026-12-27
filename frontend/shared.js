(function () {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = '/style.css';
  document.head.appendChild(link);
})();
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
    '<a href="/index.html">Items</a>',
  ];

  if (user) {
    links.push('<a href="/create-item.html">Post Item</a>');
    links.push('<a href="/my-items.html">My Items</a>');
    links.push('<a href="/my-claims.html">My Claims</a>');
    if (user.role === 'STAFF' || user.role === 'MODERATOR') {
      links.push('<a href="/staff-claims.html">Staff</a>');
    }
    if (user.role === 'MODERATOR') {
      links.push('<a href="/admin.html">Admin</a>');
    }
    links.push('<a href="/profile.html">Profile</a>');
    links.push('<button type="button" id="logout-btn">Logout</button>');
  } else {
    links.push('<a href="/login.html">Login</a>');
    links.push('<a href="/register.html">Register</a>');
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

document.addEventListener('DOMContentLoaded', renderNav);;
