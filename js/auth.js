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

  // Credential submission (login / register) is now owned by the centralized
  // Pamplemouche login page (https://login.pamplemouche.com). The inline
  // fetch('/api/login') / fetch('/api/register') flow has been removed; the UI
  // redirects there via PampAuth.redirectToLogin().

  window.Donjon = window.Donjon || {};
  window.Donjon.auth = {
    get token() { return (window.PampAuth && PampAuth.getToken()) || token; },
    headers() {
      const t = this.token;
      return t ? { 'Authorization': 'Bearer ' + t, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' };
    },
    isAuthed() { return !!this.token; },
    clear() {
      token = '';
      localStorage.removeItem('donjon_token');
    },
    setToken
  };
})();
