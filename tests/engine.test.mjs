// Logic tests for The Salted Compass engine. Run: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  makeRng, shuffle, newRun, generateMap, startCombat, playCard, endTurn,
  dealDamage, cardStats, cardText, enemyIntent, enterNode, advanceFloor,
  takeReward, makeShop, buyShopCard, buyShopRelic, removeCardAt,
  upgradeCardAt, restHeal, applyEventChoice, autopilotRun, simulate,
  rewardChoices, drawCards,
} from '../game/src/engine.js';
import { CARDS, ENEMIES, RELICS, EVENTS, STARTER_DECK } from '../game/src/data.js';

const combatRun = (seed = 7) => {
  const run = newRun(seed);
  startCombat(run, { type: 'combat', floor: 1, done: true });
  return run;
};

test('content tables are complete', () => {
  assert.equal(CARDS.length, 32);
  assert.equal(ENEMIES.length, 14);
  assert.equal(RELICS.length, 8);
  assert.equal(EVENTS.length, 4);
  assert.equal(STARTER_DECK.length, 10);
  assert.equal(ENEMIES.filter((e) => e.tier === 'elite').length, 2);
  assert.equal(ENEMIES.filter((e) => e.tier === 'boss').length, 2);
});

test('seeded rng is deterministic and in range', () => {
  const a = makeRng(42), b = makeRng(42);
  for (let i = 0; i < 100; i++) {
    const v = a();
    assert.equal(v, b());
    assert.ok(v >= 0 && v < 1);
  }
});

test('shuffle is a permutation and seed-stable', () => {
  const input = [1, 2, 3, 4, 5, 6, 7, 8];
  assert.deepEqual(shuffle(makeRng(3), input).sort(), input);
  assert.deepEqual(shuffle(makeRng(3), input), shuffle(makeRng(3), input));
});

test('map has 10 floors, boss last, harbor before boss', () => {
  const map = generateMap(makeRng(11));
  assert.equal(map.length, 10);
  assert.deepEqual(map[9].map((n) => n.type), ['boss']);
  assert.ok(map[8].some((n) => n.type === 'rest'));
  assert.ok(map.every((f) => f.length >= 1 && f.length <= 3));
});

test('new run starts with starter deck, gold and full hp', () => {
  const run = newRun(5);
  assert.equal(run.deck.length, 10);
  assert.equal(run.hp, run.maxHp);
  assert.equal(run.gold, 60);
  assert.equal(run.screen, 'map');
});

test('combat starts with 5-card hand and 3 energy', () => {
  const run = combatRun();
  assert.equal(run.combat.hand.length, 5);
  assert.equal(run.combat.energy, 3);
  assert.equal(run.combat.drawPile.length, 5);
});

test('enemy intent is shown and cycles through its pattern', () => {
  const run = combatRun();
  const first = enemyIntent(run.combat.enemy);
  assert.ok(['attack', 'block', 'buff', 'debuff'].includes(first.kind));
  const len = run.combat.enemy.def.pattern.length;
  run.combat.enemy.intentIdx = len;
  assert.deepEqual(enemyIntent(run.combat.enemy), first);
});

test('damage: block absorbs before hp', () => {
  const target = { hp: 30, block: 8, vuln: 0 };
  const res = dealDamage(target, 12, 0);
  assert.equal(res.blocked, 8);
  assert.equal(res.hpDamage, 4);
  assert.equal(target.hp, 26);
  assert.equal(target.block, 0);
});

test('damage: weak cuts attacker output, vulnerable raises taken', () => {
  const t1 = { hp: 50, block: 0, vuln: 0 };
  assert.equal(dealDamage(t1, 20, 1).hpDamage, 15);
  const t2 = { hp: 50, block: 0, vuln: 2 };
  assert.equal(dealDamage(t2, 20, 0).hpDamage, 30);
});

test('playing an attack spends energy and damages the enemy', () => {
  const run = combatRun();
  run.combat.hand = [{ id: 'harpoon', up: false }];
  const before = run.combat.enemy.hp;
  playCard(run, 0);
  assert.equal(run.combat.energy, 1);
  assert.equal(run.combat.enemy.hp, before - 13);
  assert.equal(run.combat.discard.length, 1);
});

test('multi-hit card hits the right number of times', () => {
  const run = combatRun();
  run.combat.hand = [{ id: 'riptide', up: false }];
  const before = run.combat.enemy.hp;
  const events = playCard(run, 0);
  assert.equal(events.filter((e) => e.kind === 'hit').length, 2);
  assert.equal(run.combat.enemy.hp, before - 8);
});

test('unaffordable card cannot be played', () => {
  const run = combatRun();
  run.combat.energy = 1;
  run.combat.hand = [{ id: 'broadside', up: false }];
  assert.deepEqual(playCard(run, 0), []);
  assert.equal(run.combat.hand.length, 1);
});

test('exhaust cards leave the deck cycle', () => {
  const run = combatRun();
  run.combat.hand = [{ id: 'gullcry', up: false }];
  playCard(run, 0);
  assert.equal(run.combat.exhaustPile.length, 1);
  assert.equal(run.combat.energy, 4);
});

test('draw reshuffles discard when draw pile empties', () => {
  const run = combatRun();
  run.combat.drawPile = [];
  run.combat.discard = [{ id: 'strike', up: false }, { id: 'guard', up: false }];
  run.combat.hand = [];
  drawCards(run, 2);
  assert.equal(run.combat.hand.length, 2);
  assert.equal(run.combat.discard.length, 0);
});

test('end turn: enemy attacks for its intent, new hand drawn', () => {
  const run = combatRun();
  run.combat.enemy.def = { ...run.combat.enemy.def, pattern: [['attack', 10]] };
  run.combat.enemy.intentIdx = 0;
  run.combat.block = 4;
  const hpBefore = run.hp;
  endTurn(run);
  assert.equal(run.hp, hpBefore - 6);
  assert.equal(run.combat.hand.length, 5);
  assert.equal(run.combat.energy, 3);
  assert.equal(run.combat.turn, 2);
});

test('enemy block intent raises its block; buff raises strength', () => {
  const run = combatRun();
  run.combat.enemy.def = { ...run.combat.enemy.def, pattern: [['block', 9], ['buff', 2]] };
  run.combat.enemy.intentIdx = 0;
  endTurn(run);
  assert.equal(run.combat.enemy.block, 9);
  endTurn(run);
  assert.equal(run.combat.enemy.strength, 2);
});

test('killing the enemy grants gold and a 3-card reward', () => {
  const run = combatRun();
  run.combat.enemy.hp = 5;
  run.combat.hand = [{ id: 'harpoon', up: false }];
  const goldBefore = run.gold;
  playCard(run, 0);
  assert.equal(run.screen, 'reward');
  assert.ok(run.gold > goldBefore);
  assert.equal(run.reward.choices.length, 3);
  takeReward(run, 0);
  assert.equal(run.deck.length, 11);
  assert.equal(run.floor, 2);
  assert.equal(run.screen, 'map');
});

test('skipping a reward keeps the deck lean', () => {
  const run = combatRun();
  run.combat.enemy.hp = 1;
  run.combat.hand = [{ id: 'strike', up: false }];
  playCard(run, 0);
  takeReward(run, -1);
  assert.equal(run.deck.length, 10);
});

test('relics change combat numbers visibly', () => {
  const run = newRun(9);
  run.relics = ['saltedcharm', 'windrose', 'brasscompass', 'tornchart'];
  startCombat(run, { type: 'combat', floor: 2, done: true });
  assert.equal(run.combat.block, 6);
  assert.equal(run.combat.strength, 1);
  assert.equal(run.combat.energy, 4);
  assert.equal(run.combat.hand.length, 6);
});

test("captain's log widens rewards to 4 choices", () => {
  const run = newRun(9);
  run.relics = ['captainslog'];
  assert.equal(rewardChoices(run, 4).length, 4);
  run.combat = null;
  startCombat(run, { type: 'combat', floor: 1, done: true });
  run.combat.enemy.hp = 1;
  run.combat.hand = [{ id: 'strike', up: false }];
  playCard(run, 0);
  assert.equal(run.reward.choices.length, 4);
});

test('upgraded cards hit harder and big cards cost less', () => {
  assert.equal(cardStats({ id: 'strike', up: true }).dmg, 9);
  assert.equal(cardStats({ id: 'harpoon', up: true }).cost, 1);
  assert.match(cardText({ id: 'harpoon', up: true }), /16 damage/);
});

test('shop: buying, relic purchase and removal respect gold', () => {
  const run = newRun(3);
  run.gold = 500;
  run.shop = makeShop(run);
  const price = run.shop.cards[0].price;
  assert.ok(buyShopCard(run, 0));
  assert.equal(run.gold, 500 - price);
  assert.equal(run.deck.length, 11);
  assert.ok(!buyShopCard(run, 0)); // already sold
  if (run.shop.relic) assert.ok(buyShopRelic(run));
  assert.ok(removeCardAt(run, 0, 50));
  run.gold = 10;
  assert.ok(!removeCardAt(run, 0, 50));
});

test('rest heal and upgrade work once each', () => {
  const run = newRun(3);
  run.hp = 20;
  const healed = restHeal(run);
  assert.ok(healed > 0 && run.hp === 20 + healed);
  assert.ok(upgradeCardAt(run, 0));
  assert.ok(!upgradeCardAt(run, 0));
});

test('event choices apply effects and refuse unaffordable ones', () => {
  const run = newRun(3);
  run.hp = 40;
  run.event = { def: { name: 'T', choices: [{ label: 'a', sub: '', effect: { heal: 10 } }] }, resolved: null };
  assert.match(applyEventChoice(run, 0), /healed 10/);
  assert.equal(run.hp, 50);
  run.event = { def: { name: 'T', choices: [{ label: 'b', sub: '', effect: { gold: -999 } }] }, resolved: null };
  assert.equal(applyEventChoice(run, 0), null);
});

test('treasure node grants gold and advances', () => {
  const run = newRun(3);
  const goldBefore = run.gold;
  enterNode(run, { type: 'treasure', floor: 4, done: false });
  assert.equal(run.screen, 'treasure');
  assert.ok(run.gold > goldBefore);
  advanceFloor(run);
  assert.equal(run.floor, 2);
  assert.equal(run.screen, 'map');
});

test('boss victory ends the run as a win', () => {
  const run = newRun(3);
  run.floor = 10;
  startCombat(run, { type: 'boss', floor: 10, done: true });
  run.combat.enemy.hp = 1;
  run.combat.hand = [{ id: 'strike', up: false }];
  playCard(run, 0);
  assert.equal(run.won, true);
  assert.equal(run.screen, 'end');
});

test('player death ends the run as a loss', () => {
  const run = combatRun();
  run.hp = 3;
  run.combat.enemy.def = { ...run.combat.enemy.def, pattern: [['attack', 20]] };
  run.combat.enemy.intentIdx = 0;
  run.combat.block = 0;
  endTurn(run);
  assert.equal(run.hp, 0);
  assert.equal(run.won, false);
  assert.equal(run.screen, 'end');
});

test('autopilot finishes runs and the game is winnable but not trivial', () => {
  const one = autopilotRun(7);
  assert.equal(one.screen, 'end');
  const sim = simulate(1, 120);
  assert.ok(sim.winRate > 0.12 && sim.winRate < 0.55, `winRate ${sim.winRate}`);
  assert.ok(sim.avgFloor > 7);
});

test('same seed, same run (byte-identical outcome)', () => {
  const a = autopilotRun(123);
  const b = autopilotRun(123);
  assert.equal(a.won, b.won);
  assert.equal(a.hp, b.hp);
  assert.equal(a.gold, b.gold);
  assert.deepEqual(a.deck, b.deck);
  assert.deepEqual(a.stats, b.stats);
});
