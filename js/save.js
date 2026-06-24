// Server REST calls for Donjon Pamplemouche.
// Uses the hostname-based API (same origin) so fetch paths stay relative.

(function(){
  const API = '/api/donjon';
  const auth = () => window.Donjon.auth;

  async function me() {
    const r = await fetch(API + '/me', { headers: auth().headers() });
    return r.json();
  }

  async function saveState(state) {
    const r = await fetch(API + '/save', {
      method: 'POST',
      headers: auth().headers(),
      body: JSON.stringify({ state: JSON.stringify(state) })
    });
    return r.json();
  }

  async function reward(souls, reason) {
    const r = await fetch(API + '/reward', {
      method: 'POST',
      headers: auth().headers(),
      body: JSON.stringify({ souls, reason })
    });
    return r.json();
  }

  async function convertSoulsToPamp(amount) {
    const r = await fetch(API + '/convert-souls-to-pamp', {
      method: 'POST',
      headers: auth().headers(),
      body: JSON.stringify({ amount })
    });
    return r.json();
  }

  async function convertPampToSouls(amount) {
    const r = await fetch(API + '/convert-pamp-to-souls', {
      method: 'POST',
      headers: auth().headers(),
      body: JSON.stringify({ amount })
    });
    return r.json();
  }

  window.Donjon.save = { me, saveState, reward, convertSoulsToPamp, convertPampToSouls };
})();
