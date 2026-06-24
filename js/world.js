// World: holds the current room, spawn, and entity instancing.
// A "room" is a parsed tile grid plus lists of dynamic entities (enemies,
// chests, pickups, checkpoints).

(function(){
  const TILE = 32;

  function isSolidChar(c) { return c === '#' || c === '='; }
  function isDeadlyChar(c) { return c === 'x'; }

  // Parse a room definition (array of strings) into a runtime room object.
  function parseRoom(def, openedChests, unlockedPickups) {
    const h = def.tiles.length;
    const w = def.tiles[0].length;
    const solid = new Uint8Array(w * h);
    const deadly = new Uint8Array(w * h);

    const entities = {
      enemies: [],
      chests: [],
      pickups: [],
      checkpoints: [],
      bosses: [],
      doors: []
    };

    let spawn = null;

    for (let y = 0; y < h; y++) {
      const row = def.tiles[y];
      for (let x = 0; x < w; x++) {
        const c = row[x] || ' ';
        const idx = y * w + x;
        if (isSolidChar(c)) solid[idx] = 1;
        if (isDeadlyChar(c)) deadly[idx] = 1;

        const px = x * TILE;
        const py = y * TILE;

        if (c === 'S') spawn = { x: px, y: py };
        else if (c === 'e') entities.enemies.push({ x: px, y: py, hp: 2, vx: -0.6, w: 24, h: 28, type: 'guard', alive: true });
        else if (c === 'B') entities.bosses.push({ x: px, y: py, hp: 6, vx: 0, w: 40, h: 44, type: 'guardian', alive: true, phase: 0 });
        else if (c === '$') {
          const chestId = def.name + '|' + x + ',' + y;
          entities.chests.push({ x: px, y: py, w: 24, h: 24, id: chestId, opened: openedChests.includes(chestId) });
        }
        else if (c === 'A') {
          const key = def.pickups && def.pickups.A;
          if (key && !unlockedPickups.includes(key)) {
            entities.pickups.push({ x: px, y: py, w: 28, h: 28, key });
          }
        }
        else if (c === 'c') entities.checkpoints.push({ x: px, y: py, w: 28, h: 32 });
        else if (c === '<' || c === '>') entities.doors.push({ x: px, y: py, w: TILE, h: TILE, key: c });
      }
    }

    return {
      name: def.name,
      bg: def.bg,
      w, h,
      pxW: w * TILE,
      pxH: h * TILE,
      tile: TILE,
      solid, deadly,
      tilesRaw: def.tiles,
      entities,
      spawn,
      doors: def.doors || {}
    };
  }

  // Build a room, optionally entering through a specific door key.
  function loadRoom(key, state, entryDoor) {
    const def = Donjon.ROOMS[key];
    if (!def) throw new Error('Unknown room: ' + key);
    const room = parseRoom(def, state.openedChests || [], state.unlocked || []);
    room.key = key;

    // Pick a spawn location: specific door, or default 'S', or first open tile.
    // When entering by a door, we position the player *past* the door so they
    // don't immediately re-overlap it and bounce back.
    const PLAYER_W = 20;
    let sp = null;
    if (entryDoor) {
      const d = room.entities.doors.find(x => x.key === entryDoor);
      if (d) {
        let x;
        if (entryDoor === '<')      x = d.x + d.w + 4;        // push into the room (right of the left door)
        else if (entryDoor === '>') x = d.x - PLAYER_W - 4;   // push left of the right door
        else                        x = d.x + (d.w - PLAYER_W) / 2;
        sp = { x, y: d.y - 4 };
      }
    }
    if (!sp && room.spawn) sp = { x: room.spawn.x, y: room.spawn.y };
    if (!sp) sp = { x: 64, y: 64 };
    room.spawnPoint = sp;

    return room;
  }

  // Tile helpers (public)
  function tileAt(room, tx, ty) {
    if (tx < 0 || ty < 0 || tx >= room.w || ty >= room.h) return 1;
    return room.solid[ty * room.w + tx];
  }
  function deadlyAt(room, tx, ty) {
    if (tx < 0 || ty < 0 || tx >= room.w || ty >= room.h) return 0;
    return room.deadly[ty * room.w + tx];
  }

  window.Donjon = window.Donjon || {};
  window.Donjon.World = { TILE, loadRoom, parseRoom, tileAt, deadlyAt };
})();
