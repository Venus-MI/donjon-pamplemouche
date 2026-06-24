// Auth bootstrap for Donjon Pamplemouche
// Parses the token from URL hash (set by oasis hub), stores it, and exposes
// a helper object on window.Donjon.auth.

(function(){
  const saved = localStorage.getItem('donjon_token') || localStorage.getItem('pamp_token') || '';
  let token = saved;
  const m = location.hash.match(/token=([a-f0-9]+)/);
  if (m) {
    token = m[1];
    localStorage.setItem('donjon_token', token);
    localStorage.setItem('pamp_token', token);
    // Clean the hash so we don't leave the token in the URL
    history.replaceState(null, '', location.pathname + location.search);
  }

  function setToken(t) {
    token = t;
    if (t) {
      localStorage.setItem('donjon_token', t);
      localStorage.setItem('pamp_token', t);
    }
  }

  async function login(username, password) {
    const r = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const d = await r.json();
    if (d && d.ok && d.token) {
      setToken(d.token);
      return { ok: true, username: d.username };
    }
    return { ok: false, error: (d && d.error) || 'Erreur de connexion' };
  }

  async function register(username, password) {
    const r = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const d = await r.json();
    if (d && d.ok && d.token) {
      setToken(d.token);
      return { ok: true, username: d.username };
    }
    return { ok: false, error: (d && d.error) || 'Erreur d\'inscription' };
  }

  window.Donjon = window.Donjon || {};
  window.Donjon.auth = {
    get token() { return token; },
    headers() {
      return token ? { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' };
    },
    isAuthed() { return !!token; },
    clear() {
      token = '';
      localStorage.removeItem('donjon_token');
    },
    setToken,
    login,
    register
  };
})();
