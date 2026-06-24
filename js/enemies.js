// Enemy and boss AI (basic patrol + contact damage, mini-boss hops).

(function(){
  const P = () => Donjon.Physics;

  function update(enemies, room, player) {
    for (const e of enemies) {
      if (!e.alive) continue;
      e.vy = e.vy || 0;

      // Patrol: flip direction when hitting a wall or reaching a ledge.
      const ahead = {
        x: e.x + (e.vx > 0 ? e.w + 2 : -2),
        y: e.y + e.h + 2,
        w: 2, h: 2
      };
      const T = room.tile;
      const tx = Math.floor(ahead.x / T);
      const ty = Math.floor(ahead.y / T);
      if (!Donjon.World.tileAt(room, tx, ty)) {
        // No floor ahead — flip
        e.vx = -e.vx;
      }

      const res = P().moveAndCollide(e, room);
      if (res.hitX) e.vx = -e.vx;

      // Contact damage
      if (P().aabb(e, player)) {
        Donjon.Player.hit(player, 1);
      }
    }
  }

  function updateBosses(bosses, room, player, game) {
    for (const b of bosses) {
      if (!b.alive) continue;
      b.vy = b.vy || 0;
      b.cd = (b.cd || 0) - 1;

      const dx = (player.x + player.w/2) - (b.x + b.w/2);
      const dir = Math.sign(dx) || 1;

      if (b.cd <= 0 && b.onGround !== false) {
        // Hop toward player
        b.vx = 2.5 * dir;
        b.vy = -8;
        b.cd = 60;
      }
      b.vx *= 0.97;

      const res = P().moveAndCollide(b, room);
      b.onGround = res.onGround;
      if (res.hitX) b.vx = 0;

      if (P().aabb(b, player)) {
        Donjon.Player.hit(player, 1);
      }
    }
  }

  function tryHitEnemies(player, enemies, bosses, game) {
    if (!player.attackBox) return 0;
    let killed = 0;
    const hit = (list) => {
      for (const e of list) {
        if (!e.alive || e._hitThisSwing) continue;
        if (P().aabb(player.attackBox, e)) {
          e.hp -= 1;
          e._hitThisSwing = true;
          e.vx = 4 * Math.sign(e.x - player.x || 1);
          e.vy = -3;
          Donjon.Particles.spawn(e.x + e.w/2, e.y + e.h/2, {
            count: 8, color: '#ffc832', speed: 3, life: 18, spread: Math.PI*2
          });
          if (e.hp <= 0) {
            e.alive = false;
            killed += 1;
            Donjon.Particles.spawn(e.x + e.w/2, e.y + e.h/2, {
              count: 20, color: '#ff88ff', speed: 4, life: 32, spread: Math.PI*2
            });
          }
        }
      }
    };
    hit(enemies);
    hit(bosses);
    // Reset hit flags when the attack ends
    if (player.attackTimer <= 1) {
      for (const e of enemies) e._hitThisSwing = false;
      for (const e of bosses) e._hitThisSwing = false;
    }
    return killed;
  }

  function updateProjectiles(game, room, enemies, bosses) {
    for (let i = game.projectiles.length - 1; i >= 0; i--) {
      const pr = game.projectiles[i];
      pr.x += pr.vx;
      pr.y += pr.vy;
      pr.life -= 1;
      const T = room.tile;
      const tx = Math.floor(pr.x / T);
      const ty = Math.floor(pr.y / T);
      let remove = false;
      if (pr.life <= 0 || Donjon.World.tileAt(room, tx, ty)) remove = true;

      if (!remove) {
        const check = (list) => {
          for (const e of list) {
            if (!e.alive) continue;
            if (pr.x > e.x && pr.x < e.x + e.w && pr.y > e.y && pr.y < e.y + e.h) {
              e.hp -= pr.dmg;
              remove = true;
              if (e.hp <= 0) {
                e.alive = false;
                Donjon.Particles.spawn(e.x + e.w/2, e.y + e.h/2, {
                  count: 18, color: '#ff88ff', speed: 4, life: 28, spread: Math.PI*2
                });
              }
              break;
            }
          }
        };
        check(enemies);
        if (!remove) check(bosses);
      }
      if (remove) game.projectiles.splice(i, 1);
    }
  }

  window.Donjon = window.Donjon || {};
  window.Donjon.Enemies = { update, updateBosses, tryHitEnemies, updateProjectiles };
})();
