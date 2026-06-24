// Main game entry: boots auth, loads save, builds initial room, runs the loop.

(function(){
  const TICK = 1000 / 60;

  const game = {
    canvas: null,
    ctx: null,
    running: false,
    acc: 0,
    lastTime: 0,
    room: null,
    player: null,
    camera: { x: 0, y: 0 },
    projectiles: [],
    doorCooldown: 0,
    save: {
      currentRoom: 'castle_entrance',
      spawn: null,
      unlocked: ['sword'],
      equipped: { attack: 'sword', s1: null, s2: null },
      openedChests: [],
      defeatedBosses: [],
      stats: { deaths: 0, playtime: 0 }
    },
    souls: 0,
    username: '',

    buildSave() {
      const A = Donjon.Abilities.state;
      return {
        currentRoom: game.room ? game.room.key : game.save.currentRoom,
        spawn: game.save.spawn,
        unlocked: A.unlocked.slice(),
        equipped: { ...A.equipped },
        openedChests: game.save.openedChests.slice(),
        defeatedBosses: game.save.defeatedBosses.slice(),
        stats: game.save.stats
      };
    },

    persist() {
      const snap = game.buildSave();
      game.save = { ...game.save, ...snap };
      Donjon.save.saveState(snap).catch(() => {});
    },

    respawn() {
      // Return to last checkpoint: reload current room from save.
      transitionTo(game.save.currentRoom, null, game.save.spawn);
      game.player.hp = game.player.maxHp;
      game.player.invuln = 60;
    }
  };

  window.Donjon = window.Donjon || {};
  window.Donjon.game = game;

  function transitionTo(key, entryDoor, overrideSpawn) {
    game.room = Donjon.World.loadRoom(key, game.save, entryDoor);
    const sp = overrideSpawn || game.room.spawnPoint;
    if (!game.player) {
      game.player = Donjon.Player.create(sp.x, sp.y);
    } else {
      game.player.x = sp.x;
      game.player.y = sp.y;
      game.player.vx = 0;
      game.player.vy = 0;
    }
    Donjon.Player.refreshAbilities(game.player);
    game.projectiles = [];
    Donjon.Particles.clear();
    game.save.currentRoom = key;
    // Ignore doors briefly so the entry door doesn't immediately re-trigger.
    game.doorCooldown = 20;
  }

  function updateCamera() {
    const cw = game.canvas.width;
    const ch = game.canvas.height;
    const p = game.player;
    let cx = p.x + p.w/2 - cw/2;
    let cy = p.y + p.h/2 - ch/2;
    cx = Math.max(0, Math.min(cx, game.room.pxW - cw));
    cy = Math.max(0, Math.min(cy, game.room.pxH - ch));
    if (game.room.pxW < cw) cx = (game.room.pxW - cw) / 2;
    if (game.room.pxH < ch) cy = (game.room.pxH - ch) / 2;
    game.camera.x = cx;
    game.camera.y = cy;
  }

  function tick() {
    const input = Donjon.input;
    const p = game.player;
    const room = game.room;

    if (input.menuPressed) {
      const menuEl = document.getElementById('menu');
      if (menuEl.classList.contains('hidden')) Donjon.UI.showMenu(true);
      else Donjon.UI.showMenu(false);
    }

    // Paused while menu/death are open.
    const menuOpen = !document.getElementById('menu').classList.contains('hidden');
    const deathOpen = !document.getElementById('death-screen').classList.contains('hidden');
    if (menuOpen || deathOpen) { Donjon.Input.consume(); return; }

    Donjon.Player.update(p, input, room, game);

    // Attack input (attack slot)
    if (input.attackPressed) {
      const atk = Donjon.Abilities.state.equipped.attack;
      if (atk && Donjon.Abilities.ABILITIES[atk]) {
        Donjon.Abilities.ABILITIES[atk].run(p, room, game);
      }
    }
    // Special slot buttons
    if (input.s1Pressed) {
      const k = Donjon.Abilities.state.equipped.s1;
      if (k && Donjon.Abilities.ABILITIES[k]) Donjon.Abilities.ABILITIES[k].run(p, room, game);
    }
    if (input.s2Pressed) {
      const k = Donjon.Abilities.state.equipped.s2;
      if (k && Donjon.Abilities.ABILITIES[k]) Donjon.Abilities.ABILITIES[k].run(p, room, game);
    }

    Donjon.Enemies.update(room.entities.enemies, room, p);
    Donjon.Enemies.updateBosses(room.entities.bosses, room, p, game);
    Donjon.Enemies.tryHitEnemies(p, room.entities.enemies, room.entities.bosses, game);
    Donjon.Enemies.updateProjectiles(game, room, room.entities.enemies, room.entities.bosses);

    // Interactions: chests, pickups, checkpoints, doors
    for (const c of room.entities.chests) {
      if (c.opened) continue;
      if (Donjon.Physics.aabb(p, { x: c.x, y: c.y, w: c.w, h: c.h })) {
        c.opened = true;
        game.save.openedChests.push(c.id);
        const reward = 50;
        Donjon.UI.toast('+' + reward + ' âmes');
        Donjon.Particles.spawn(c.x + c.w/2, c.y, {
          count: 24, color: '#ffc832', speed: 4, life: 40, spread: Math.PI, angle: -Math.PI/2
        });
        Donjon.save.reward(reward, 'chest').then(r => {
          if (r && r.ok) { game.souls = r.souls; Donjon.UI.setSouls(game.souls); }
        });
        game.persist();
      }
    }

    for (let i = room.entities.pickups.length - 1; i >= 0; i--) {
      const pk = room.entities.pickups[i];
      if (Donjon.Physics.aabb(p, pk)) {
        Donjon.Abilities.unlock(pk.key);
        Donjon.Player.refreshAbilities(p);
        Donjon.UI.toast('Débloqué: ' + Donjon.Abilities.ABILITIES[pk.key].label);
        Donjon.Particles.spawn(pk.x + pk.w/2, pk.y + pk.h/2, {
          count: 32, color: Donjon.Abilities.ABILITIES[pk.key].color,
          speed: 5, life: 40, spread: Math.PI*2
        });
        room.entities.pickups.splice(i, 1);
        game.persist();
      }
    }

    for (const cp of room.entities.checkpoints) {
      if (Donjon.Physics.aabb(p, cp)) {
        game.save.spawn = { x: cp.x - 4, y: cp.y - 4 };
        if (p.hp < p.maxHp) { p.hp = p.maxHp; Donjon.UI.toast('Ranimé'); }
        game.persist();
      }
    }

    if (game.doorCooldown > 0) {
      game.doorCooldown -= 1;
    } else {
      for (const d of room.entities.doors) {
        if (Donjon.Physics.aabb(p, d)) {
          const info = room.doors[d.key];
          if (info) {
            transitionTo(info.target, info.entry, null);
            game.persist();
            break;
          }
        }
      }
    }

    // HUD
    Donjon.UI.setHp(p.hp);

    // Death
    if (p.hp <= 0) {
      game.save.stats.deaths = (game.save.stats.deaths || 0) + 1;
      Donjon.UI.showDeath(true);
      game.persist();
    }

    updateCamera();
    Donjon.Particles.update();
    Donjon.Input.consume();
  }

  function loop(now) {
    if (!game.running) return;
    if (!game.lastTime) game.lastTime = now;
    game.acc += now - game.lastTime;
    game.lastTime = now;
    if (game.acc > 200) game.acc = 200;  // avoid huge jumps after pause
    while (game.acc >= TICK) {
      tick();
      game.acc -= TICK;
    }
    Donjon.Renderer.drawAll(game.ctx, game);
    requestAnimationFrame(loop);
  }

  function showLoginScreen() {
    document.getElementById('login-screen').classList.add('active');
    document.getElementById('game-root').classList.add('hidden');
    bindLoginForm();
  }

  function bindLoginForm() {
    if (bindLoginForm._bound) return;
    bindLoginForm._bound = true;

    const tabLogin = document.getElementById('tab-login');
    const tabReg = document.getElementById('tab-register');
    const formLogin = document.getElementById('form-login');
    const formReg = document.getElementById('form-register');
    const loginMsg = document.getElementById('login-msg');
    const regMsg = document.getElementById('reg-msg');

    function switchTab(which) {
      loginMsg.textContent = '';
      regMsg.textContent = '';
      tabLogin.classList.toggle('active', which === 'login');
      tabReg.classList.toggle('active', which === 'register');
      formLogin.style.display = which === 'login' ? 'block' : 'none';
      formReg.style.display = which === 'register' ? 'block' : 'none';
    }
    tabLogin.addEventListener('click', () => switchTab('login'));
    tabReg.addEventListener('click', () => switchTab('register'));

    async function doLogin() {
      loginMsg.textContent = '';
      const u = document.getElementById('login-user').value.trim();
      const p = document.getElementById('login-pass').value;
      if (!u || !p) { loginMsg.textContent = 'Remplis tous les champs'; return; }
      const r = await Donjon.auth.login(u, p).catch(() => ({ ok: false, error: 'Erreur réseau' }));
      if (!r.ok) { loginMsg.textContent = r.error; return; }
      finishLogin();
    }
    async function doRegister() {
      regMsg.textContent = '';
      const u = document.getElementById('reg-user').value.trim();
      const p = document.getElementById('reg-pass').value;
      const p2 = document.getElementById('reg-pass2').value;
      if (!u || !p) { regMsg.textContent = 'Remplis tous les champs'; return; }
      if (p !== p2) { regMsg.textContent = 'Les mots de passe ne correspondent pas'; return; }
      if (p.length < 4) { regMsg.textContent = 'Mot de passe: 4+ caractères'; return; }
      const r = await Donjon.auth.register(u, p).catch(() => ({ ok: false, error: 'Erreur réseau' }));
      if (!r.ok) { regMsg.textContent = r.error; return; }
      finishLogin();
    }

    document.getElementById('btn-login').addEventListener('click', doLogin);
    document.getElementById('btn-register').addEventListener('click', doRegister);

    // Enter key submits the active form
    formLogin.addEventListener('keydown', (e) => { if (e.key === 'Enter') doLogin(); });
    formReg.addEventListener('keydown', (e) => { if (e.key === 'Enter') doRegister(); });
  }

  async function finishLogin() {
    document.getElementById('login-screen').classList.remove('active');
    await startGame();
  }

  async function startGame() {
    // Fetch current profile / save
    let data;
    try {
      data = await Donjon.save.me();
    } catch (e) {
      data = { ok: false };
    }
    if (!data || !data.ok) {
      Donjon.auth.clear();
      showLoginScreen();
      return;
    }
    await launchWithProfile(data);
  }

  async function launchWithProfile(data) {
    game.username = data.username;
    game.souls = data.souls || 0;
    if (data.save) game.save = { ...game.save, ...data.save };
    Donjon.Abilities.loadFromSave(game.save);

    Donjon.UI.setName(game.username);
    Donjon.UI.setSouls(game.souls);
    document.getElementById('login-screen').classList.remove('active');
    document.getElementById('game-root').classList.remove('hidden');

    if (!game.canvas) {
      game.canvas = document.getElementById('game');
      game.ctx = game.canvas.getContext('2d');
      Donjon.Renderer.resize(game.canvas);
      window.addEventListener('resize', () => Donjon.Renderer.resize(game.canvas));
      Donjon.UI.bindMenuButtons(() => {});
    }

    transitionTo(game.save.currentRoom || 'castle_entrance', null, game.save.spawn);
    Donjon.UI.setHp(game.player.hp);

    if (!game.running) {
      game.running = true;
      game.lastTime = performance.now();
      requestAnimationFrame(loop);
    }
  }

  async function boot() {
    Donjon.UI.init();

    if (!Donjon.auth.isAuthed()) {
      showLoginScreen();
      return;
    }

    await startGame();
  }

  boot();
})();
