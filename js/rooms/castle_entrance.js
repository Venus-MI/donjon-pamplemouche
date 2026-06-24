// Rooms of the first zone ("Entrée du château").
// Each room is described as a grid of characters, 32px per tile.
// Char legend:
//   '#' solid wall/floor
//   '=' platform (solid)
//   ' ' empty
//   'S' spawn point (empty tile)
//   'c' checkpoint / camp fire
//   '$' souls chest
//   'A' ability pickup (uses `pickups` metadata to know which)
//   'x' deadly pit (deals damage)
//   'e' enemy spawn (empty tile)
//   'B' mini-boss spawn (empty tile)
//   '<' door to previous room (left)
//   '>' door to next room (right)

(function(){
  const rooms = {

    // --- Room 1: Cour extérieure ---
    castle_entrance: {
      name: 'Cour extérieure',
      bg: ['#060415', '#1b0a2a'],
      pickups: {},  // no ability in this room
      tiles: [
        '##############################',
        '#                            #',
        '#                            #',
        '#                            #',
        '#                            #',
        '#                            #',
        '#                            #',
        '#                            #',
        '#                            #',
        '#          ==                #',
        '#                            #',
        '#    $              e        >',
        '#                            #',
        '#  S          e              #',
        '##############################',
      ],
      doors: {
        '>': { target: 'hall_entrance', entry: '<' }
      }
    },

    // --- Room 2: Hall d'entrée ---
    hall_entrance: {
      name: 'Hall d\'entrée',
      bg: ['#040414', '#201040'],
      pickups: {},
      tiles: [
        '########################################',
        '#                                      #',
        '#                                      #',
        '#                                      #',
        '#                                      #',
        '#    ==                      ==        #',
        '#                                      #',
        '#                                      #',
        '#            ==                        #',
        '#                                      #',
        '#                                      #',
        '<        e                  e          >',
        '#                                      #',
        '#######==xx==xx==xx==xx==xx==###########',
        '########################################',
      ],
      doors: {
        '<': { target: 'castle_entrance', entry: '>' },
        '>': { target: 'altar_room', entry: '<' }
      }
    },

    // --- Room 3: Salle de l'autel (double jump) ---
    altar_room: {
      name: 'Salle de l\'autel',
      bg: ['#04040f', '#30125a'],
      pickups: { A: 'double_jump' },
      tiles: [
        '##########################',
        '#                        #',
        '#                        #',
        '#                        #',
        '#                        #',
        '#                        #',
        '#          A             #',
        '#        ======          #',
        '#                        #',
        '#                        #',
        '#                        #',
        '<                        >',
        '#                        #',
        '#       c                #',
        '##########################',
      ],
      doors: {
        '<': { target: 'hall_entrance', entry: '>' },
        '>': { target: 'guardian_room', entry: '<' }
      }
    },

    // --- Room 4: Salle du gardien (mini-boss, dash) ---
    guardian_room: {
      name: 'Salle du gardien',
      bg: ['#060410', '#451650'],
      pickups: { A: 'dash' },
      tiles: [
        '##########################',
        '#                        #',
        '#                        #',
        '#                        #',
        '#                        #',
        '#                        #',
        '#          A             #',
        '#                        #',
        '#                        #',
        '#                        #',
        '#             B          #',
        '<                        #',
        '#                        #',
        '#                        #',
        '##########################',
      ],
      doors: {
        '<': { target: 'altar_room', entry: '>' }
      }
    }
  };

  window.Donjon = window.Donjon || {};
  window.Donjon.ROOMS = rooms;
})();
