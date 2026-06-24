// Keyboard + touch input for Donjon Pamplemouche.
// Exposes a single `input` object with debounced "pressed" flags that are
// consumed once per tick by main.js.

(function(){
  const input = {
    left: false,
    right: false,
    up: false,
    down: false,
    jump: false,
    jumpPressed: false,
    attack: false,
    attackPressed: false,
    s1: false,
    s1Pressed: false,
    s2: false,
    s2Pressed: false,
    menuPressed: false
  };

  // --- Keyboard ---
  const keyMap = {
    'ArrowLeft': 'left',   'KeyA': 'left',
    'ArrowRight': 'right', 'KeyD': 'right',
    'ArrowUp': 'up',       'KeyW': 'up',
    'ArrowDown': 'down',   'KeyS': 'down',
    'Space': 'jump',       'KeyK': 'jump',
    'KeyJ': 'attack',
    'KeyL': 's1',
    'Semicolon': 's2', 'KeyM': 's2',
    'Escape': 'menu'
  };

  function isTypingTarget(e) {
    const t = e.target;
    if (!t) return false;
    const tag = t.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable;
  }

  window.addEventListener('keydown', (e) => {
    if (isTypingTarget(e)) return;
    const k = keyMap[e.code];
    if (!k) return;
    if (k === 'menu') { input.menuPressed = true; e.preventDefault(); return; }
    if (!input[k]) input[k + 'Pressed'] = true;
    input[k] = true;
    e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    if (isTypingTarget(e)) return;
    const k = keyMap[e.code];
    if (!k || k === 'menu') return;
    input[k] = false;
  });

  // --- Touch: virtual joystick ---
  const joy = document.getElementById('joy');
  const stick = document.getElementById('joy-stick');
  if (joy) {
    let joyId = null, baseX = 0, baseY = 0;
    const update = (cx, cy) => {
      const rect = joy.getBoundingClientRect();
      const dx = cx - (rect.left + rect.width/2);
      const dy = cy - (rect.top + rect.height/2);
      const max = rect.width/2 - 10;
      const dist = Math.min(max, Math.hypot(dx, dy));
      const a = Math.atan2(dy, dx);
      const sx = Math.cos(a) * dist;
      const sy = Math.sin(a) * dist;
      stick.style.transform = 'translate(calc(-50% + ' + sx + 'px), calc(-50% + ' + sy + 'px))';
      input.left  = sx < -8;
      input.right = sx > 8;
      input.up    = sy < -8;
      input.down  = sy > 8;
    };
    const reset = () => {
      stick.style.transform = 'translate(-50%, -50%)';
      input.left = input.right = input.up = input.down = false;
    };
    joy.addEventListener('touchstart', (e) => {
      const t = e.changedTouches[0];
      joyId = t.identifier;
      update(t.clientX, t.clientY);
      e.preventDefault();
    }, { passive: false });
    joy.addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === joyId) update(t.clientX, t.clientY);
      }
      e.preventDefault();
    }, { passive: false });
    const end = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === joyId) { joyId = null; reset(); }
      }
    };
    joy.addEventListener('touchend', end);
    joy.addEventListener('touchcancel', end);
  }

  // --- Touch buttons ---
  function bindTouchButton(id, key) {
    const el = document.getElementById(id);
    if (!el) return;
    const press = (e) => {
      if (!input[key]) input[key + 'Pressed'] = true;
      input[key] = true;
      e.preventDefault();
    };
    const rel = (e) => { input[key] = false; e.preventDefault(); };
    el.addEventListener('touchstart', press, { passive: false });
    el.addEventListener('touchend', rel, { passive: false });
    el.addEventListener('touchcancel', rel, { passive: false });
    // Also support mouse for desktop testing
    el.addEventListener('mousedown', press);
    el.addEventListener('mouseup', rel);
    el.addEventListener('mouseleave', rel);
  }
  bindTouchButton('tb-jump', 'jump');
  bindTouchButton('tb-attack', 'attack');
  bindTouchButton('tb-s1', 's1');
  bindTouchButton('tb-s2', 's2');

  // Prevent double-tap zoom (iPad).
  let lastTouch = 0;
  document.addEventListener('touchend', (e) => {
    const now = Date.now();
    if (now - lastTouch < 350) e.preventDefault();
    lastTouch = now;
  }, { passive: false });

  // Consume pressed flags: call this after the logic tick so edge events fire
  // exactly once.
  function consume() {
    input.jumpPressed = false;
    input.attackPressed = false;
    input.s1Pressed = false;
    input.s2Pressed = false;
    input.menuPressed = false;
  }

  window.Donjon = window.Donjon || {};
  window.Donjon.input = input;
  window.Donjon.Input = { consume };
})();
