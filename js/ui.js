// HUD / menu / toasts.

(function(){
  const els = {};

  function init() {
    els.name = document.getElementById('hud-name');
    els.souls = document.getElementById('hud-souls');
    els.hp = document.getElementById('hud-hp');
    els.menu = document.getElementById('menu');
    els.death = document.getElementById('death-screen');
    els.toast = document.getElementById('toast');
    els.slotAttack = document.getElementById('slot-attack');
    els.slotS1 = document.getElementById('slot-s1');
    els.slotS2 = document.getElementById('slot-s2');
    els.unlockedList = document.getElementById('unlocked-list');
    els.convAmount = document.getElementById('conv-amount');
    els.convMsg = document.getElementById('conv-msg');
  }

  function setName(n) { if (els.name) els.name.textContent = n || '—'; }
  function setSouls(s) { if (els.souls) els.souls.textContent = s || 0; }
  function setHp(h) { if (els.hp) els.hp.textContent = h; }

  function toast(msg, ms=1600) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.remove('hidden');
    clearTimeout(els.toast._t);
    els.toast._t = setTimeout(() => els.toast.classList.add('hidden'), ms);
  }

  function showMenu(show) {
    if (!els.menu) return;
    if (show) {
      refreshAbilityMenu();
      els.menu.classList.remove('hidden');
    } else {
      els.menu.classList.add('hidden');
    }
  }

  function showDeath(show) {
    if (!els.death) return;
    els.death.classList[show ? 'remove' : 'add']('hidden');
  }

  function refreshAbilityMenu() {
    const A = Donjon.Abilities;
    const eq = A.state.equipped;
    els.slotAttack.textContent = eq.attack ? A.ABILITIES[eq.attack].label : '—';
    els.slotS1.textContent = eq.s1 ? A.ABILITIES[eq.s1].label : '—';
    els.slotS2.textContent = eq.s2 ? A.ABILITIES[eq.s2].label : '—';

    els.unlockedList.innerHTML = '';
    for (const key of A.state.unlocked) {
      const def = A.ABILITIES[key];
      if (!def) continue;
      const chip = document.createElement('button');
      chip.className = 'unlocked-chip';
      chip.textContent = def.label;
      if (eq.attack === key || eq.s1 === key || eq.s2 === key) chip.classList.add('on');
      chip.style.borderColor = def.color;
      chip.style.color = def.color;
      chip.addEventListener('click', () => {
        // Cycle equip: if attack ability, swap attack slot. If special, try s1 then s2, else clear.
        if (def.slot === 'attack') {
          A.equip('attack', key);
        } else {
          if (eq.s1 === key) A.equip('s1', null);
          else if (eq.s2 === key) A.equip('s2', null);
          else if (!eq.s1) A.equip('s1', key);
          else if (!eq.s2) A.equip('s2', key);
          else A.equip('s1', key);
        }
        refreshAbilityMenu();
        if (window.Donjon.game && window.Donjon.game.player) {
          Donjon.Player.refreshAbilities(window.Donjon.game.player);
        }
        Donjon.save.saveState(window.Donjon.game ? window.Donjon.game.buildSave() : {});
      });
      els.unlockedList.appendChild(chip);
    }
  }

  function bindMenuButtons(onClose) {
    document.getElementById('btn-menu').addEventListener('click', () => showMenu(true));
    document.getElementById('btn-close-menu').addEventListener('click', () => {
      showMenu(false);
      if (onClose) onClose();
    });
    document.getElementById('conv-souls-pamp').addEventListener('click', async () => {
      const amount = parseInt(els.convAmount.value, 10);
      const r = await Donjon.save.convertSoulsToPamp(amount);
      if (r && r.ok) {
        setSouls(r.souls);
        els.convMsg.textContent = '+' + r.pampGained + ' PAMP';
      } else {
        els.convMsg.textContent = r && r.error || 'Erreur';
      }
    });
    document.getElementById('conv-pamp-souls').addEventListener('click', async () => {
      const amount = parseInt(els.convAmount.value, 10);
      const r = await Donjon.save.convertPampToSouls(amount);
      if (r && r.ok) {
        setSouls(r.souls);
        els.convMsg.textContent = '+' + r.soulsGained + ' âmes';
      } else {
        els.convMsg.textContent = r && r.error || 'Erreur';
      }
    });
    document.getElementById('btn-respawn').addEventListener('click', () => {
      showDeath(false);
      if (window.Donjon.game && window.Donjon.game.respawn) window.Donjon.game.respawn();
    });
  }

  window.Donjon = window.Donjon || {};
  window.Donjon.UI = { init, setName, setSouls, setHp, toast, showMenu, showDeath, refreshAbilityMenu, bindMenuButtons };
})();
