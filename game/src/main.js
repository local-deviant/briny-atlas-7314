// The Salted Compass — browser wiring: input, screen flow, floaters, sound,
// and deterministic ?shot= states used for the entry screenshots.

import {
  newRun, enterNode, playCard, endTurn, takeReward, advanceFloor,
  buyShopCard, buyShopRelic, removeCardAt, upgradeCardAt, restHeal,
  applyEventChoice, startCombat,
} from './engine.js';
import {
  W, H, drawTitle, drawMap, drawCombat, drawReward, drawShop, drawEvent,
  drawRest, drawTreasure, drawEnd, drawDeckOverlay, drawTooltip,
} from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let seed = Number(params.get('seed')) || (Date.now() % 100000);

let run = newRun(seed);
let screen = 'title'; // title | run (run.screen drives the rest)
const ui = {
  mouse: { x: -99, y: -99 }, buttons: [], floaters: [], shake: 0,
  tooltip: null, removeMode: false, upgradeMode: false, deckOpen: false,
};

function floater(text, x, y, color, size = 34) {
  ui.floaters.push({ text, x, y, color, size, age: 0 });
}

function handleEvents(events) {
  for (const e of events) {
    if (e.kind === 'hit') {
      floater(e.hpDamage ? `-${e.hpDamage}` : 'BLOCKED', 920, 300, '#ffd66e', 40);
      ui.shake = 9; sfx.hit();
    } else if (e.kind === 'enemyHit') {
      floater(e.hpDamage ? `-${e.hpDamage} HP` : 'BLOCKED', 255, 300, '#ff8a7a', 38);
      ui.shake = e.hpDamage ? 11 : 4; sfx.hurt();
    } else if (e.kind === 'block') { floater(`+${e.amount} Block`, 255, 340, '#8fd0e8', 28); sfx.block(); }
    else if (e.kind === 'heal' && e.amount) { floater(`+${e.amount} HP`, 255, 340, '#8fe8a8', 30); sfx.heal(); }
    else if (e.kind === 'gold') { floater(`+${e.amount} gold`, 255, 340, '#e8b64c', 28); sfx.gold(); }
    else if (e.kind === 'weak') floater('Weak!', 920, 250, '#e88fd0', 28);
    else if (e.kind === 'vuln') floater('Vulnerable!', 920, 250, '#ffb27a', 28);
    else if (e.kind === 'strength') floater(`+${e.amount} Strength`, 255, 300, '#ffd66e', 28);
    else if (e.kind === 'enemyBuff') floater('It grows stronger!', 920, 250, '#c9a8ff', 28);
    else if (e.kind === 'enemyDebuff') floater('Debuffed!', 255, 280, '#e88fd0', 30);
    else if (e.kind === 'enemyBlock') floater(`+${e.amount} Block`, 920, 300, '#8fd0e8', 28);
    else if (e.kind === 'self') floater(`-${e.amount} HP`, 255, 320, '#ff8a7a', 26);
    else if (e.kind === 'win') sfx.win();
    else if (e.kind === 'lose') sfx.lose();
  }
}

function freshRun(newSeed) {
  seed = newSeed;
  run = newRun(seed);
  ui.removeMode = false; ui.upgradeMode = false; ui.deckOpen = false;
  ui.floaters = [];
}

function act(id) {
  if (id === 'deck') { ui.deckOpen = true; sfx.click(); return; }
  if (id === 'closedeck') { ui.deckOpen = false; sfx.click(); return; }
  if (screen === 'title') {
    if (id === 'start') { screen = 'run'; sfx.turn(); }
    return;
  }
  const s = run.screen;
  if (id === 'restart') { freshRun((Date.now() % 100000) + 1); screen = 'run'; sfx.turn(); return; }
  if (s === 'map' && id.startsWith('node:')) {
    enterNode(run, run.map[run.floor - 1][Number(id.slice(5))]);
    sfx.click();
  } else if (s === 'combat' && id.startsWith('card:')) {
    const events = playCard(run, Number(id.slice(5)));
    if (events.length) { sfx.card(); handleEvents(events); }
  } else if (s === 'combat' && id === 'endturn') {
    sfx.turn();
    handleEvents(endTurn(run));
  } else if (s === 'reward' && id.startsWith('reward:')) {
    takeReward(run, id === 'reward:skip' ? -1 : Number(id.slice(7)));
    sfx.gold();
  } else if (s === 'shop') {
    if (id.startsWith('shop:card:')) { if (buyShopCard(run, Number(id.slice(10)))) sfx.gold(); }
    else if (id === 'shop:relic') { if (buyShopRelic(run)) sfx.gold(); }
    else if (id === 'shop:remove') ui.removeMode = true;
    else if (id === 'shop:cancelremove') ui.removeMode = false;
    else if (id.startsWith('remove:')) {
      if (removeCardAt(run, Number(id.slice(7)), run.shop.removePrice)) {
        run.shop.removed = true; ui.removeMode = false; sfx.click();
      }
    } else if (id === 'leave') { advanceFloor(run); sfx.turn(); }
  } else if (s === 'event') {
    if (id.startsWith('event:')) { applyEventChoice(run, Number(id.slice(6))); sfx.click(); }
    else if (id === 'leave') { advanceFloor(run); sfx.turn(); }
  } else if (s === 'rest') {
    if (id === 'rest:heal') { restHeal(run); advanceFloor(run); sfx.heal(); }
    else if (id === 'rest:upgrade') ui.upgradeMode = true;
    else if (id === 'rest:cancel') ui.upgradeMode = false;
    else if (id.startsWith('upgrade:')) {
      if (upgradeCardAt(run, Number(id.slice(8)))) {
        ui.upgradeMode = false; advanceFloor(run); sfx.win();
      }
    }
  } else if (s === 'treasure' && id === 'leave') {
    advanceFloor(run); sfx.turn();
  }
}

function toCanvas(evt) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (evt.clientX - rect.left) * (W / rect.width),
    y: (evt.clientY - rect.top) * (H / rect.height),
  };
}

canvas.addEventListener('mousemove', (evt) => { ui.mouse = toCanvas(evt); });
canvas.addEventListener('click', (evt) => {
  const p = toCanvas(evt);
  // last drawn = topmost
  for (let i = ui.buttons.length - 1; i >= 0; i--) {
    const b = ui.buttons[i];
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { act(b.id); return; }
  }
});

window.addEventListener('keydown', (evt) => {
  const key = evt.key.toLowerCase();
  if (key === 'm') { setMuted(!isMuted()); return; }
  if (key === 'd' && screen === 'run') { ui.deckOpen = !ui.deckOpen; return; }
  if (key === 'escape') { ui.deckOpen = false; ui.removeMode = false; ui.upgradeMode = false; return; }
  if (screen === 'title') {
    if (key === 'enter' || key === ' ') act('start');
    if (key === 'r') freshRun(seed + 1);
    return;
  }
  if (run.screen === 'end' && (key === 'enter' || key === ' ')) { act('restart'); return; }
  if (run.screen === 'combat') {
    if (key === 'e' || key === ' ') { act('endturn'); return; }
    const idx = Number(key) - 1;
    if (idx >= 0 && idx < run.combat.hand.length) act(`card:${idx}`);
  }
  if (run.screen === 'reward') {
    const idx = Number(key) - 1;
    if (idx >= 0 && idx < run.reward.choices.length) act(`reward:${idx}`);
    if (key === 's') act('reward:skip');
  }
});

// Deterministic screenshot states: rich, legible, mid-run.
function setupShot(kind) {
  screen = 'run';
  run.floor = 6;
  run.hp = 58;
  run.gold = 142;
  run.deck.push({ id: 'harpoon', up: true }, { id: 'chartcourse', up: false },
    { id: 'anchor', up: false }, { id: 'glassfloat', up: false }, { id: 'lantern', up: true });
  run.relics = ['brasscompass', 'saltedcharm', 'stormlantern'];
  if (kind === 'map') {
    run.screen = 'map';
  } else if (kind === 'reward') {
    run.screen = 'reward';
    run.reward = {
      gold: 34, relic: null,
      choices: [{ id: 'broadside', up: false }, { id: 'siren', up: false },
        { id: 'undertow', up: false }, { id: 'coralplate', up: false }],
    };
  } else if (kind === 'end') {
    run.won = true;
    run.screen = 'end';
    run.floor = 10;
    run.stats = { fights: 8, elites: 2, cardsPlayed: 96, damageDealt: 612, goldEarned: 486, turns: 41 };
  } else { // combat (cover)
    const node = { type: 'elite', floor: 6, done: true };
    startCombat(run, node);
    const c = run.combat;
    c.enemy.def = { ...c.enemy.def, name: 'Ghost Captain', shape: 'captain', hue: 200, pattern: [['attack', 16], ['debuff', 1], ['attack', 19]] };
    c.enemy.hp = 61; c.enemy.maxHp = 78;
    c.enemy.vuln = 1;
    c.block = 6; c.strength = 1;
    c.hand = [
      { id: 'riptide', up: false }, { id: 'harpoon', up: true },
      { id: 'saltward', up: false }, { id: 'lantern', up: true },
      { id: 'tidepull', up: false },
    ];
    c.energy = 3;
    floater('-13', 920, 290, '#ffd66e', 42);
  }
}
if (shot) { document.body.classList.add('shot'); setupShot(shot); }

// Headless playtest: ?autotest=1 drives a whole run through act() — the same
// entry point mouse clicks use — and writes a JSON verdict into the DOM.
if (params.get('autotest')) {
  const errors = [];
  window.addEventListener('error', (e) => errors.push(String(e.message)));
  setTimeout(() => {
    const log = [];
    try {
      act('start');
      log.push(`after start: ${run.screen}`);
      let steps = 0;
      while (run.screen !== 'end' && steps++ < 600) {
        if (run.screen === 'map') act('node:0');
        else if (run.screen === 'combat') {
          let played = true;
          while (played && run.screen === 'combat') {
            played = false;
            for (let i = 0; i < run.combat.hand.length; i++) {
              const before = run.combat.hand.length;
              act(`card:${i}`);
              if (run.combat && run.combat.hand.length < before) { played = true; break; }
            }
          }
          if (run.screen === 'combat') act('endturn');
        } else if (run.screen === 'reward') act('reward:0');
        else if (run.screen === 'shop') act('leave');
        else if (run.screen === 'event') {
          if (run.event.resolved) act('leave');
          else act(`event:${run.event.def.choices.length - 1}`);
        } else if (run.screen === 'rest') act('rest:heal');
        else if (run.screen === 'treasure') act('leave');
        else break;
      }
      log.push(`run finished: screen=${run.screen} won=${run.won} floor=${run.floor} steps=${steps}`);
      act('deck'); act('closedeck');
      log.push('deck overlay ok');
    } catch (err) {
      errors.push(String(err && err.stack || err));
    }
    const div = document.createElement('div');
    div.id = 'autotest-result';
    div.textContent = JSON.stringify({ errors, log });
    document.body.appendChild(div);
  }, 400);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(50, now - last);
  last = now;
  ui.buttons = [];
  ui.tooltip = null;
  ui.shake = Math.max(0, ui.shake - dt * 0.03);
  for (const f of ui.floaters) f.age += dt;
  ui.floaters = ui.floaters.filter((f) => f.age < 1150);

  if (screen === 'title') drawTitle(ctx, ui, now, seed);
  else if (ui.deckOpen) drawDeckOverlay(ctx, ui, run);
  else if (run.screen === 'map') drawMap(ctx, ui, run, now);
  else if (run.screen === 'combat') drawCombat(ctx, ui, run, now);
  else if (run.screen === 'reward') drawReward(ctx, ui, run, now);
  else if (run.screen === 'shop') drawShop(ctx, ui, run, now);
  else if (run.screen === 'event') drawEvent(ctx, ui, run, now);
  else if (run.screen === 'rest') drawRest(ctx, ui, run, now);
  else if (run.screen === 'treasure') drawTreasure(ctx, ui, run, now);
  else if (run.screen === 'end') drawEnd(ctx, ui, run, now);
  drawTooltip(ctx, ui);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for automated playtests (read-only handle + the same act() clicks use).
window.__saltedCompass = { get run() { return run; }, get screen() { return screen; }, act, ui };
