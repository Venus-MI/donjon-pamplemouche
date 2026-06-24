// Minimal particle system for Donjon Pamplemouche.
// Usage: Particles.spawn(x, y, opts); Particles.update(dt); Particles.render(ctx, camera);

(function(){
  const list = [];

  function spawn(x, y, opts={}) {
    const count = opts.count || 8;
    const color = opts.color || '#ffc832';
    const speed = opts.speed || 3;
    const life = opts.life || 30;
    const spread = opts.spread || Math.PI * 2;
    const base = opts.angle != null ? opts.angle : 0;
    for (let i = 0; i < count; i++) {
      const a = base + (Math.random() - 0.5) * spread;
      const s = speed * (0.4 + Math.random() * 0.8);
      list.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: life * (0.6 + Math.random() * 0.8),
        maxLife: life,
        color,
        size: opts.size || 3,
        gravity: opts.gravity != null ? opts.gravity : 0.15
      });
    }
  }

  function update() {
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= 0.98;
      p.life -= 1;
      if (p.life <= 0) list.splice(i, 1);
    }
  }

  function render(ctx, camera) {
    ctx.save();
    for (const p of list) {
      const t = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = t;
      ctx.fillStyle = p.color;
      ctx.shadowBlur = 8;
      ctx.shadowColor = p.color;
      const s = p.size * (0.5 + t * 0.5);
      ctx.fillRect((p.x - camera.x) - s/2, (p.y - camera.y) - s/2, s, s);
    }
    ctx.restore();
  }

  function clear() { list.length = 0; }

  window.Donjon = window.Donjon || {};
  window.Donjon.Particles = { spawn, update, render, clear };
})();
