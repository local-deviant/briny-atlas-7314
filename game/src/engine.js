// The Salted Compass — pure game engine. No DOM, no canvas: the same code
// runs in the browser, in node --test, and in the autopilot balance sim.
// All randomness flows from one seeded RNG so a run is reproducible.

import {
  CARDS, CARD_BY_ID, STARTER_DECK, ENEMIES, ENEMY_BY_ID,
  RELICS, RELIC_BY_ID, EVENTS, FLOORS, PLAYER_MAX_HP, START_GOLD,
} from './data.js';

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(rng, arr) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];

// A card instance in a deck: { id, up } — up means upgraded at a harbor.
export const cardDef = (inst) => CARD_BY_ID[inst.id];

// Upgraded cards: +3 damage per hit, +3 block, +1 draw/heal, -1 cost (min 0)
// for cards costing 2+. Computed, never stored, so text stays in sync.
export function cardStats(inst) {
  const d = cardDef(inst);
  if (!inst.up) return { ...d, hits: d.hits || 1 };
  return {
    ...d,
    hits: d.hits || 1,
    dmg: d.dmg ? d.dmg + 3 : d.dmg,
    block: d.block ? d.block + 3 : d.block,
    draw: d.draw ? d.draw + 1 : d.draw,
    heal: d.heal ? d.heal + 3 : d.heal,
    cost: d.cost >= 2 ? d.cost - 1 : d.cost,
  };
}

export function cardText(inst) {
  const s = cardStats(inst);
  const parts = [];
  if (s.dmg) parts.push(`Deal ${s.dmg} damage${s.hits > 1 ? ` ${s.hits} times` : ''}.`);
  if (s.block) parts.push(`Gain ${s.block} Block.`);
  if (s.weak) parts.push(`Apply ${s.weak} Weak.`);
  if (s.vuln) parts.push(`Apply ${s.vuln} Vulnerable.`);
  if (s.strength) parts.push(`Gain ${s.strength} Strength.`);
  if (s.draw) parts.push(`Draw ${s.draw} card${s.draw > 1 ? 's' : ''}.`);
  if (s.energy) parts.push(`Gain ${s.energy} Energy.`);
  if (s.heal) parts.push(`Heal ${s.heal} HP.`);
  if (s.gold) parts.push(`Gain ${s.gold} gold.`);
  if (s.selfDmg) parts.push(`Lose ${s.selfDmg} HP.`);
  if (s.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}

// ---- Map -----------------------------------------------------------------
// 10 floors. Floor 10 is the boss alone; floor 9 always offers a harbor or
// market so the player can prepare; earlier floors mix node types.
export function generateMap(rng) {
  const floors = [];
  for (let f = 1; f <= FLOORS; f++) {
    if (f === FLOORS) {
      floors.push([{ type: 'boss', floor: f, done: false }]);
      continue;
    }
    if (f === 1) {
      floors.push([{ type: 'combat', floor: f, done: false },
                   { type: 'combat', floor: f, done: false }]);
      continue;
    }
    const count = 2 + (rng() < 0.55 ? 1 : 0);
    const nodes = [];
    for (let i = 0; i < count; i++) {
      const r = rng();
      let type = 'combat';
      if (f === FLOORS - 1) type = i === 0 ? 'rest' : (r < 0.5 ? 'shop' : 'combat');
      else if (r < 0.42) type = 'combat';
      else if (r < 0.54 && f >= 3) type = 'elite';
      else if (r < 0.68) type = 'event';
      else if (r < 0.78) type = 'rest';
      else if (r < 0.90) type = 'shop';
      else type = 'treasure';
      nodes.push({ type, floor: f, done: false });
    }
    floors.push(nodes);
  }
  return floors;
}

// ---- Run state -------------------------------------------------------------
export function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed, rng,
    screen: 'map', // map | combat | reward | shop | event | rest | treasure | end
    floor: 1,
    map: generateMap(rng),
    hp: PLAYER_MAX_HP, maxHp: PLAYER_MAX_HP,
    gold: START_GOLD,
    deck: STARTER_DECK.map((id) => ({ id, up: false })),
    relics: [],
    combat: null, reward: null, shop: null, event: null, treasure: null,
    stats: { fights: 0, elites: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0, turns: 0 },
    won: false, log: [],
  };
}

export const hasRelic = (run, id) => run.relics.includes(id);

function gainRelic(run) {
  const missing = RELICS.filter((r) => !run.relics.includes(r.id));
  if (!missing.length) { run.gold += 40; return null; }
  const relic = pick(run.rng, missing);
  run.relics.push(relic.id);
  return relic;
}

export function rewardChoices(run, count) {
  const pool = CARDS.filter((c) => c.rarity !== 'starter');
  const weighted = [];
  for (const c of pool) {
    const w = c.rarity === 'rare' ? 1 : c.rarity === 'uncommon' ? 3 : 5;
    for (let i = 0; i < w; i++) weighted.push(c.id);
  }
  const chosen = [];
  let guard = 0;
  while (chosen.length < count && guard++ < 200) {
    const id = pick(run.rng, weighted);
    if (!chosen.includes(id)) chosen.push(id);
  }
  return chosen.map((id) => ({ id, up: false }));
}

// ---- Combat ----------------------------------------------------------------
export function enemyForNode(run, node) {
  const tier = node.type === 'boss' ? 'boss' : node.type === 'elite' ? 'elite' : 'normal';
  const pool = ENEMIES.filter((e) => e.tier === tier);
  // Early floors draw from the gentler half of the normal pool.
  const usable = tier === 'normal' && node.floor <= 3 ? pool.slice(0, 6) : pool;
  const def = pick(run.rng, usable);
  const scale = tier === 'normal' ? 1 + (node.floor - 1) * 0.06 : 1;
  return {
    def, hp: Math.round(def.hp * scale), maxHp: Math.round(def.hp * scale),
    block: 0, strength: 0, weak: 0, vuln: 0, intentIdx: 0,
  };
}

export const enemyIntent = (enemy) => {
  const [kind, value] = enemy.def.pattern[enemy.intentIdx % enemy.def.pattern.length];
  return { kind, value };
};

export function startCombat(run, node) {
  const enemy = enemyForNode(run, node);
  const combat = {
    node, enemy, turn: 0,
    energy: 3, maxEnergy: 3,
    block: hasRelic(run, 'saltedcharm') ? 6 : 0,
    strength: hasRelic(run, 'windrose') ? 1 : 0,
    weak: 0, vuln: 0,
    drawPile: shuffle(run.rng, run.deck),
    hand: [], discard: [], exhaustPile: [],
    firstAttackBonus: hasRelic(run, 'stormlantern') ? 4 : 0,
    over: false, result: null,
  };
  run.combat = combat;
  run.screen = 'combat';
  beginPlayerTurn(run, true);
  return combat;
}

export function drawCards(run, n) {
  const c = run.combat;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = shuffle(run.rng, c.discard);
      c.discard = [];
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
    else c.discard.push(c.drawPile.pop());
  }
}

function beginPlayerTurn(run, first = false) {
  const c = run.combat;
  c.turn++;
  run.stats.turns++;
  c.block = first ? c.block : 0;
  c.energy = c.maxEnergy + (first && hasRelic(run, 'brasscompass') ? 1 : 0);
  drawCards(run, 5 + (first && hasRelic(run, 'tornchart') ? 1 : 0));
  if (c.weak > 0) c.weak--;
  if (c.vuln > 0) c.vuln--;
}

// Damage pipeline shared by cards and enemy attacks. Weak cuts the
// attacker's output by 25%, Vulnerable raises damage taken by 50%,
// Block absorbs before HP. Returns HP damage actually dealt.
export function dealDamage(target, raw, attackerWeak) {
  let amount = raw;
  if (attackerWeak > 0) amount = Math.floor(amount * 0.75);
  if (target.vuln > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(target.block, amount);
  target.block -= blocked;
  const hpDamage = amount - blocked;
  target.hp -= hpDamage;
  return { amount, blocked, hpDamage };
}

export function canPlay(run, handIdx) {
  const c = run.combat;
  if (!c || c.over) return false;
  const inst = c.hand[handIdx];
  return !!inst && cardStats(inst).cost <= c.energy;
}

// Plays a card; returns an event list for the renderer (floaters/sound).
export function playCard(run, handIdx) {
  const c = run.combat;
  const events = [];
  if (!canPlay(run, handIdx)) return events;
  const [inst] = c.hand.splice(handIdx, 1);
  const s = cardStats(inst);
  c.energy -= s.cost;
  run.stats.cardsPlayed++;
  if (s.dmg) {
    for (let h = 0; h < s.hits && c.enemy.hp > 0; h++) {
      let raw = s.dmg + c.strength;
      if (c.firstAttackBonus) { raw += c.firstAttackBonus; c.firstAttackBonus = 0; }
      const res = dealDamage(c.enemy, raw, c.weak);
      run.stats.damageDealt += res.hpDamage;
      events.push({ kind: 'hit', ...res });
    }
  }
  if (s.block) { c.block += s.block; events.push({ kind: 'block', amount: s.block }); }
  if (s.weak) { c.enemy.weak += s.weak; events.push({ kind: 'weak', amount: s.weak }); }
  if (s.vuln) { c.enemy.vuln += s.vuln; events.push({ kind: 'vuln', amount: s.vuln }); }
  if (s.strength) { c.strength += s.strength; events.push({ kind: 'strength', amount: s.strength }); }
  if (s.energy) { c.energy += s.energy; events.push({ kind: 'energy', amount: s.energy }); }
  if (s.heal) {
    const healed = Math.min(s.heal, run.maxHp - run.hp);
    run.hp += healed; events.push({ kind: 'heal', amount: healed });
  }
  if (s.gold) { run.gold += s.gold; run.stats.goldEarned += s.gold; events.push({ kind: 'gold', amount: s.gold }); }
  if (s.selfDmg) { run.hp -= s.selfDmg; events.push({ kind: 'self', amount: s.selfDmg }); }
  if (s.draw) drawCards(run, s.draw);
  (s.exhaust ? c.exhaustPile : c.discard).push(inst);
  events.push({ kind: 'played', card: inst.id });
  checkCombatEnd(run, events);
  return events;
}

function checkCombatEnd(run, events) {
  const c = run.combat;
  if (c.over) return;
  if (run.hp <= 0) {
    run.hp = 0; c.over = true; c.result = 'lose';
    run.screen = 'end'; run.won = false;
    events.push({ kind: 'lose' });
  } else if (c.enemy.hp <= 0) {
    c.enemy.hp = 0; c.over = true; c.result = 'win';
    events.push({ kind: 'win' });
    finishCombatWin(run);
  }
}

function finishCombatWin(run) {
  const c = run.combat;
  run.stats.fights++;
  if (c.node.type === 'elite') run.stats.elites++;
  let gold = c.node.type === 'boss' ? 120 : c.node.type === 'elite' ? 55 + Math.floor(run.rng() * 20)
    : 18 + Math.floor(run.rng() * 16) + c.node.floor * 2;
  if (hasRelic(run, 'doubloon')) gold = Math.round(gold * 1.25);
  run.gold += gold;
  run.stats.goldEarned += gold;
  if (hasRelic(run, 'coralheart')) run.hp = Math.min(run.maxHp, run.hp + 4);
  const relic = (c.node.type === 'elite' || c.node.type === 'boss') ? gainRelic(run) : null;
  if (c.node.type === 'boss') {
    run.won = true;
    run.screen = 'end';
    run.reward = { gold, relic, choices: [] };
    return;
  }
  const count = hasRelic(run, 'captainslog') ? 4 : 3;
  run.reward = { gold, relic, choices: rewardChoices(run, count) };
  run.screen = 'reward';
}

// Ends the player turn: enemy acts on its shown intent, then a new turn.
export function endTurn(run) {
  const c = run.combat;
  const events = [];
  if (!c || c.over) return events;
  c.discard.push(...c.hand);
  c.hand = [];
  const intent = enemyIntent(c.enemy);
  c.enemy.block = intent.kind === 'block' ? c.enemy.block : 0;
  if (intent.kind === 'attack') {
    const target = { hp: run.hp, block: c.block, vuln: c.vuln };
    const res = dealDamage(target, intent.value + c.enemy.strength, c.enemy.weak);
    run.hp = target.hp; c.block = target.block;
    events.push({ kind: 'enemyHit', ...res, intent });
  } else if (intent.kind === 'block') {
    c.enemy.block += intent.value;
    events.push({ kind: 'enemyBlock', amount: intent.value, intent });
  } else if (intent.kind === 'buff') {
    c.enemy.strength += intent.value;
    events.push({ kind: 'enemyBuff', amount: intent.value, intent });
  } else if (intent.kind === 'debuff') {
    if (run.rng() < 0.5) c.weak += intent.value; else c.vuln += intent.value;
    events.push({ kind: 'enemyDebuff', amount: intent.value, intent });
  }
  if (c.enemy.weak > 0) c.enemy.weak--;
  if (c.enemy.vuln > 0) c.enemy.vuln--;
  c.enemy.intentIdx++;
  checkCombatEnd(run, events);
  if (!c.over) beginPlayerTurn(run);
  return events;
}

// ---- Nodes -------------------------------------------------------------------
export function enterNode(run, node) {
  node.done = true;
  run.currentNode = node;
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
    startCombat(run, node);
  } else if (node.type === 'event') {
    run.event = { def: pick(run.rng, EVENTS), resolved: null };
    run.screen = 'event';
  } else if (node.type === 'shop') {
    run.shop = makeShop(run);
    run.screen = 'shop';
  } else if (node.type === 'rest') {
    run.screen = 'rest';
  } else if (node.type === 'treasure') {
    const relic = gainRelic(run);
    const gold = 30 + Math.floor(run.rng() * 30);
    run.gold += gold; run.stats.goldEarned += gold;
    run.treasure = { relic, gold };
    run.screen = 'treasure';
  }
}

export function makeShop(run) {
  const cards = rewardChoices(run, 4).map((inst) => ({
    inst, price: cardDef(inst).rarity === 'rare' ? 95 : cardDef(inst).rarity === 'uncommon' ? 65 : 45,
    sold: false,
  }));
  const missing = RELICS.filter((r) => !run.relics.includes(r.id));
  const relic = missing.length ? pick(run.rng, missing) : null;
  return { cards, relic: relic ? { def: relic, price: 110, sold: false } : null, removePrice: 50, removed: false };
}

export function buyShopCard(run, idx) {
  const item = run.shop.cards[idx];
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price; item.sold = true;
  run.deck.push(item.inst);
  return true;
}

export function buyShopRelic(run) {
  const item = run.shop.relic;
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price; item.sold = true;
  run.relics.push(item.def.id);
  return true;
}

export function removeCardAt(run, deckIdx, price = 0) {
  if (run.gold < price || deckIdx < 0 || deckIdx >= run.deck.length) return false;
  run.gold -= price;
  run.deck.splice(deckIdx, 1);
  return true;
}

export function upgradeCardAt(run, deckIdx) {
  const inst = run.deck[deckIdx];
  if (!inst || inst.up) return false;
  inst.up = true;
  return true;
}

export function restHeal(run) {
  const amount = Math.round(run.maxHp * 0.3);
  const healed = Math.min(amount, run.maxHp - run.hp);
  run.hp += healed;
  return healed;
}

export function applyEventChoice(run, choiceIdx) {
  const ev = run.event;
  const choice = ev.def.choices[choiceIdx];
  if (!choice || ev.resolved) return null;
  const e = choice.effect;
  const notes = [];
  if (e.gold) {
    if (e.gold < 0 && run.gold < -e.gold) return null; // cannot afford
    run.gold += e.gold;
    notes.push(`${e.gold > 0 ? '+' : ''}${e.gold} gold`);
  }
  if (e.hp) { run.hp += e.hp; notes.push(`${e.hp} HP`); }
  if (e.heal) {
    const healed = Math.min(e.heal, run.maxHp - run.hp);
    run.hp += healed; notes.push(`healed ${healed} HP`);
  }
  if (e.relic) {
    const relic = gainRelic(run);
    notes.push(relic ? `gained relic ${relic.name}` : 'gained 40 gold instead');
  }
  if (e.removeRandom && run.deck.length > 5) {
    const idx = Math.floor(run.rng() * run.deck.length);
    notes.push(`forgot ${cardDef(run.deck[idx]).name}`);
    run.deck.splice(idx, 1);
  }
  if (e.rareCard) {
    const rares = CARDS.filter((c) => c.rarity === 'rare');
    const card = pick(run.rng, rares);
    run.deck.push({ id: card.id, up: false });
    notes.push(`gained ${card.name}`);
  }
  if (e.gamble) {
    if (run.rng() < 0.5) { run.gold += 40; notes.push('+40 gold'); }
    else { run.hp -= 10; notes.push('-10 HP'); }
  }
  ev.resolved = notes.length ? notes.join(', ') : 'The sea keeps its secrets.';
  if (run.hp <= 0) { run.hp = 0; run.won = false; run.screen = 'end'; }
  return ev.resolved;
}

// Move to the next floor after any node resolves.
export function advanceFloor(run) {
  run.combat = null; run.reward = null; run.shop = null;
  run.event = null; run.treasure = null;
  if (run.floor >= FLOORS) { run.screen = 'end'; return; }
  run.floor++;
  run.screen = 'map';
}

export function takeReward(run, choiceIdx) {
  if (choiceIdx >= 0 && run.reward.choices[choiceIdx]) {
    run.deck.push(run.reward.choices[choiceIdx]);
  }
  advanceFloor(run);
}

// ---- Autopilot (balance sim + tests) -----------------------------------------
// A greedy bot: block when the intent hurts, otherwise hit; prefer safe
// nodes when hurt. Used to prove the game is winnable but not trivial.
export function autopilotRun(seed) {
  const run = newRun(seed);
  let guard = 0;
  while (run.screen !== 'end' && guard++ < 4000) {
    if (run.screen === 'map') {
      const nodes = run.map[run.floor - 1];
      const hurt = run.hp < run.maxHp * 0.45;
      const node = nodes.find((n) => hurt && (n.type === 'rest' || n.type === 'shop'))
        || nodes.find((n) => n.type === 'treasure')
        || nodes.find((n) => n.type === 'combat')
        || nodes[0];
      enterNode(run, node);
    } else if (run.screen === 'combat') {
      const c = run.combat;
      let played = true;
      let inner = 0;
      while (played && !c.over && inner++ < 30) {
        played = false;
        const intent = enemyIntent(c.enemy);
        const incoming = intent.kind === 'attack' ? intent.value + c.enemy.strength : 0;
        const order = c.hand.map((inst, i) => ({ inst, i, s: cardStats(inst) }))
          .filter(({ s }) => s.cost <= c.energy)
          .sort((a, b) => scoreCard(b.s, incoming, c) - scoreCard(a.s, incoming, c));
        if (order.length && scoreCard(order[0].s, incoming, c) > 0) {
          playCard(run, order[0].i);
          played = true;
        }
      }
      if (!c.over) endTurn(run);
    } else if (run.screen === 'reward') {
      const best = run.reward.choices
        .map((inst, i) => ({ i, v: (cardStats(inst).dmg || 0) + (cardStats(inst).block || 0) }))
        .sort((a, b) => b.v - a.v)[0];
      takeReward(run, run.deck.length < 22 && best ? best.i : -1);
    } else if (run.screen === 'shop') {
      let bought = true;
      while (bought) {
        bought = false;
        const idx = run.shop.cards.findIndex((it) => !it.sold && run.gold >= it.price + 20
          && cardDef(it.inst).rarity !== 'common');
        if (idx >= 0) bought = buyShopCard(run, idx);
      }
      if (run.shop.relic && !run.shop.relic.sold && run.gold >= run.shop.relic.price) buyShopRelic(run);
      advanceFloor(run);
    } else if (run.screen === 'event') {
      const idx = run.event.def.choices.findIndex((ch) => ch.effect.heal || ch.effect.relic);
      applyEventChoice(run, idx >= 0 ? idx : run.event.def.choices.length - 1);
      if (run.screen !== 'end') advanceFloor(run);
    } else if (run.screen === 'rest') {
      if (run.hp < run.maxHp * 0.7) restHeal(run);
      else {
        const idx = run.deck.findIndex((inst) => !inst.up && cardDef(inst).dmg);
        if (idx >= 0) upgradeCardAt(run, idx); else restHeal(run);
      }
      advanceFloor(run);
    } else if (run.screen === 'treasure') {
      advanceFloor(run);
    } else break;
  }
  return run;
}

function scoreCard(s, incoming, combat) {
  let score = 0;
  if (s.dmg) score += s.dmg * s.hits + combat.strength;
  if (s.block) score += incoming > combat.block ? s.block * 1.1 : s.block * 0.35;
  if (s.weak) score += s.weak * 3;
  if (s.vuln) score += s.vuln * 3;
  if (s.strength) score += s.strength * 5;
  if (s.draw) score += s.draw * 2.5;
  if (s.energy) score += 3;
  if (s.heal) score += s.heal * 0.8;
  if (s.gold) score += 2;
  if (s.selfDmg) score -= s.selfDmg * 1.5;
  return score;
}

export function simulate(seedStart, runs) {
  let wins = 0, floors = 0, bossReached = 0;
  for (let i = 0; i < runs; i++) {
    const run = autopilotRun(seedStart + i);
    if (run.won) wins++;
    floors += run.floor;
    if (run.floor >= FLOORS) bossReached++;
  }
  return { runs, wins, winRate: wins / runs, avgFloor: floors / runs, bossReached };
}

export { CARD_BY_ID, ENEMY_BY_ID, RELIC_BY_ID };
