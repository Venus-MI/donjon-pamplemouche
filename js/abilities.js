// Abilities definitions.
// Each ability has a slot, unlock flag, display label, and a `run` that mutates
// the player state. Slot values: 'attack' or 'special'.
//
// The `run` is triggered when the corresponding slot button is pressed.
// It receives (player, world, game).

(function(){
  const ABILITIES = {
    sword: {
      slot: 'attack',
      label: 'Épée',
      color: '#ffc832',
      cooldown: 18,
      run(p, world, game) {
        if (p.attackTimer > 0) return;
        p.attackTimer = 14;
        const dir = p.facing;
        p.attackBox = {
          x: p.x + (dir > 0 ? p.w : -24),
          y: p.y + 4,
          w: 24,
          h: p.h - 8,
          dir
        };
        Donjon.Particles.spawn(p.attackBox.x + 12, p.attackBox.y + p.attackBox.h/2, {
          count: 6, color: '#ffc832', speed: 2.5, life: 14, spread: 0.6,
          angle: dir > 0 ? 0 : Math.PI, gravity: 0
        });
      }
    },

    bow: {
      slot: 'attack',
      label: 'Arc',
      color: '#ffa844',
      cooldown: 24,
      run(p, world, game) {
        if (p.attackTimer > 0) return;
        p.attackTimer = 20;
        game.projectiles.push({
          x: p.x + p.w/2,
          y: p.y + p.h/2,
          vx: 7 * p.facing,
          vy: 0,
          life: 60,
          dmg: 1,
          color: '#ffa844'
        });
      }
    },

    double_jump: {
      slot: 'special',
      label: 'Double saut',
      color: '#88ff88',
      run(p, world, game) {
        if (!p.onGround && p.jumpsLeft > 0) {
          p.vy = -10;
          p.jumpsLeft -= 1;
          Donjon.Particles.spawn(p.x + p.w/2, p.y + p.h, {
            count: 10, color: '#88ff88', speed: 3, life: 22,
            spread: Math.PI, angle: Math.PI/2, gravity: 0.1
          });
        }
      }
    },

    dash: {
      slot: 'special',
      label: 'Dash',
      color: '#88c8ff',
      run(p, world, game) {
        if (p.dashCooldown > 0 || p.dashing) return;
        p.dashing = 12;
        p.dashCooldown = 50;
        p.vx = 9 * p.facing;
        p.vy = 0;
        p.invuln = 12;
        Donjon.Particles.spawn(p.x + p.w/2, p.y + p.h/2, {
          count: 14, color: '#88c8ff', speed: 4, life: 22, spread: 0.8,
          angle: p.facing > 0 ? Math.PI : 0, gravity: 0
        });
      }
    },

    wall_jump: {
      slot: 'special',
      label: 'Saut mural',
      color: '#ff88ff',
      run(p, world, game) {
        if (p.wallTouch && !p.onGround) {
          p.vy = -10;
          p.vx = -p.wallTouch * 6;
          p.facing = -p.wallTouch;
          Donjon.Particles.spawn(p.x + p.w/2, p.y + p.h/2, {
            count: 8, color: '#ff88ff', speed: 3, life: 18, spread: Math.PI,
            angle: 0, gravity: 0.1
          });
        }
      }
    },

    grapple: {
      slot: 'special',
      label: 'Grappin',
      color: '#aa66ff',
      run(p, world, game) {
        // Placeholder: simple forward lunge
        p.vx = 8 * p.facing;
        p.vy = -4;
      }
    }
  };

  // Which abilities are unlocked / equipped. Overwritten by save.
  const state = {
    unlocked: ['sword'],
    equipped: { attack: 'sword', s1: null, s2: null }
  };

  function isUnlocked(key) { return state.unlocked.includes(key); }
  function unlock(key) {
    if (!isUnlocked(key)) state.unlocked.push(key);
    // Auto-equip if the corresponding slot is empty.
    const ab = ABILITIES[key];
    if (!ab) return;
    if (ab.slot === 'attack' && !state.equipped.attack) state.equipped.attack = key;
    else if (ab.slot === 'special') {
      if (!state.equipped.s1) state.equipped.s1 = key;
      else if (!state.equipped.s2) state.equipped.s2 = key;
    }
  }

  function equip(slot, key) {
    if (key && !isUnlocked(key)) return false;
    if (key && ABILITIES[key]) {
      if (slot === 'attack' && ABILITIES[key].slot !== 'attack') return false;
      if ((slot === 's1' || slot === 's2') && ABILITIES[key].slot !== 'special') return false;
    }
    state.equipped[slot] = key;
    return true;
  }

  function loadFromSave(save) {
    if (!save) return;
    if (Array.isArray(save.unlocked)) state.unlocked = save.unlocked.slice();
    if (save.equipped) {
      state.equipped.attack = save.equipped.attack || 'sword';
      state.equipped.s1 = save.equipped.s1 || null;
      state.equipped.s2 = save.equipped.s2 || null;
    }
  }

  window.Donjon = window.Donjon || {};
  window.Donjon.Abilities = { ABILITIES, state, isUnlocked, unlock, equip, loadFromSave };
})();
