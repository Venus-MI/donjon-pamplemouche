// Tile-based AABB physics for Donjon Pamplemouche.
// Resolves X then Y against a room's solid grid.

(function(){
  const GRAVITY = 0.55;
  const MAX_FALL = 12;

  function solid(room, tx, ty) { return Donjon.World.tileAt(room, tx, ty); }

  // Move an axis-aligned box inside the room. The box object must have
  // { x, y, w, h, vx, vy }. Mutates it and returns { hitX, hitY, onGround, wall }.
  function moveAndCollide(box, room) {
    const T = room.tile;
    let hitX = 0, hitY = 0, onGround = false, wall = 0;

    // --- X axis ---
    box.x += box.vx;
    if (box.vx !== 0) {
      const dir = box.vx > 0 ? 1 : -1;
      const edge = dir > 0 ? box.x + box.w : box.x;
      const tx = Math.floor(edge / T);
      const ty0 = Math.floor(box.y / T);
      const ty1 = Math.floor((box.y + box.h - 1) / T);
      for (let ty = ty0; ty <= ty1; ty++) {
        if (solid(room, tx, ty)) {
          if (dir > 0) box.x = tx * T - box.w - 0.001;
          else box.x = (tx + 1) * T + 0.001;
          box.vx = 0;
          hitX = dir;
          wall = dir;
          break;
        }
      }
    }

    // --- Y axis ---
    box.vy += GRAVITY;
    if (box.vy > MAX_FALL) box.vy = MAX_FALL;
    box.y += box.vy;
    if (box.vy !== 0) {
      const dir = box.vy > 0 ? 1 : -1;
      const edge = dir > 0 ? box.y + box.h : box.y;
      const ty = Math.floor(edge / T);
      const tx0 = Math.floor(box.x / T);
      const tx1 = Math.floor((box.x + box.w - 1) / T);
      for (let tx = tx0; tx <= tx1; tx++) {
        if (solid(room, tx, ty)) {
          if (dir > 0) {
            box.y = ty * T - box.h - 0.001;
            onGround = true;
          } else {
            box.y = (ty + 1) * T + 0.001;
          }
          box.vy = 0;
          hitY = dir;
          break;
        }
      }
    }

    // --- Deadly tiles (pits / spikes) ---
    const cx0 = Math.floor(box.x / T);
    const cx1 = Math.floor((box.x + box.w - 1) / T);
    const cy0 = Math.floor(box.y / T);
    const cy1 = Math.floor((box.y + box.h - 1) / T);
    let deadly = 0;
    for (let ty = cy0; ty <= cy1 && !deadly; ty++) {
      for (let tx = cx0; tx <= cx1 && !deadly; tx++) {
        if (Donjon.World.deadlyAt(room, tx, ty)) deadly = 1;
      }
    }

    return { hitX, hitY, onGround, wall, deadly };
  }

  function aabb(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x &&
           a.y < b.y + b.h && a.y + a.h > b.y;
  }

  window.Donjon = window.Donjon || {};
  window.Donjon.Physics = { moveAndCollide, aabb, GRAVITY, MAX_FALL };
})();
