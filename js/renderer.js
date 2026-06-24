// Renderer: draws the room, entities, player and effects as silhouettes
// with colored glow.

(function(){
  function resize(canvas) {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  function drawRoom(ctx, room, camera) {
    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, 0, ctx.canvas.height);
    grad.addColorStop(0, room.bg[0]);
    grad.addColorStop(1, room.bg[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    // Tiles (solid -> black silhouettes with faint gold edge)
    const T = room.tile;
    const x0 = Math.max(0, Math.floor(camera.x / T));
    const y0 = Math.max(0, Math.floor(camera.y / T));
    const x1 = Math.min(room.w - 1, Math.ceil((camera.x + ctx.canvas.width) / T));
    const y1 = Math.min(room.h - 1, Math.ceil((camera.y + ctx.canvas.height) / T));

    ctx.fillStyle = '#000';
    ctx.strokeStyle = 'rgba(255,200,50,0.25)';
    ctx.lineWidth = 1;

    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const c = room.tilesRaw[y][x];
        if (c === '#' || c === '=') {
          const px = x * T - camera.x;
          const py = y * T - camera.y;
          ctx.fillRect(px, py, T, T);
          ctx.strokeRect(px + 0.5, py + 0.5, T - 1, T - 1);
        } else if (c === 'x') {
          const px = x * T - camera.x;
          const py = y * T - camera.y;
          ctx.save();
          ctx.fillStyle = '#220008';
          ctx.fillRect(px, py, T, T);
          ctx.fillStyle = '#ff3344';
          ctx.shadowBlur = 6; ctx.shadowColor = '#ff3344';
          for (let i = 0; i < 4; i++) {
            ctx.beginPath();
            ctx.moveTo(px + i*8 + 2, py + T);
            ctx.lineTo(px + i*8 + 6, py + T - 10);
            ctx.lineTo(px + i*8 + 10, py + T);
            ctx.fill();
          }
          ctx.restore();
        }
      }
    }
  }

  function drawEntities(ctx, room, camera) {
    // Chests
    for (const c of room.entities.chests) {
      const px = c.x - camera.x;
      const py = c.y - camera.y;
      ctx.save();
      ctx.fillStyle = c.opened ? '#222' : '#000';
      ctx.strokeStyle = c.opened ? '#555' : '#ffc832';
      ctx.shadowBlur = c.opened ? 0 : 10;
      ctx.shadowColor = '#ffc832';
      ctx.fillRect(px, py, c.w, c.h);
      ctx.strokeRect(px + 0.5, py + 0.5, c.w - 1, c.h - 1);
      ctx.restore();
    }

    // Pickups (abilities)
    for (const p of room.entities.pickups) {
      const px = p.x - camera.x;
      const py = p.y - camera.y;
      ctx.save();
      const ab = Donjon.Abilities.ABILITIES[p.key];
      const col = ab ? ab.color : '#fff';
      ctx.fillStyle = '#000';
      ctx.strokeStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 16;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px + p.w/2, py + p.h/2, p.w/2, 0, Math.PI*2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Checkpoints
    for (const cp of room.entities.checkpoints) {
      const px = cp.x - camera.x;
      const py = cp.y - camera.y;
      ctx.save();
      ctx.fillStyle = '#000';
      ctx.strokeStyle = '#ff88ff';
      ctx.shadowColor = '#ff88ff';
      ctx.shadowBlur = 14;
      ctx.fillRect(px, py, cp.w, cp.h);
      ctx.strokeRect(px + 0.5, py + 0.5, cp.w - 1, cp.h - 1);
      // Little flame
      ctx.fillStyle = '#ff88ff';
      ctx.beginPath();
      ctx.arc(px + cp.w/2, py - 2, 4, 0, Math.PI*2);
      ctx.fill();
      ctx.restore();
    }

    // Doors
    for (const d of room.entities.doors) {
      const px = d.x - camera.x;
      const py = d.y - camera.y;
      ctx.save();
      ctx.strokeStyle = '#ffc832';
      ctx.shadowColor = '#ffc832';
      ctx.shadowBlur = 10;
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 2.5, py + 2.5, d.w - 5, d.h - 5);
      ctx.restore();
    }
  }

  function drawEnemies(ctx, room, camera) {
    ctx.save();
    ctx.shadowColor = '#ff5566';
    ctx.shadowBlur = 10;
    for (const e of room.entities.enemies) {
      if (!e.alive) continue;
      const px = e.x - camera.x;
      const py = e.y - camera.y;
      ctx.fillStyle = '#000';
      ctx.strokeStyle = '#ff5566';
      ctx.lineWidth = 1.2;
      ctx.fillRect(px, py, e.w, e.h);
      ctx.strokeRect(px + 0.5, py + 0.5, e.w - 1, e.h - 1);
    }
    ctx.shadowColor = '#ff88ff';
    ctx.shadowBlur = 16;
    for (const b of room.entities.bosses) {
      if (!b.alive) continue;
      const px = b.x - camera.x;
      const py = b.y - camera.y;
      ctx.fillStyle = '#000';
      ctx.strokeStyle = '#ff88ff';
      ctx.lineWidth = 2;
      ctx.fillRect(px, py, b.w, b.h);
      ctx.strokeRect(px + 0.5, py + 0.5, b.w - 1, b.h - 1);
    }
    ctx.restore();
  }

  function drawPlayer(ctx, p, camera) {
    const px = p.x - camera.x;
    const py = p.y - camera.y;
    ctx.save();
    ctx.fillStyle = '#000';
    ctx.strokeStyle = p.invuln > 0 && (p.invuln & 2) ? '#ffffff' : '#ffc832';
    ctx.shadowColor = '#ffc832';
    ctx.shadowBlur = 14;
    ctx.lineWidth = 1.5;
    ctx.fillRect(px, py, p.w, p.h);
    ctx.strokeRect(px + 0.5, py + 0.5, p.w - 1, p.h - 1);

    // Facing dot (eye)
    ctx.fillStyle = '#ffc832';
    const eyeX = px + (p.facing > 0 ? p.w - 5 : 2);
    ctx.fillRect(eyeX, py + 8, 3, 3);

    // Attack swing
    if (p.attackBox) {
      ctx.strokeStyle = '#ffc832';
      ctx.shadowColor = '#ffc832';
      ctx.shadowBlur = 18;
      ctx.lineWidth = 2;
      ctx.strokeRect(p.attackBox.x - camera.x, p.attackBox.y - camera.y, p.attackBox.w, p.attackBox.h);
    }
    ctx.restore();
  }

  function drawProjectiles(ctx, game, camera) {
    for (const pr of game.projectiles) {
      ctx.save();
      ctx.fillStyle = pr.color;
      ctx.shadowBlur = 10;
      ctx.shadowColor = pr.color;
      ctx.fillRect(pr.x - camera.x - 4, pr.y - camera.y - 2, 8, 4);
      ctx.restore();
    }
  }

  function drawAll(ctx, game) {
    drawRoom(ctx, game.room, game.camera);
    drawEntities(ctx, game.room, game.camera);
    drawEnemies(ctx, game.room, game.camera);
    drawProjectiles(ctx, game, game.camera);
    drawPlayer(ctx, game.player, game.camera);
    Donjon.Particles.render(ctx, game.camera);
  }

  window.Donjon = window.Donjon || {};
  window.Donjon.Renderer = { resize, drawAll };
})();
