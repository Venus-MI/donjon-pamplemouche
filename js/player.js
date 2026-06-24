// Player state and per-tick update.

(function(){
  function create(x, y) {
    return {
      x, y, w: 20, h: 34,
      vx: 0, vy: 0,
      facing: 1,
      onGround: false,
      wallTouch: 0,
      jumpsLeft: 0,
      maxJumps: 1,  // updated when double_jump equipped
      attackTimer: 0,
      attackBox: null,
      invuln: 0,
      hp: 3,
      maxHp: 3,
      dashing: 0,
      dashCooldown: 0,
      justJumped: 0
    };
  }

  function update(p, input, room, game) {
    const SPEED = 3.2;
    const JUMP = 11;

    if (p.dashing > 0) {
      p.dashing -= 1;
      // dash overrides normal horizontal control
    } else {
      if (input.left) { p.vx = -SPEED; p.facing = -1; }
      else if (input.right) { p.vx = SPEED; p.facing = 1; }
      else { p.vx *= 0.7; if (Math.abs(p.vx) < 0.1) p.vx = 0; }
    }

    // Jump (shared with jump button)
    if (input.jumpPressed) {
      if (p.onGround) {
        p.vy = -JUMP;
        p.jumpsLeft = p.maxJumps - 1;
        p.justJumped = 4;
        Donjon.Particles.spawn(p.x + p.w/2, p.y + p.h, {
          count: 5, color: '#ffc832', speed: 1.5, life: 14,
          spread: 1.2, angle: Math.PI/2, gravity: 0.1
        });
      } else if (p.jumpsLeft > 0 && Donjon.Abilities.isUnlocked('double_jump')
                 && (Donjon.Abilities.state.equipped.s1 === 'double_jump' || Donjon.Abilities.state.equipped.s2 === 'double_jump')) {
        Donjon.Abilities.ABILITIES.double_jump.run(p, room, game);
      }
    }

    // Cooldown timers
    if (p.attackTimer > 0) p.attackTimer -= 1;
    else p.attackBox = null;
    if (p.invuln > 0) p.invuln -= 1;
    if (p.dashCooldown > 0) p.dashCooldown -= 1;
    if (p.justJumped > 0) p.justJumped -= 1;

    // Physics
    const res = Donjon.Physics.moveAndCollide(p, room);
    p.onGround = res.onGround;
    p.wallTouch = res.wall;
    if (p.onGround) {
      // refresh air jumps
      p.jumpsLeft = p.maxJumps - 1;
      if (p.jumpsLeft < 0) p.jumpsLeft = 0;
    }
    if (res.deadly) {
      hit(p, 99);  // instant kill on spikes
    }
  }

  function hit(p, dmg) {
    if (p.invuln > 0) return;
    p.hp -= dmg;
    p.invuln = 40;
    p.vy = -4;
    p.vx = -p.facing * 3;
    Donjon.Particles.spawn(p.x + p.w/2, p.y + p.h/2, {
      count: 12, color: '#ff5566', speed: 3, life: 24, spread: Math.PI*2, gravity: 0.1
    });
  }

  // Refresh max jumps based on equipped abilities.
  function refreshAbilities(p) {
    const eq = Donjon.Abilities.state.equipped;
    const hasDouble = (eq.s1 === 'double_jump' || eq.s2 === 'double_jump');
    p.maxJumps = hasDouble ? 2 : 1;
  }

  window.Donjon = window.Donjon || {};
  window.Donjon.Player = { create, update, hit, refreshAbilities };
})();
