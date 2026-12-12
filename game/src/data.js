// The Salted Compass — all content tables: cards, enemies, relics, events.
// Pure data, no logic. Effects are read by engine.js.
// Card fields: cost, type (attack/skill/power), rarity, and any of
// dmg/hits/block/draw/energy/vuln/weak/strength/heal/gold/selfDmg/exhaust/retain.

export const CARDS = [
  { id: 'strike', name: 'Strike', cost: 1, type: 'attack', rarity: 'starter', dmg: 6, text: 'Deal 6 damage.', art: 'blade' },
  { id: 'guard', name: 'Guard', cost: 1, type: 'skill', rarity: 'starter', block: 5, text: 'Gain 5 Block.', art: 'shield' },
  { id: 'riptide', name: 'Riptide Slash', cost: 1, type: 'attack', rarity: 'common', dmg: 4, hits: 2, text: 'Deal 4 damage twice.', art: 'wave' },
  { id: 'saltward', name: 'Salt Ward', cost: 1, type: 'skill', rarity: 'common', block: 7, text: 'Gain 7 Block.', art: 'salt' },
  { id: 'harpoon', name: 'Harpoon', cost: 2, type: 'attack', rarity: 'common', dmg: 13, text: 'Deal 13 damage.', art: 'harpoon' },
  { id: 'fogveil', name: 'Fog Veil', cost: 1, type: 'skill', rarity: 'common', block: 4, weak: 1, text: 'Gain 4 Block. Apply 1 Weak.', art: 'fog' },
  { id: 'tidepull', name: 'Tide Pull', cost: 0, type: 'skill', rarity: 'common', draw: 1, text: 'Draw 1 card.', art: 'tide' },
  { id: 'lantern', name: 'Lantern Flare', cost: 1, type: 'attack', rarity: 'common', dmg: 5, vuln: 1, text: 'Deal 5 damage. Apply 1 Vulnerable.', art: 'lantern' },
  { id: 'anchor', name: 'Anchor Drop', cost: 2, type: 'attack', rarity: 'uncommon', dmg: 10, weak: 2, text: 'Deal 10 damage. Apply 2 Weak.', art: 'anchor' },
  { id: 'gullcry', name: 'Gull Cry', cost: 0, type: 'skill', rarity: 'common', energy: 1, exhaust: true, text: 'Gain 1 Energy. Exhaust.', art: 'gull' },
  { id: 'broadside', name: 'Broadside', cost: 3, type: 'attack', rarity: 'rare', dmg: 9, hits: 3, text: 'Deal 9 damage 3 times.', art: 'cannon' },
  { id: 'brineblade', name: 'Brine Blade', cost: 1, type: 'attack', rarity: 'common', dmg: 8, selfDmg: 1, text: 'Deal 8 damage. Lose 1 HP.', art: 'blade' },
  { id: 'chartcourse', name: 'Chart a Course', cost: 1, type: 'skill', rarity: 'uncommon', draw: 2, text: 'Draw 2 cards.', art: 'chart' },
  { id: 'stormsail', name: 'Storm Sail', cost: 1, type: 'power', rarity: 'uncommon', strength: 2, exhaust: true, text: 'Gain 2 Strength. Exhaust.', art: 'sail' },
  { id: 'coralplate', name: 'Coral Plate', cost: 2, type: 'skill', rarity: 'uncommon', block: 14, text: 'Gain 14 Block.', art: 'coral' },
  { id: 'undertow', name: 'Undertow', cost: 1, type: 'attack', rarity: 'uncommon', dmg: 7, draw: 1, text: 'Deal 7 damage. Draw 1 card.', art: 'wave' },
  { id: 'siren', name: "Siren's Call", cost: 2, type: 'skill', rarity: 'rare', weak: 3, vuln: 2, text: 'Apply 3 Weak and 2 Vulnerable.', art: 'siren' },
  { id: 'doubloon', name: 'Marked Doubloon', cost: 0, type: 'skill', rarity: 'uncommon', gold: 12, exhaust: true, text: 'Gain 12 gold. Exhaust.', art: 'coin' },
  { id: 'keelhauler', name: 'Keelhauler', cost: 2, type: 'attack', rarity: 'uncommon', dmg: 16, text: 'Deal 16 damage.', art: 'rope' },
  { id: 'secondwind', name: 'Second Wind', cost: 1, type: 'skill', rarity: 'uncommon', heal: 6, exhaust: true, text: 'Heal 6 HP. Exhaust.', art: 'wind' },
  { id: 'glassfloat', name: 'Glass Float', cost: 1, type: 'skill', rarity: 'common', block: 6, draw: 1, text: 'Gain 6 Block. Draw 1 card.', art: 'float' },
  { id: 'powderkeg', name: 'Powder Keg', cost: 2, type: 'attack', rarity: 'rare', dmg: 24, selfDmg: 3, exhaust: true, text: 'Deal 24 damage. Lose 3 HP. Exhaust.', art: 'keg' },
  { id: 'compassrose', name: 'Compass Rose', cost: 1, type: 'power', rarity: 'rare', strength: 1, draw: 1, exhaust: true, text: 'Gain 1 Strength. Draw 1. Exhaust.', art: 'compass' },
  { id: 'barnacles', name: 'Barnacle Skin', cost: 1, type: 'skill', rarity: 'common', block: 9, selfDmg: 1, text: 'Gain 9 Block. Lose 1 HP.', art: 'coral' },
  { id: 'whirlpool', name: 'Whirlpool', cost: 2, type: 'attack', rarity: 'uncommon', dmg: 5, hits: 3, text: 'Deal 5 damage 3 times.', art: 'spiral' },
  { id: 'tradewinds', name: 'Trade Winds', cost: 0, type: 'skill', rarity: 'rare', energy: 1, draw: 1, exhaust: true, text: 'Gain 1 Energy. Draw 1. Exhaust.', art: 'wind' },
  { id: 'ironhull', name: 'Iron Hull', cost: 3, type: 'skill', rarity: 'rare', block: 22, text: 'Gain 22 Block.', art: 'hull' },
  { id: 'cutlass', name: 'Salt Cutlass', cost: 1, type: 'attack', rarity: 'common', dmg: 7, text: 'Deal 7 damage.', art: 'blade' },
  { id: 'netthrow', name: 'Net Throw', cost: 1, type: 'skill', rarity: 'common', vuln: 2, text: 'Apply 2 Vulnerable.', art: 'net' },
  { id: 'deepbreath', name: 'Deep Breath', cost: 1, type: 'skill', rarity: 'uncommon', block: 8, heal: 3, text: 'Gain 8 Block. Heal 3 HP.', art: 'wind' },
  { id: 'kraken', name: "Kraken's Grasp", cost: 3, type: 'attack', rarity: 'rare', dmg: 18, weak: 2, vuln: 2, text: 'Deal 18. Apply 2 Weak, 2 Vulnerable.', art: 'kraken' },
  { id: 'luckytide', name: 'Lucky Tide', cost: 1, type: 'skill', rarity: 'uncommon', draw: 1, energy: 1, text: 'Draw 1 card. Gain 1 Energy.', art: 'tide' },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export const STARTER_DECK = [
  'strike', 'strike', 'strike', 'strike',
  'guard', 'guard', 'guard', 'guard',
  'riptide', 'saltward',
];

// Enemy intent pattern entries: [kind, value] kind = attack/block/buff/debuff.
// The pattern cycles; the next intent is always shown to the player.
export const ENEMIES = [
  { id: 'reefgnawer', name: 'Reef Gnawer', hp: 34, tier: 'normal', shape: 'crab', hue: 14,
    pattern: [['attack', 7], ['attack', 9], ['block', 8]] },
  { id: 'drowned', name: 'Drowned Sailor', hp: 40, tier: 'normal', shape: 'ghost', hue: 190,
    pattern: [['attack', 8], ['debuff', 1], ['attack', 11]] },
  { id: 'stormgull', name: 'Storm Gull', hp: 28, tier: 'normal', shape: 'gull', hue: 210,
    pattern: [['attack', 6], ['attack', 6], ['buff', 2]] },
  { id: 'coralmimic', name: 'Coral Mimic', hp: 44, tier: 'normal', shape: 'mimic', hue: 330,
    pattern: [['block', 10], ['attack', 12], ['attack', 8]] },
  { id: 'tidewitch', name: 'Tide Witch', hp: 38, tier: 'normal', shape: 'witch', hue: 265,
    pattern: [['debuff', 1], ['attack', 10], ['buff', 2], ['attack', 13]] },
  { id: 'barnacle', name: 'Barnacle Brute', hp: 58, tier: 'normal', shape: 'brute', hue: 95,
    pattern: [['attack', 10], ['block', 12], ['attack', 14]] },
  { id: 'kelphound', name: 'Kelp Hound', hp: 36, tier: 'normal', shape: 'hound', hue: 140,
    pattern: [['attack', 5], ['attack', 5], ['attack', 12]] },
  { id: 'lanternfish', name: 'Lanternfish', hp: 32, tier: 'normal', shape: 'fish', hue: 45,
    pattern: [['buff', 2], ['attack', 9], ['attack', 9]] },
  { id: 'saltwraith', name: 'Salt Wraith', hp: 42, tier: 'normal', shape: 'ghost', hue: 170,
    pattern: [['attack', 9], ['block', 9], ['debuff', 1], ['attack', 12]] },
  { id: 'harbormaster', name: 'Harbor Revenant', hp: 50, tier: 'normal', shape: 'captain', hue: 220,
    pattern: [['attack', 11], ['attack', 8], ['block', 10], ['buff', 2]] },
  { id: 'ghostcaptain', name: 'Ghost Captain', hp: 78, tier: 'elite', shape: 'captain', hue: 200,
    pattern: [['attack', 13], ['debuff', 1], ['attack', 16], ['block', 14]] },
  { id: 'leviathan', name: 'Young Leviathan', hp: 92, tier: 'elite', shape: 'serpent', hue: 160,
    pattern: [['attack', 12], ['buff', 3], ['attack', 18], ['block', 12]] },
  { id: 'maelstrom', name: 'The Maelstrom', hp: 150, tier: 'boss', shape: 'spiral', hue: 195,
    pattern: [['attack', 14], ['debuff', 1], ['attack', 19], ['block', 16], ['buff', 3], ['attack', 23]] },
  { id: 'drownedking', name: 'The Drowned King', hp: 168, tier: 'boss', shape: 'king', hue: 250,
    pattern: [['buff', 3], ['attack', 16], ['block', 18], ['attack', 21], ['debuff', 1], ['attack', 25]] },
];

export const ENEMY_BY_ID = Object.fromEntries(ENEMIES.map((e) => [e.id, e]));

export const RELICS = [
  { id: 'brasscompass', name: 'Brass Compass', icon: 'compass', text: 'Start each combat with 1 extra Energy on turn 1.' },
  { id: 'saltedcharm', name: 'Salted Charm', icon: 'charm', text: 'Gain 6 Block at the start of each combat.' },
  { id: 'stormlantern', name: 'Storm Lantern', icon: 'lantern', text: 'Your first Attack each combat deals +4 damage.' },
  { id: 'tornchart', name: 'Torn Chart', icon: 'chart', text: 'Draw 1 extra card on turn 1 of each combat.' },
  { id: 'doubloon', name: 'Lucky Doubloon', icon: 'coin', text: 'Gain 25% more gold from combat.' },
  { id: 'coralheart', name: 'Coral Heart', icon: 'heart', text: 'Heal 4 HP after each combat victory.' },
  { id: 'windrose', name: 'Wind Rose', icon: 'rose', text: 'Gain 1 Strength at the start of each combat.' },
  { id: 'captainslog', name: "Captain's Log", icon: 'book', text: 'Card rewards offer 4 choices instead of 3.' },
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

export const EVENTS = [
  { id: 'shrine', name: 'Floating Shrine', art: 'shrine',
    text: 'A shrine of driftwood and shells bobs on the swell. Offerings of salt crust its altar.',
    choices: [
      { label: 'Offer 10 gold', sub: 'Heal 18 HP', effect: { gold: -10, heal: 18 } },
      { label: 'Take the offering', sub: 'Gain 35 gold, lose 6 HP', effect: { gold: 35, hp: -6 } },
      { label: 'Sail on', sub: 'Nothing happens', effect: {} },
    ] },
  { id: 'wreck', name: 'Wreck Dive', art: 'wreck',
    text: 'A wreck lies in clear shallows. Something glints in the captain\u2019s cabin, deep below.',
    choices: [
      { label: 'Dive deep', sub: 'Lose 8 HP, gain a relic', effect: { hp: -8, relic: true } },
      { label: 'Skim the deck', sub: 'Gain 25 gold', effect: { gold: 25 } },
      { label: 'Sail on', sub: 'Nothing happens', effect: {} },
    ] },
  { id: 'mermaid', name: "Mermaid's Bargain", art: 'mermaid',
    text: 'She surfaces beside the hull, holding a card sealed in amber. \u201CA memory for a memory.\u201D',
    choices: [
      { label: 'Trade a memory', sub: 'Remove a random card, gain a rare card', effect: { removeRandom: true, rareCard: true } },
      { label: 'Pay 30 gold', sub: 'Gain a rare card', effect: { gold: -30, rareCard: true } },
      { label: 'Sail on', sub: 'Nothing happens', effect: {} },
    ] },
  { id: 'fogbank', name: 'Fog Bank', art: 'fog',
    text: 'Fog swallows the chart. Bells ring somewhere inside it — or is that gulls laughing?',
    choices: [
      { label: 'Sail blind', sub: '50%: gain 40 gold. Else lose 10 HP', effect: { gamble: true } },
      { label: 'Anchor and rest', sub: 'Heal 10 HP', effect: { heal: 10 } },
      { label: 'Sail on', sub: 'Nothing happens', effect: {} },
    ] },
];

export const NODE_LABELS = {
  combat: 'Reef Fight', elite: 'Elite', event: 'Event', rest: 'Safe Harbor',
  shop: 'Drift Market', treasure: 'Treasure', boss: 'The Maelstrom',
};

export const FLOORS = 10;
export const PLAYER_MAX_HP = 75;
export const START_GOLD = 60;
