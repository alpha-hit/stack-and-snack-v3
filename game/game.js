'use strict';
/* ============================================================
   STACK & SNACK — Feed the dungeon before it eats you!
   A roguelike deckbuilder: you are the dungeon's new chef.
   Every monster is HUNGRY. Play dish-cards to fight, block and
   season them. Every card you play adds 1 FLAVOR; at 5 Flavor
   the pot EXPLODES for damage to every foe. Draft 1 of 3 cards
   after each fight, climb the branching menu-map through two
   acts, and serve the final boss its last meal.
   Self-contained: no network, no external assets. Seeded RNG.
   ============================================================ */

/* ---------------- seeded RNG (deterministic runs) ---------------- */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let rng = mulberry32(1);
const ri = (n) => Math.floor(rng() * n);                 // 0..n-1
const rint = (lo, hi) => lo + ri(hi - lo + 1);           // lo..hi
const pick = (arr) => arr[ri(arr.length)];
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = ri(i + 1); const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}
const esc = (s) => String(s).replace(/[&<>"]/g,
  (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------------- cards ----------------
   type: atk (needs a target) | skl | pow
   fx fields: dmg, hits, all (hit every foe), block, draw, energy,
   heal, flavor, spicy (foe takes +50%), chill (foe deals -25%),
   sour (poison ticks), might (your +damage), exhaust, selfDmg,
   turnFlavor / turnMight / turnBlock (power, each turn start)   */
const CARDS = {
  /* starter deck */
  chop:      { name: 'Chop!',          icon: '🔪', type: 'atk', cost: 1, rare: 'starter', fx: { dmg: 6 },
               text: 'Deal <b>6</b> damage.' },
  lid:       { name: 'Pot Lid',        icon: '🛡️', type: 'skl', cost: 1, rare: 'starter', fx: { block: 5 },
               text: 'Gain <b>5 Block</b>.' },
  taste:     { name: 'Taste Test',     icon: '🥄', type: 'skl', cost: 0, rare: 'starter', fx: { draw: 1, flavor: 1 },
               text: 'Draw <b>1</b> card. Gain <b>1 Flavor</b>.' },
  /* attacks */
  sizzle:    { name: 'Sizzle Pan',     icon: '🍳', type: 'atk', cost: 1, rare: 'common', fx: { dmg: 8 },
               text: 'Deal <b>8</b> damage.' },
  pepper:    { name: 'Pepper Blast',   icon: '🌶️', type: 'atk', cost: 1, rare: 'common', fx: { dmg: 5, spicy: 2 },
               text: 'Deal <b>5</b> damage. Apply <b>2 Spicy</b> (takes +50%).' },
  ladle:     { name: 'Ladle Whack',    icon: '🥣', type: 'atk', cost: 1, rare: 'common', fx: { dmg: 7, block: 4 },
               text: 'Deal <b>7</b> damage. Gain <b>4 Block</b>.' },
  skewer:    { name: 'Skewer ×3',      icon: '🍢', type: 'atk', cost: 1, rare: 'common', fx: { dmg: 3, hits: 3 },
               text: 'Deal <b>3</b> damage <b>3 times</b>.' },
  soup:      { name: 'Soup Splash',    icon: '🍲', type: 'atk', cost: 1, rare: 'common', fx: { dmg: 5, all: 1 },
               text: 'Deal <b>5</b> damage to <b>ALL</b> foes.' },
  meatball:  { name: 'Meatball Meteor', icon: '🧆', type: 'atk', cost: 2, rare: 'uncommon', fx: { dmg: 16 },
               text: 'Deal <b>16</b> damage.' },
  flambe:    { name: 'Flambé!',        icon: '🔥', type: 'atk', cost: 2, rare: 'uncommon', fx: { dmg: 11, all: 1, flavor: 2 },
               text: 'Deal <b>11</b> to <b>ALL</b> foes. Gain <b>2 Flavor</b>.' },
  cleaver:   { name: 'Grand Cleaver',  icon: '🪓', type: 'atk', cost: 2, rare: 'uncommon', fx: { dmg: 13, draw: 1 },
               text: 'Deal <b>13</b> damage. Draw <b>1</b>.' },
  wasabi:    { name: 'Wasabi Bomb',    icon: '💚', type: 'atk', cost: 1, rare: 'uncommon', fx: { dmg: 4, sour: 6 },
               text: 'Deal <b>4</b> damage. Apply <b>6 Sour</b> (ticks each turn).' },
  icecream:  { name: 'Brain Freeze',   icon: '🍦', type: 'atk', cost: 1, rare: 'uncommon', fx: { dmg: 7, chill: 2 },
               text: 'Deal <b>7</b> damage. Apply <b>2 Chill</b> (deals −25%).' },
  burger:    { name: 'Burger Slam',    icon: '🍔', type: 'atk', cost: 2, rare: 'rare', fx: { dmg: 10, hits: 2 },
               text: 'Deal <b>10</b> damage <b>twice</b>.' },
  wedding:   { name: 'Wedding Cake Drop', icon: '🎂', type: 'atk', cost: 3, rare: 'rare', fx: { dmg: 30 },
               text: 'Deal <b>30</b> damage. Splat.' },
  volcano:   { name: 'Volcano Curry',  icon: '🌋', type: 'atk', cost: 3, rare: 'rare', fx: { dmg: 15, all: 1, spicy: 2 },
               text: 'Deal <b>15</b> to <b>ALL</b> foes. Apply <b>2 Spicy</b> to all.' },
  knifejug:  { name: 'Knife Juggle',   icon: '🤹', type: 'atk', cost: 0, rare: 'uncommon', fx: { dmg: 4, exhaust: 1 },
               text: 'Deal <b>4</b> damage. <b>Exhaust</b>.' },
  rolling:   { name: 'Rolling Pin',    icon: '🪵', type: 'atk', cost: 1, rare: 'common', fx: { dmg: 9, selfDmg: 1 },
               text: 'Deal <b>9</b> damage. Lose <b>1 HP</b> (oops).' },
  /* skills */
  apron:     { name: 'Iron Apron',     icon: '🥼', type: 'skl', cost: 1, rare: 'common', fx: { block: 9 },
               text: 'Gain <b>9 Block</b>.' },
  fridge:    { name: 'Hide in Fridge', icon: '🧊', type: 'skl', cost: 2, rare: 'uncommon', fx: { block: 16 },
               text: 'Gain <b>16 Block</b>.' },
  snack:     { name: 'Quick Snack',    icon: '🍎', type: 'skl', cost: 1, rare: 'common', fx: { heal: 5, block: 3 },
               text: 'Heal <b>5 HP</b>. Gain <b>3 Block</b>.' },
  feast:     { name: 'Second Breakfast', icon: '🥞', type: 'skl', cost: 2, rare: 'rare', fx: { heal: 12, exhaust: 1 },
               text: 'Heal <b>12 HP</b>. <b>Exhaust</b>.' },
  mise:      { name: 'Mise en Place',  icon: '🧂', type: 'skl', cost: 1, rare: 'common', fx: { draw: 2 },
               text: 'Draw <b>2</b> cards.' },
  coffee:    { name: 'Espresso Shot',  icon: '☕', type: 'skl', cost: 0, rare: 'uncommon', fx: { energy: 1, exhaust: 1 },
               text: 'Gain <b>1 Energy</b>. <b>Exhaust</b>.' },
  seasoning: { name: 'Secret Seasoning', icon: '✨', type: 'skl', cost: 1, rare: 'uncommon', fx: { flavor: 3 },
               text: 'Gain <b>3 Flavor</b>. (5 = BOOM!)' },
  chiliOil:  { name: 'Chili Oil',      icon: '🫙', type: 'skl', cost: 1, rare: 'common', fx: { spicy: 3, all: 1 },
               text: 'Apply <b>3 Spicy</b> to <b>ALL</b> foes.' },
  freezer:   { name: 'Deep Freeze',    icon: '❄️', type: 'skl', cost: 1, rare: 'uncommon', fx: { chill: 3, all: 1 },
               text: 'Apply <b>3 Chill</b> to <b>ALL</b> foes.' },
  pickle:    { name: 'Pickle Brine',   icon: '🥒', type: 'skl', cost: 1, rare: 'common', fx: { sour: 5, all: 1 },
               text: 'Apply <b>5 Sour</b> to <b>ALL</b> foes.' },
  sharpen:   { name: 'Sharpen Knives', icon: '⚔️', type: 'skl', cost: 1, rare: 'uncommon', fx: { might: 2 },
               text: 'Gain <b>2 Might</b> (+2 damage per hit).' },
  taste2:    { name: 'Double Dip',     icon: '🍟', type: 'skl', cost: 1, rare: 'uncommon', fx: { draw: 2, flavor: 1 },
               text: 'Draw <b>2</b>. Gain <b>1 Flavor</b>.' },
  shieldWall:{ name: 'Serving Tray Wall', icon: '🍽️', type: 'skl', cost: 1, rare: 'common', fx: { block: 7, draw: 1 },
               text: 'Gain <b>7 Block</b>. Draw <b>1</b>.' },
  /* powers */
  slowcook:  { name: 'Slow Cooker',    icon: '♨️', type: 'pow', cost: 1, rare: 'uncommon', fx: { turnFlavor: 1 },
               text: 'Every turn: gain <b>1 Flavor</b>.' },
  gym:       { name: 'Chef Gym',       icon: '💪', type: 'pow', cost: 2, rare: 'rare', fx: { turnMight: 1 },
               text: 'Every turn: gain <b>1 Might</b>.' },
  soupShield:{ name: 'Soup Shield',    icon: '🫕', type: 'pow', cost: 1, rare: 'uncommon', fx: { turnBlock: 4 },
               text: 'Every turn: gain <b>4 Block</b>.' },
  michelin:  { name: 'Michelin Star',  icon: '⭐', type: 'pow', cost: 2, rare: 'rare', fx: { turnFlavor: 1, turnBlock: 3 },
               text: 'Every turn: <b>1 Flavor</b> + <b>3 Block</b>.' },
  hotplate:  { name: 'Hot Plate',      icon: '🍛', type: 'pow', cost: 1, rare: 'common', fx: { turnFlavor: 1, exhaust: 0 },
               text: 'Every turn: gain <b>1 Flavor</b>.' },
};
const DRAFT_POOL = Object.keys(CARDS).filter((k) => CARDS[k].rare !== 'starter');
const RARE_W = { common: 62, uncommon: 29, rare: 9 };
function draftChoices(n, bonusRare) {
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < 300) {
    let roll = rng() * 100 - (bonusRare || 0);
    const want = roll < RARE_W.rare ? 'rare'
      : roll < RARE_W.rare + RARE_W.uncommon ? 'uncommon' : 'common';
    const pool = DRAFT_POOL.filter((k) => CARDS[k].rare === want && !out.includes(k));
    if (pool.length) out.push(pick(pool));
  }
  return out;
}
/* upgraded copy: +numbers, name gets a star */
function upgradedFx(card) {
  const fx = Object.assign({}, card.fx);
  if (fx.dmg) fx.dmg += 3;
  if (fx.block) fx.block += 3;
  if (fx.heal) fx.heal += 4;
  if (fx.draw) fx.draw += 1;
  if (fx.flavor) fx.flavor += 1;
  if (fx.spicy) fx.spicy += 1;
  if (fx.chill) fx.chill += 1;
  if (fx.sour) fx.sour += 3;
  if (fx.might) fx.might += 1;
  if (fx.turnBlock) fx.turnBlock += 2;
  return fx;
}
function cardText(card, up) {
  if (!up) return card.text;
  const fx = upgradedFx(card);
  const bits = [];
  if (fx.dmg) bits.push('Deal <b>' + fx.dmg + '</b>' + (fx.hits ? ' ×<b>' + fx.hits + '</b>' : '') + (fx.all ? ' to <b>ALL</b>' : '') + ' damage.');
  if (fx.block) bits.push('Gain <b>' + fx.block + ' Block</b>.');
  if (fx.heal) bits.push('Heal <b>' + fx.heal + ' HP</b>.');
  if (fx.draw) bits.push('Draw <b>' + fx.draw + '</b>.');
  if (fx.energy) bits.push('Gain <b>' + fx.energy + ' Energy</b>.');
  if (fx.flavor) bits.push('Gain <b>' + fx.flavor + ' Flavor</b>.');
  if (fx.spicy) bits.push('Apply <b>' + fx.spicy + ' Spicy</b>' + (fx.all && !fx.dmg ? ' to ALL' : '') + '.');
  if (fx.chill) bits.push('Apply <b>' + fx.chill + ' Chill</b>' + (fx.all && !fx.dmg ? ' to ALL' : '') + '.');
  if (fx.sour) bits.push('Apply <b>' + fx.sour + ' Sour</b>' + (fx.all && !fx.dmg ? ' to ALL' : '') + '.');
  if (fx.might) bits.push('Gain <b>' + fx.might + ' Might</b>.');
  if (fx.turnFlavor) bits.push('Every turn: <b>' + fx.turnFlavor + ' Flavor</b>.');
  if (fx.turnMight) bits.push('Every turn: <b>' + fx.turnMight + ' Might</b>.');
  if (fx.turnBlock) bits.push('Every turn: <b>' + fx.turnBlock + ' Block</b>.');
  if (fx.selfDmg) bits.push('Lose <b>' + fx.selfDmg + ' HP</b>.');
  if (fx.exhaust) bits.push('<b>Exhaust</b>.');
  return bits.join(' ');
}

/* ---------------- relics & sauces ---------------- */
const RELICS = {
  ladleGold: { name: 'Golden Ladle', icon: '🥄', text: 'Start each fight with 2 Flavor.' },
  bigPot:    { name: 'Big Pot',      icon: '🍲', text: 'Flavor BOOM deals 14 instead of 10.' },
  ovenMitt:  { name: 'Oven Mitts',   icon: '🧤', text: 'Start each fight with 8 Block.' },
  cookbook:  { name: 'Grandma’s Cookbook', icon: '📖', text: 'Draw 6 cards each turn instead of 5.' },
  tipJar:    { name: 'Tip Jar',      icon: '🫙', text: 'Earn 40% more gold from fights.' },
  spiceRack: { name: 'Spice Rack',   icon: '🧂', text: 'Start each fight with 1 Might.' },
  snackBag:  { name: 'Snack Bag',    icon: '🎒', text: 'Heal 4 HP after every fight.' },
  discount:  { name: 'Loyalty Card', icon: '💳', text: 'Shop prices are 25% off.' },
  secondStomach: { name: 'Second Stomach', icon: '🫃', text: '+15 Max HP, heal 15 now.' },
  hotSauce:  { name: 'House Hot Sauce', icon: '🌶️', text: 'Foes start each fight with 1 Spicy.' },
  iceBox:    { name: 'Ice Box',      icon: '🧊', text: 'Foes start each fight with 1 Chill.' },
  luckyFork: { name: 'Lucky Fork',   icon: '🍴', text: 'Card rewards are luckier (more rares).' },
};
const SAUCES = {
  ketchup: { name: 'Ketchup of Healing', icon: '🍅', text: 'Heal 14 HP.' },
  mustard: { name: 'Mustard Rush',       icon: '💛', text: 'Gain 2 Energy.' },
  mayo:    { name: 'Mayo Shield',        icon: '🤍', text: 'Gain 14 Block.' },
};

/* ---------------- enemies ----------------
   moves: {kind:'atk',dmg,hits} {kind:'buff',might} {kind:'def',block}
          {kind:'debuff',weak} (you deal -25% next turn)            */
const FOES = {
  slime:   { name: 'Jelly Slime',   icon: '🟢', hp: [24, 30], moves: [
    { kind: 'atk', dmg: 6 }, { kind: 'atk', dmg: 8 }, { kind: 'def', block: 8 }] },
  rat:     { name: 'Pantry Rat',    icon: '🐀', hp: [20, 26], moves: [
    { kind: 'atk', dmg: 4, hits: 2 }, { kind: 'atk', dmg: 9 }, { kind: 'buff', might: 2 }] },
  shroom:  { name: 'Grumpy Shroom', icon: '🍄', hp: [30, 38], moves: [
    { kind: 'atk', dmg: 10 }, { kind: 'debuff' }, { kind: 'atk', dmg: 7, hits: 2 }] },
  crab:    { name: 'Crabby Crab',   icon: '🦀', hp: [34, 42], moves: [
    { kind: 'def', block: 12 }, { kind: 'atk', dmg: 11 }, { kind: 'atk', dmg: 6, hits: 2 }] },
  ghost:   { name: 'Hungry Ghost',  icon: '👻', hp: [28, 36], moves: [
    { kind: 'atk', dmg: 12 }, { kind: 'debuff' }, { kind: 'atk', dmg: 5, hits: 3 }] },
  spider:  { name: 'Soup Spider',   icon: '🕷️', hp: [26, 34], moves: [
    { kind: 'atk', dmg: 5, hits: 2 }, { kind: 'buff', might: 3 }, { kind: 'atk', dmg: 13 }] },
  mimic:   { name: 'Fridge Mimic',  icon: '🧊', hp: [44, 54], elite: 1, moves: [
    { kind: 'atk', dmg: 14 }, { kind: 'def', block: 14 }, { kind: 'atk', dmg: 8, hits: 2 }] },
  ogre:    { name: 'Ogre Food Critic', icon: '👹', hp: [58, 70], elite: 1, moves: [
    { kind: 'atk', dmg: 16 }, { kind: 'buff', might: 3 }, { kind: 'atk', dmg: 9, hits: 2 }, { kind: 'debuff' }] },
  dragon:  { name: 'Snack Dragon',  icon: '🐲', hp: [64, 78], elite: 1, moves: [
    { kind: 'atk', dmg: 10, hits: 2 }, { kind: 'atk', dmg: 18 }, { kind: 'def', block: 16 }] },
  boss1:   { name: 'THE HEAD CHEF', icon: '👨‍🍳', hp: [118, 118], boss: 1, moves: [
    { kind: 'atk', dmg: 14 }, { kind: 'buff', might: 3 }, { kind: 'atk', dmg: 8, hits: 3 },
    { kind: 'def', block: 18 }, { kind: 'atk', dmg: 20 }] },
  boss2:   { name: 'THE DEVOURER',  icon: '👁️', hp: [175, 175], boss: 1, moves: [
    { kind: 'atk', dmg: 17 }, { kind: 'debuff' }, { kind: 'atk', dmg: 10, hits: 3 },
    { kind: 'buff', might: 4 }, { kind: 'atk', dmg: 24 }, { kind: 'def', block: 22 }] },
};
const NORMAL1 = ['slime', 'rat', 'shroom', 'crab'];
const NORMAL2 = ['ghost', 'spider', 'crab', 'shroom', 'rat'];
const ELITES = ['mimic', 'ogre', 'dragon'];

/* ---------------- events ---------------- */
const EVENTS = [
  { icon: '🧙', title: 'A wizard tastes your soup',
    body: '“Needs more… destiny.” He offers a trade.',
    choices: [
      { label: '🍲 Accept his mystery spice — gain a random relic, lose 6 HP', fx: 'relicHurt' },
      { label: '🙅 “My soup is perfect.” — heal 8 HP', fx: 'heal8' } ] },
  { icon: '🐈', title: 'A cat guards a treasure chest',
    body: 'The cat will move for exactly one (1) snack. Or a fight.',
    choices: [
      { label: '🍗 Pay 40 gold — gain a random relic', fx: 'buyRelic' },
      { label: '⚔️ Fight the cat’s bodyguards (elite fight, relic reward)', fx: 'eliteFight' },
      { label: '🚶 Walk away', fx: 'leave' } ] },
  { icon: '⛲', title: 'The Fountain of Gravy',
    body: 'It bubbles. It smells amazing. It is definitely not cursed. Probably.',
    choices: [
      { label: '🥄 Drink deep — heal 20 HP, gain a “Soggy” curse card', fx: 'gravy' },
      { label: '🧴 Bottle some — gain 2 sauces', fx: 'sauces' },
      { label: '🚶 No thank you', fx: 'leave' } ] },
  { icon: '📚', title: 'A haunted cookbook',
    body: 'The pages flip themselves to a recipe titled “YOUR DOOM (serves 4)”.',
    choices: [
      { label: '📖 Study it — upgrade a random card', fx: 'upgradeRandom' },
      { label: '🔥 Burn it — remove a random starter card', fx: 'removeStarter' },
      { label: '🚶 Close it gently', fx: 'leave' } ] },
  { icon: '🎲', title: 'Goblin dice den',
    body: '“Double or nothing, chef! Roll 4+ and win 90 gold!”',
    choices: [
      { label: '🎲 Bet 45 gold', fx: 'gamble' },
      { label: '🚶 Keep your gold', fx: 'leave' } ] },
];
CARDS.soggy = { name: 'Soggy', icon: '💧', type: 'skl', cost: 1, rare: 'curse',
  fx: { exhaust: 1 }, text: 'Does nothing. <b>Exhaust</b>. (Curse)' };

/* ---------------- run state ---------------- */
let S = null;          // whole run
let C = null;          // current combat
let selected = -1;     // selected hand index
let muted = false;
let uid = 1;
const mkCard = (key, up) => ({ uid: uid++, key, up: !!up });

function newRun(seed) {
  rng = mulberry32(seed);
  uid = 1;
  S = {
    seed, act: 1, floor: 0, hp: 72, maxHp: 72, gold: 99,
    deck: [], relics: [], sauces: ['ketchup'],
    map: null, pos: null, screen: 'map', log: '',
    stats: { kills: 0, elites: 0, booms: 0, cards: 0, floors: 0 },
    shop: null, reward: null, event: null, over: false, won: false,
  };
  for (let i = 0; i < 5; i++) S.deck.push(mkCard('chop'));
  for (let i = 0; i < 4; i++) S.deck.push(mkCard('lid'));
  S.deck.push(mkCard('taste'));
  S.map = genMap(1);
  S.pos = { row: -1, col: 1 };
  return S;
}
const hasRelic = (k) => S.relics.includes(k);
function gainRelic(key) {
  if (!key || hasRelic(key)) return null;
  S.relics.push(key);
  if (key === 'secondStomach') { S.maxHp += 15; S.hp = Math.min(S.maxHp, S.hp + 15); }
  return key;
}
function randomRelic() {
  const pool = Object.keys(RELICS).filter((k) => !hasRelic(k));
  return pool.length ? pick(pool) : null;
}

/* ---------------- map ----------------
   9 rows x 3 cols, then a boss. Each node links to 1-2 nodes in
   the next row (same or neighbouring column). Start = any row-0. */
const NODE_META = {
  fight:    { icon: '⚔️', label: 'FIGHT' },
  elite:    { icon: '💀', label: 'ELITE' },
  rest:     { icon: '🔥', label: 'REST' },
  shop:     { icon: '🛒', label: 'SHOP' },
  event:    { icon: '❓', label: 'EVENT' },
  treasure: { icon: '🎁', label: 'TREASURE' },
  boss:     { icon: '👑', label: 'BOSS' },
};
function genMap(act) {
  const rows = [];
  const ROWS = 9, COLS = 3;
  for (let r = 0; r < ROWS; r++) {
    const row = [];
    for (let c = 0; c < COLS; c++) {
      let type = 'fight';
      const roll = rng();
      if (r === 0) type = 'fight';
      else if (r === ROWS - 1) type = pick(['rest', 'shop', 'fight']);
      else if (roll < 0.42) type = 'fight';
      else if (roll < 0.54) type = r >= 2 ? 'elite' : 'fight';
      else if (roll < 0.66) type = 'event';
      else if (roll < 0.78) type = 'rest';
      else if (roll < 0.90) type = 'shop';
      else type = 'treasure';
      row.push({ row: r, col: c, type, next: [], done: false });
    }
    rows.push(row);
  }
  for (let r = 0; r < ROWS - 1; r++) {
    for (let c = 0; c < COLS; c++) {
      const targets = new Set([c]);
      if (c > 0 && rng() < 0.55) targets.add(c - 1);
      if (c < COLS - 1 && rng() < 0.55) targets.add(c + 1);
      rows[r][c].next = [...targets];
    }
    /* guarantee every next-row node is reachable from somewhere */
    for (let c = 0; c < COLS; c++) {
      if (!rows[r].some((n) => n.next.includes(c))) {
        rows[r][Math.max(0, Math.min(COLS - 1, c))].next.push(c);
      }
    }
  }
  const boss = { row: ROWS, col: 1, type: 'boss', next: [], done: false };
  return { act, rows, boss };
}
function openNodes() {
  if (S.pos.row === -1) return S.map.rows[0];
  if (S.pos.row === S.map.rows.length - 1) return [S.map.boss];
  const cur = S.map.rows[S.pos.row][S.pos.col];
  return cur.next.map((c) => S.map.rows[S.pos.row + 1][c]);
}
function enterNode(node) {
  S.pos = { row: node.row, col: node.col };
  S.floor = node.row + 1;
  S.stats.floors++;
  node.done = true;
  if (node.type === 'fight') startCombat(false, false);
  else if (node.type === 'elite') startCombat(true, false);
  else if (node.type === 'boss') startCombat(false, true);
  else if (node.type === 'rest') { S.screen = 'rest'; render(); }
  else if (node.type === 'shop') { genShop(); S.screen = 'shop'; render(); }
  else if (node.type === 'event') { S.event = pick(EVENTS); S.screen = 'event'; render(); }
  else if (node.type === 'treasure') {
    const r = gainRelic(randomRelic());
    const g = rint(30, 60); S.gold += g;
    S.reward = { title: '🎁 Treasure!', lines: [
      'You found <b>' + g + ' gold</b>' + (r ? ' and the ' + RELICS[r].icon +
        ' <b>' + RELICS[r].name + '</b> — ' + RELICS[r].text : '') + '.'],
      cards: null };
    S.screen = 'reward'; render();
  }
}
function backToMap() {
  C = null; selected = -1;
  if (S.hp <= 0) return gameOver(false);
  S.screen = 'map'; render();
}
function gameOver(won) {
  S.over = true; S.won = won; S.screen = 'end'; C = null; render();
}

/* ---------------- combat ---------------- */
function makeFoe(key, scale) {
  const base = FOES[key];
  const hp = Math.round(rint(base.hp[0], base.hp[1]) * scale);
  return {
    key, name: base.name, icon: base.icon, hp, maxHp: hp, block: 0,
    spicy: hasRelic('hotSauce') ? 1 : 0, chill: hasRelic('iceBox') ? 1 : 0,
    sour: 0, might: 0, moveIdx: ri(base.moves.length), intent: null,
    elite: !!base.elite, boss: !!base.boss,
  };
}
function startCombat(elite, boss) {
  const scale = S.act === 1 ? 1 : 1.35;
  let foes;
  if (boss) foes = [makeFoe(S.act === 1 ? 'boss1' : 'boss2', 1)];
  else if (elite) foes = [makeFoe(pick(ELITES), scale)];
  else {
    const pool = S.act === 1 ? NORMAL1 : NORMAL2;
    const n = S.floor <= 1 ? 1 : (rng() < 0.45 ? 2 : 1);
    foes = [];
    for (let i = 0; i < n; i++) foes.push(makeFoe(pick(pool), scale));
    if (S.act === 2 && S.floor >= 6 && rng() < 0.3) foes.push(makeFoe(pick(pool), scale));
  }
  C = {
    foes, elite, boss, turn: 0, energy: 3, block: hasRelic('ovenMitt') ? 8 : 0,
    flavor: hasRelic('ladleGold') ? 2 : 0, might: hasRelic('spiceRack') ? 1 : 0,
    weak: 0, powers: [], hand: [], draw: shuffle(S.deck.slice()),
    discard: [], exhaust: [], log: '', busy: false,
  };
  selected = -1;
  S.screen = 'combat';
  for (const f of C.foes) rollIntent(f);
  startTurn(true);
}
function rollIntent(foe) {
  const moves = FOES[foe.key].moves;
  foe.intent = moves[foe.moveIdx % moves.length];
  foe.moveIdx++;
}
function intentText(foe) {
  const m = foe.intent;
  if (!m) return '';
  if (m.kind === 'atk') {
    const per = foeAtkPerHit(foe);
    return '⚔️ ' + per + (m.hits > 1 ? ' ×' + m.hits : '');
  }
  if (m.kind === 'buff') return '💪 +' + m.might + ' Might';
  if (m.kind === 'def') return '🛡️ Block ' + m.block;
  return '🌀 Weakens you';
}
function foeAtkPerHit(foe) {
  let d = foe.intent.dmg + foe.might;
  if (foe.chill > 0) d = Math.floor(d * 0.75);
  return Math.max(0, d);
}
function incomingTotal() {
  let total = 0;
  for (const f of C.foes) {
    if (f.hp > 0 && f.intent && f.intent.kind === 'atk') {
      total += foeAtkPerHit(f) * (f.intent.hits || 1);
    }
  }
  return total;
}
function drawCards(n) {
  for (let i = 0; i < n; i++) {
    if (!C.draw.length) {
      if (!C.discard.length) return;
      C.draw = shuffle(C.discard); C.discard = [];
    }
    if (C.hand.length >= 10) return;
    C.hand.push(C.draw.pop());
  }
}
function startTurn(first) {
  C.turn++;
  C.energy = 3;
  if (!first) C.block = 0;
  for (const p of C.powers) {
    if (p.turnFlavor) addFlavor(p.turnFlavor);
    if (p.turnMight) C.might += p.turnMight;
    if (p.turnBlock) C.block += p.turnBlock;
  }
  if (!aliveFoes().length) return combatWon();
  drawCards(hasRelic('cookbook') ? 6 : 5);
  C.log = first
    ? '⚔️ ' + C.foes.map((f) => f.name).join(' & ') +
      (C.foes.length > 1 ? ' are' : ' is') + ' HUNGRY. Click a card to play it!'
    : 'Your turn — ' + C.energy + ' Energy. Red badges show what foes will do.';
  render();
}
function addFlavor(n) {
  C.flavor += n;
  while (C.flavor >= 5) {
    C.flavor -= 5;
    S.stats.booms++;
    const boom = hasRelic('bigPot') ? 14 : 10;
    C.log = '💥 FLAVOR EXPLOSION! ' + boom + ' damage to EVERY foe!';
    sfx('boom');
    if (typeof document !== 'undefined') {
      document.body.classList.remove('boomflash');
      void document.body.offsetWidth;
      document.body.classList.add('boomflash');
    }
    for (const f of C.foes) if (f.hp > 0) damageFoe(f, boom, true);
  }
}
function damageFoe(foe, amount, ignoreSpicy) {
  let d = amount;
  if (!ignoreSpicy && foe.spicy > 0) d = Math.floor(d * 1.5);
  const blocked = Math.min(foe.block, d);
  foe.block -= blocked;
  const dealt = d - blocked;
  foe.hp -= dealt;
  floater(foe, '-' + dealt, '');
  if (foe.hp <= 0 && !foe.counted) {
    foe.counted = true; S.stats.kills++;
    if (foe.elite) S.stats.elites++;
  }
  return dealt;
}
function hurtPlayer(amount) {
  const blocked = Math.min(C.block, amount);
  C.block -= blocked;
  const dealt = amount - blocked;
  S.hp -= dealt;
  if (dealt > 0) { floater(null, '-' + dealt, ''); shakeScreen(); sfx('hurt'); }
  else if (amount > 0) floater(null, 'Blocked!', 'info');
  return dealt;
}
function aliveFoes() { return C.foes.filter((f) => f.hp > 0); }

function playCard(handIdx, targetIdx) {
  if (!C || C.busy) return;
  const inst = C.hand[handIdx];
  if (!inst) return;
  const card = CARDS[inst.key];
  const fx = inst.up ? upgradedFx(card) : card.fx;
  if (card.cost > C.energy) { C.log = '⚡ Not enough Energy for ' + card.name + '!'; render(); return; }
  const needsTarget = card.type === 'atk' && !fx.all;
  if (needsTarget && (targetIdx == null || !C.foes[targetIdx] || C.foes[targetIdx].hp <= 0)) {
    selected = handIdx; render(); return;
  }
  C.energy -= card.cost;
  C.hand.splice(handIdx, 1);
  selected = -1;
  S.stats.cards++;
  sfx(card.type === 'atk' ? 'hit' : 'play');
  const targets = fx.all ? aliveFoes()
    : needsTarget ? [C.foes[targetIdx]]
    : (card.type === 'atk' ? aliveFoes().slice(0, 1) : []);
  if (fx.dmg) {
    for (const t of targets) {
      for (let h = 0; h < (fx.hits || 1); h++) {
        if (t.hp <= 0) break;
        let d = fx.dmg + C.might;
        if (C.weak > 0) d = Math.floor(d * 0.75);
        damageFoe(t, Math.max(0, d), false);
      }
    }
  }
  for (const t of (fx.all ? aliveFoes() : targets)) {
    if (fx.spicy) t.spicy += fx.spicy;
    if (fx.chill) t.chill += fx.chill;
    if (fx.sour) t.sour += fx.sour;
  }
  if (fx.block) { C.block += fx.block; floater(null, '+' + fx.block + ' 🛡️', 'info'); }
  if (fx.heal) { S.hp = Math.min(S.maxHp, S.hp + fx.heal); floater(null, '+' + fx.heal + ' ❤️', 'good'); }
  if (fx.energy) C.energy += fx.energy;
  if (fx.might) C.might += fx.might;
  if (fx.draw) drawCards(fx.draw);
  if (card.type === 'pow') C.powers.push(fx);
  C.log = card.icon + ' ' + card.name + (inst.up ? '⭐' : '') + ' played!';
  if (fx.selfDmg) S.hp -= fx.selfDmg;
  addFlavor(1 + (fx.flavor || 0));
  if (card.type !== 'pow') {
    if (fx.exhaust) C.exhaust.push(inst); else C.discard.push(inst);
  }
  if (S.hp <= 0) { render(); return gameOver(false); }
  if (!aliveFoes().length) return combatWon();
  render();
}
function endTurn() {
  if (!C || C.busy) return;
  selected = -1;
  C.discard.push(...C.hand); C.hand = [];
  C.busy = true;
  render();
  const foes = aliveFoes();
  let i = 0;
  const step = () => {
    if (S.hp <= 0) { C.busy = false; return gameOver(false); }
    if (i >= foes.length) {
      /* end of foe turn: statuses tick down */
      for (const f of C.foes) {
        if (f.spicy > 0) f.spicy--;
        if (f.chill > 0) f.chill--;
      }
      if (C.weak > 0) C.weak--;
      C.busy = false;
      if (!aliveFoes().length) return combatWon();
      for (const f of aliveFoes()) rollIntent(f);
      return startTurn(false);
    }
    const foe = foes[i++];
    if (foe.hp <= 0) return step();
    if (foe.sour > 0) {
      const tick = foe.sour;
      foe.sour = Math.max(0, foe.sour - 1);
      foe.hp -= tick;
      floater(foe, '🍋 -' + tick, 'good');
      C.log = '🍋 Sour burns ' + foe.name + ' for ' + tick + '!';
      if (foe.hp <= 0 && !foe.counted) { foe.counted = true; S.stats.kills++; }
      render();
      return SYNC ? step() : setTimeout(step, 420);
    }
    foe.block = 0;
    const m = foe.intent;
    if (m.kind === 'atk') {
      const per = foeAtkPerHit(foe);
      C.log = foe.icon + ' ' + foe.name + ' attacks for ' + per +
        (m.hits > 1 ? ' ×' + m.hits : '') + '!';
      for (let h = 0; h < (m.hits || 1); h++) hurtPlayer(per);
    } else if (m.kind === 'buff') {
      foe.might += m.might;
      C.log = foe.icon + ' ' + foe.name + ' gets +' + m.might + ' Might!';
      floater(foe, '💪 +' + m.might, 'info');
    } else if (m.kind === 'def') {
      foe.block += m.block;
      C.log = foe.icon + ' ' + foe.name + ' blocks for ' + m.block + '.';
      floater(foe, '🛡️ ' + m.block, 'info');
    } else {
      C.weak = Math.max(C.weak, 1);
      C.log = '🌀 ' + foe.name + ' weakens you: your attacks deal −25% next turn.';
      floater(null, 'Weak!', 'info');
    }
    render();
    if (SYNC) step(); else setTimeout(step, 520);
  };
  if (SYNC) step(); else setTimeout(step, 260);
}
function combatWon() {
  const wasBoss = C.boss, wasElite = C.elite;
  sfx('win');
  if (hasRelic('snackBag')) S.hp = Math.min(S.maxHp, S.hp + 4);
  let gold = wasBoss ? rint(70, 95) : wasElite ? rint(35, 55) : rint(14, 26);
  if (hasRelic('tipJar')) gold = Math.round(gold * 1.4);
  S.gold += gold;
  const lines = ['You earned <b>' + gold + ' gold</b>.'];
  let sauceGain = null;
  if (rng() < (wasElite || wasBoss ? 0.8 : 0.3) && S.sauces.length < 3) {
    sauceGain = pick(Object.keys(SAUCES));
    S.sauces.push(sauceGain);
    lines.push('A sauce survived: ' + SAUCES[sauceGain].icon + ' <b>' + SAUCES[sauceGain].name + '</b>.');
  }
  if (wasElite || wasBoss) {
    const r = gainRelic(randomRelic());
    if (r) lines.push('Relic found: ' + RELICS[r].icon + ' <b>' + RELICS[r].name + '</b> — ' + RELICS[r].text);
  }
  C = null; selected = -1;
  if (wasBoss && S.act === 2) return gameOver(true);
  S.reward = {
    title: wasBoss ? '👑 BOSS SERVED!' : wasElite ? '💀 Elite vanquished!' : '🎉 Victory!',
    lines, cards: draftChoices(3, hasRelic('luckyFork') ? 12 : 0),
    afterBoss: wasBoss,
  };
  S.screen = 'reward';
  render();
}
function takeRewardCard(key) {
  if (key) S.deck.push(mkCard(key));
  const afterBoss = S.reward && S.reward.afterBoss;
  S.reward = null;
  if (afterBoss) {
    S.act = 2; S.floor = 0;
    S.map = genMap(2); S.pos = { row: -1, col: 1 };
    S.hp = Math.min(S.maxHp, S.hp + 18);
    S.log = 'Act II — The Deep Pantry. You heal 18 HP. The Devourer waits at the top…';
  }
  backToMap();
}
function useSauce(idx) {
  if (!C || C.busy) return;
  const key = S.sauces[idx];
  if (!key) return;
  S.sauces.splice(idx, 1);
  if (key === 'ketchup') { S.hp = Math.min(S.maxHp, S.hp + 14); floater(null, '+14 ❤️', 'good'); }
  if (key === 'mustard') { C.energy += 2; floater(null, '+2 ⚡', 'info'); }
  if (key === 'mayo') { C.block += 14; floater(null, '+14 🛡️', 'info'); }
  C.log = SAUCES[key].icon + ' ' + SAUCES[key].name + ' used!';
  sfx('play');
  render();
}

/* ---------------- shop / rest / events ---------------- */
function price(base) { return hasRelic('discount') ? Math.round(base * 0.75) : base; }
function genShop() {
  const cards = draftChoices(3, 6).map((key) => ({
    key, cost: price(CARDS[key].rare === 'rare' ? 150 : CARDS[key].rare === 'uncommon' ? 90 : 55),
    sold: false,
  }));
  const relicKey = randomRelic();
  S.shop = {
    cards,
    relic: relicKey ? { key: relicKey, cost: price(160), sold: false } : null,
    sauce: { key: pick(Object.keys(SAUCES)), cost: price(45), sold: false },
    removeCost: price(75), removed: false,
  };
}
function shopBuyCard(i) {
  const item = S.shop.cards[i];
  if (!item || item.sold || S.gold < item.cost) return;
  S.gold -= item.cost; item.sold = true;
  S.deck.push(mkCard(item.key));
  sfx('coin'); render();
}
function shopBuyRelic() {
  const item = S.shop.relic;
  if (!item || item.sold || S.gold < item.cost) return;
  S.gold -= item.cost; item.sold = true;
  gainRelic(item.key);
  sfx('coin'); render();
}
function shopBuySauce() {
  const item = S.shop.sauce;
  if (!item || item.sold || S.gold < item.cost || S.sauces.length >= 3) return;
  S.gold -= item.cost; item.sold = true;
  S.sauces.push(item.key);
  sfx('coin'); render();
}
function shopRemove() {
  if (S.shop.removed || S.gold < S.shop.removeCost) return;
  showDeckPicker('🗑️ The crab chef will eat one card. Pick it:', (inst) => {
    S.gold -= S.shop.removeCost; S.shop.removed = true;
    S.deck = S.deck.filter((d) => d.uid !== inst.uid);
    hideOverlay(); sfx('coin'); render();
  });
}
function restHeal() {
  const amount = Math.round(S.maxHp * 0.3);
  S.hp = Math.min(S.maxHp, S.hp + amount);
  S.log = '🔥 You rest and heal ' + amount + ' HP.';
  backToMap();
}
function restUpgrade() {
  const pool = S.deck.filter((d) => !d.up && CARDS[d.key].rare !== 'curse');
  if (!pool.length) { S.log = 'Nothing left to upgrade!'; return backToMap(); }
  showDeckPicker('⭐ Upgrade a card (bigger numbers!):', (inst) => {
    inst.up = true;
    S.log = '⭐ ' + CARDS[inst.key].name + ' upgraded!';
    hideOverlay(); backToMap();
  }, pool);
}
function restRemove() {
  showDeckPicker('🗑️ Toss a card from your deck:', (inst) => {
    S.deck = S.deck.filter((d) => d.uid !== inst.uid);
    S.log = '🗑️ ' + CARDS[inst.key].name + ' tossed. Thinner deck, stronger draws.';
    hideOverlay(); backToMap();
  });
}
function eventChoice(fx) {
  const done = (msg) => { S.log = msg; S.event = null; backToMap(); };
  if (fx === 'leave') return done('You walk on, stomach rumbling.');
  if (fx === 'heal8') { S.hp = Math.min(S.maxHp, S.hp + 8); return done('🧙 The wizard shrugs. You heal 8 HP on principle.'); }
  if (fx === 'relicHurt') {
    S.hp -= 6;
    const r = gainRelic(randomRelic());
    if (S.hp <= 0) return gameOver(false);
    return done('🧙 It burns so good. ' + (r ? RELICS[r].icon + ' ' + RELICS[r].name + ' gained, ' : '') + '−6 HP.');
  }
  if (fx === 'buyRelic') {
    if (S.gold < 40) return done('🐈 The cat looks at your empty purse and yawns. Nothing happens.');
    S.gold -= 40;
    const r = gainRelic(randomRelic());
    return done('🐈 The cat accepts. ' + (r ? RELICS[r].icon + ' ' + RELICS[r].name + ' gained!' : 'The chest was empty. Classic cat.'));
  }
  if (fx === 'eliteFight') { S.event = null; return startCombat(true, false); }
  if (fx === 'gravy') {
    S.hp = Math.min(S.maxHp, S.hp + 20);
    S.deck.push(mkCard('soggy'));
    return done('⛲ Delicious. +20 HP, but a Soggy curse joins your deck.');
  }
  if (fx === 'sauces') {
    let n = 0;
    while (S.sauces.length < 3 && n < 2) { S.sauces.push(pick(Object.keys(SAUCES))); n++; }
    return done('🧴 You bottle ' + n + ' sauce(s) for later.');
  }
  if (fx === 'upgradeRandom') {
    const pool = S.deck.filter((d) => !d.up && CARDS[d.key].rare !== 'curse');
    if (pool.length) { const c = pick(pool); c.up = true; return done('📖 ' + CARDS[c.key].name + ' is now upgraded!'); }
    return done('📖 Every card is already upgraded. The book applauds.');
  }
  if (fx === 'removeStarter') {
    const idx = S.deck.findIndex((d) => CARDS[d.key].rare === 'starter');
    if (idx >= 0) { const gone = S.deck.splice(idx, 1)[0]; return done('🔥 ' + CARDS[gone.key].name + ' burns away. Deck thinned!'); }
    return done('🔥 No starter cards left to burn.');
  }
  if (fx === 'gamble') {
    if (S.gold < 45) return done('🎲 “Come back with 45 gold, chef.”');
    S.gold -= 45;
    const roll = rint(1, 6);
    if (roll >= 4) { S.gold += 90; return done('🎲 You rolled ' + roll + '! +90 gold. The goblins applaud.'); }
    return done('🎲 You rolled ' + roll + '. The goblins keep your 45 gold.');
  }
  return done('');
}

/* ---------------- sound (synthesized, no assets) ---------------- */
let audioCtx = null;
function sfx(kind) {
  if (muted || typeof window === 'undefined') return;
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime;
    const tone = (freq, dur, type, vol, slideTo) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(vol || 0.08, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(audioCtx.destination);
      o.start(t); o.stop(t + dur);
    };
    if (kind === 'hit') tone(220, 0.14, 'square', 0.06, 90);
    else if (kind === 'play') tone(520, 0.1, 'triangle', 0.07, 760);
    else if (kind === 'hurt') tone(160, 0.22, 'sawtooth', 0.07, 70);
    else if (kind === 'boom') { tone(90, 0.5, 'sawtooth', 0.12, 40); tone(660, 0.3, 'triangle', 0.08, 990); }
    else if (kind === 'coin') { tone(990, 0.09, 'square', 0.05); setTimeout(() => tone(1320, 0.14, 'square', 0.05), 70); }
    else if (kind === 'win') [523, 659, 784, 1046].forEach((f, i) =>
      setTimeout(() => tone(f, 0.22, 'triangle', 0.08), i * 110));
  } catch (e) { /* audio is optional */ }
}

/* ---------------- floating feedback ---------------- */
const pendingFloaters = [];
function floater(foe, text, cls) {
  pendingFloaters.push({ foeKey: foe ? C.foes.indexOf(foe) : -1, text, cls });
}
function flushFloaters() {
  while (pendingFloaters.length) {
    const f = pendingFloaters.shift();
    const host = f.foeKey >= 0
      ? document.querySelector('[data-foe="' + f.foeKey + '"]')
      : document.querySelector('[data-player]');
    if (!host) continue;
    const el = document.createElement('div');
    el.className = 'floater ' + (f.cls || '');
    el.textContent = f.text;
    el.style.left = (28 + Math.random() * 40) + '%';
    el.style.top = '18%';
    host.appendChild(el);
    setTimeout(() => el.remove(), 1050);
  }
}
function shakeScreen() {
  if (typeof document === 'undefined') return;
  const el = document.getElementById('screen');
  if (!el) return;
  el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
}

/* ---------------- rendering ---------------- */
const $screen = () => document.getElementById('screen');
const $top = () => document.getElementById('topbar');
const $overlay = () => document.getElementById('overlay');

function cardHTML(instOrKey, opts) {
  opts = opts || {};
  const key = typeof instOrKey === 'string' ? instOrKey : instOrKey.key;
  const up = typeof instOrKey === 'string' ? !!opts.up : !!instOrKey.up;
  const card = CARDS[key];
  const cls = card.type === 'atk' ? 'atk' : card.type === 'pow' ? 'pow' : 'skl';
  const typeName = card.type === 'atk' ? '⚔️ ATTACK' : card.type === 'pow' ? '⭐ POWER' : '🛡️ SKILL';
  return '<div class="card ' + cls + (up ? ' upgraded' : '') + (opts.cls || '') + '"' +
    (opts.onclick ? ' onclick="' + opts.onclick + '"' : '') + '>' +
    '<div class="cost">' + card.cost + '</div>' +
    '<div class="cname">' + esc(card.name) + (up ? ' ⭐' : '') + '</div>' +
    '<div class="art">' + card.icon + '</div>' +
    '<div class="ctype">' + typeName + '</div>' +
    '<div class="ctext">' + cardText(card, up) + '</div>' +
    '<div class="rare">' + card.rare.toUpperCase() + '</div></div>';
}
function renderTop() {
  const bar = $top();
  if (!S || S.screen === 'title' || S.screen === 'end') { bar.style.display = 'none'; return; }
  bar.style.display = 'flex';
  const pct = Math.max(0, Math.round(100 * S.hp / S.maxHp));
  bar.innerHTML =
    '<span class="logo">🍔 STACK <b>&amp;</b> SNACK</span>' +
    '<span class="pill hp">❤️ ' + S.hp + '/' + S.maxHp +
      ' <span id="hpbar"><span id="hpfill" style="display:block;width:' + pct + '%"></span></span></span>' +
    '<span class="pill gold">🪙 ' + S.gold + '</span>' +
    '<span class="pill floor">' + (S.act === 1 ? 'Act I' : 'Act II') +
      (S.floor ? ' · Floor ' + S.floor + '/10' : '') + '</span>' +
    '<span class="relicrow">' + S.relics.map((r) =>
      '<span title="' + esc(RELICS[r].name + ' — ' + RELICS[r].text) + '">' + RELICS[r].icon + '</span>').join('') + '</span>' +
    '<span style="margin-left:auto"></span>' +
    '<button class="topbtn" onclick="showDeck()">🃏 Deck (' + S.deck.length + ')</button>' +
    '<button class="topbtn" onclick="toggleMute()">' + (muted ? '🔇' : '🔊') + '</button>';
}
function render() {
  if (typeof document === 'undefined') return;
  renderTop();
  const el = $screen();
  if (!S || S.screen === 'title') el.innerHTML = titleHTML();
  else if (S.screen === 'map') el.innerHTML = mapHTML();
  else if (S.screen === 'combat') el.innerHTML = combatHTML();
  else if (S.screen === 'reward') el.innerHTML = rewardHTML();
  else if (S.screen === 'rest') el.innerHTML = restHTML();
  else if (S.screen === 'shop') el.innerHTML = shopHTML();
  else if (S.screen === 'event') el.innerHTML = eventHTML();
  else if (S.screen === 'end') el.innerHTML = endHTML();
  flushFloaters();
}
function toggleMute() { muted = !muted; render(); }

function titleHTML() {
  const seed = S ? S.seed : 20261213;
  return '<div class="titlewrap">' +
    '<div class="biglogo">STACK <span class="amp">&amp;</span><br><span class="snack">SNACK</span> 🍔</div>' +
    '<div class="hook">Feed the dungeon <em>before it eats you!</em></div>' +
    '<div class="subhook">You are the dungeon’s new chef. Every monster is hungry, ' +
    'your deck is the menu, and at <b>5 Flavor</b> the pot explodes. Draft a card after every fight. Serve the boss last.</div>' +
    '<div class="herocards">' +
      cardHTML('wedding') + cardHTML('seasoning') + cardHTML('burger') +
    '</div>' +
    '<div class="playrow">' +
      '<button class="bigplay" onclick="startFromTitle()">▶ START COOKING</button>' +
      '<label class="seedbox">Seed <input id="seedin" type="number" value="' + seed + '"></label>' +
    '</div>' +
    '<div class="how3">' +
      '<div><b>🃏 1. Play dish-cards</b>3 Energy, draw 5. Click a card, then click its target. Red badges show exactly what each foe will do.</div>' +
      '<div><b>💥 2. Build Flavor</b>Every card played = +1 Flavor. At 5, BOOM: 10 damage to every foe. Seasoning cards speed it up.</div>' +
      '<div><b>🗺️ 3. Climb &amp; draft</b>Pick your path: fights, elites, shops, rests, events. Draft 1 of 3 cards after each win. Two acts, two bosses.</div>' +
    '</div>' +
    '<div class="chips"><span>36 cards</span><span>12 relics</span><span>Branching map</span>' +
    '<span>Seeded runs</span><span>Keys 1–9 · E end turn</span></div></div>';
}
function startFromTitle() {
  const input = document.getElementById('seedin');
  let seed = input ? parseInt(input.value, 10) : NaN;
  if (!Number.isFinite(seed)) seed = Math.floor(Math.random() * 999999);
  newRun(seed);
  S.screen = 'map';
  S.log = '🗺️ Pick a glowing FIGHT to begin. Same seed = same dungeon.';
  sfx('play');
  render();
}

function mapHTML() {
  const open = openNodes();
  const isOpen = (n) => open.includes(n);
  const rows = S.map.rows.slice().reverse();
  let html = '<div class="panel"><h1>' +
    (S.act === 1 ? '🗺️ Act I — The Hungry Halls' : '🗺️ Act II — The Deep Pantry') + '</h1>' +
    '<div class="lede">' + esc(S.log || 'Choose the next course. Gold-ringed stops are open to you.') + '</div>';
  /* boss row, with dashed route lines behind the nodes */
  const boss = S.map.boss;
  const colX = [16.7, 50, 83.3];
  const rowY = (r) => ((S.map.rows.length - r) + 0.5) / (S.map.rows.length + 1) * 100;
  let lines = '';
  for (const row of S.map.rows) {
    for (const n of row) {
      const targets = n.row === S.map.rows.length - 1
        ? [{ col: 1, y: rowY(S.map.rows.length) }]
        : n.next.map((c) => ({ col: c, y: rowY(n.row + 1) }));
      for (const t of targets) {
        const hot = S.pos.row === n.row && S.pos.col === n.col;
        lines += '<line x1="' + colX[n.col] + '" y1="' + rowY(n.row) +
          '" x2="' + colX[t.col] + '" y2="' + t.y + '" stroke="' +
          (hot ? '#fb8500' : '#c9b896') + '" stroke-width="' + (hot ? 1.1 : 0.55) +
          '" stroke-dasharray="1.6 1.2" stroke-linecap="round"/>';
      }
    }
  }
  html += '<div class="mapwrap"><svg class="mapsvg" viewBox="0 0 100 100" ' +
    'preserveAspectRatio="none">' + lines + '</svg><div class="maprow">' +
    nodeHTML(boss, isOpen(boss)) + '</div>';
  for (const row of rows) {
    html += '<div class="maprow">' + row.map((n) => nodeHTML(n, isOpen(n))).join('') + '</div>';
  }
  html += '</div><div class="lede" style="font-size:17px;opacity:.8">' +
    '⚔️ Fight · 💀 Elite (relic!) · 🔥 Rest · 🛒 Shop · ❓ Event · 🎁 Treasure · 👑 Boss · seed ' + S.seed + '</div></div>';
  return html;
}
function nodeHTML(n, open) {
  const meta = NODE_META[n.type];
  const here = S.pos.row === n.row && S.pos.col === n.col;
  const cls = 'node' + (n.type === 'boss' ? ' boss' : '') +
    (here ? ' here' : open ? ' open' : n.done ? ' done' : ' locked');
  const label = here ? 'YOU' : n.done ? '✓ ' + meta.label : meta.label;
  return '<div class="' + cls + '"' +
    (open ? ' onclick="enterNodeByPos(' + n.row + ',' + n.col + ')"' : '') + '>' +
    '<div class="nicon">' + (here ? '🧑‍🍳' : meta.icon) + '</div>' +
    '<div class="nlabel">' + label + '</div></div>';
}
function enterNodeByPos(row, col) {
  const node = row >= S.map.rows.length ? S.map.boss : S.map.rows[row][col];
  if (!openNodes().includes(node)) return;
  sfx('play');
  enterNode(node);
}

function statusPills(foe) {
  const bits = [];
  if (foe.block > 0) bits.push('<span class="status good">🛡️ Block ' + foe.block + '</span>');
  if (foe.spicy > 0) bits.push('<span class="status bad">🌶️ Spicy ' + foe.spicy + ' (takes +50%)</span>');
  if (foe.chill > 0) bits.push('<span class="status good">❄️ Chill ' + foe.chill + ' (deals −25%)</span>');
  if (foe.sour > 0) bits.push('<span class="status bad">🍋 Sour ' + foe.sour + '</span>');
  if (foe.might > 0) bits.push('<span class="status bad">💪 Might +' + foe.might + '</span>');
  return bits.join('');
}
function combatHTML() {
  const selCard = selected >= 0 ? CARDS[C.hand[selected].key] : null;
  const selFx = selected >= 0
    ? (C.hand[selected].up ? upgradedFx(selCard) : selCard.fx) : null;
  const incoming = incomingTotal();
  const afterBlock = Math.max(0, incoming - C.block);
  let html = '<div class="arena">';
  /* player */
  html += '<div class="fighter" data-player><div class="face">🧑‍🍳</div>' +
    '<div class="fname">You, the Chef</div>' +
    '<div class="hpwrap"><div class="hpfill2 me" style="width:' +
      Math.max(0, 100 * S.hp / S.maxHp) + '%"></div>' +
      '<div class="hptext">❤️ ' + S.hp + ' / ' + S.maxHp + '</div></div>' +
    '<div class="statusrow">' +
      (C.block > 0 ? '<span class="blockbadge">🛡️ Block ' + C.block + '</span>' : '') +
      (C.might > 0 ? '<span class="status good">💪 Might +' + C.might + '</span>' : '') +
      (C.weak > 0 ? '<span class="status bad">🌀 Weak −25%</span>' : '') +
    '</div>' +
    (S.sauces.length ? '<div style="font-weight:900;margin-top:6px">Sauces (click to use)</div>' +
      '<div class="sauces" style="justify-content:center;margin-top:5px">' +
      S.sauces.map((k, i) => '<button class="sauce" title="' +
        esc(SAUCES[k].name + ' — ' + SAUCES[k].text) +
        '" onclick="useSauce(' + i + ')">' + SAUCES[k].icon + '</button>').join('') + '</div>' : '') +
    '</div>';
  /* foes */
  html += '<div class="foes">';
  C.foes.forEach((foe, i) => {
    if (foe.hp <= 0) {
      html += '<div class="foe" style="opacity:.4"><div class="face">🍽️</div>' +
        '<div class="fname">' + esc(foe.name) + '</div><div style="font-weight:900">SERVED!</div></div>';
      return;
    }
    const targetable = selCard && selCard.type === 'atk' && !selFx.all;
    let lethal = '';
    if (targetable && selFx.dmg) {
      let d = selFx.dmg + C.might;
      if (C.weak > 0) d = Math.floor(d * 0.75);
      if (foe.spicy > 0) d = Math.floor(d * 1.5);
      if (d * (selFx.hits || 1) >= foe.hp + foe.block) lethal = '<div class="lethal">💀 LETHAL!</div>';
    }
    const intentCls = foe.intent.kind === 'atk' ? ''
      : foe.intent.kind === 'buff' ? ' buff' : foe.intent.kind === 'def' ? ' def' : ' debuff';
    html += '<div class="foe' + (targetable ? ' targetable' : '') + '" data-foe="' + i + '"' +
      (targetable ? ' onclick="playCard(' + selected + ',' + i + ')"' : '') + '>' +
      '<div class="intent' + intentCls + '">' + intentText(foe) + '</div>' + lethal +
      '<div class="face">' + foe.icon + '</div>' +
      '<div class="fname">' + esc(foe.name) + '</div>' +
      '<div class="hpwrap"><div class="hpfill2" style="width:' +
        Math.max(0, 100 * foe.hp / foe.maxHp) + '%"></div>' +
        '<div class="hptext">❤️ ' + foe.hp + ' / ' + foe.maxHp + '</div></div>' +
      '<div class="statusrow">' + statusPills(foe) + '</div></div>';
  });
  html += '</div></div>';
  /* combat bar */
  const orbs = [0, 1, 2].map((i) =>
    '<span class="orb' + (i < C.energy ? ' on' : '') + '">★</span>').join('');
  const boom = hasRelic('bigPot') ? 14 : 10;
  html += '<div class="combatbar">' +
    '<span class="energy">' + orbs + ' ' + C.energy + ' Energy</span>' +
    '<span class="flavor">💥 Flavor ' + '●'.repeat(C.flavor) + '○'.repeat(Math.max(0, 5 - C.flavor)) +
      ' ' + C.flavor + '/5' + (C.flavor === 4 ? ' — 1 more card = BOOM ' + boom + '!' : '') + '</span>' +
    '<span class="incoming' + (afterBlock === 0 ? ' safe' : '') + '">' +
      (incoming === 0 ? '✅ No damage incoming'
        : '⚠️ Incoming ' + incoming + ' · Block ' + C.block +
          (afterBlock > 0 ? ' · lose ' + afterBlock + ' HP' : ' · fully blocked!')) + '</span>' +
    '<span class="piles">🃏 Draw ' + C.draw.length + ' · Discard ' + C.discard.length +
      ' · Turn ' + C.turn + '</span>' +
    '<button class="endturn" onclick="endTurn()">END TURN ⏭️ (E)</button></div>';
  html += '<div class="logline">' + esc(C.log || '') +
    (selCard ? ' <span style="color:var(--red)">— now click a glowing foe!</span>' : '') + '</div>';
  /* hand */
  html += '<div class="hand">';
  C.hand.forEach((inst, i) => {
    const card = CARDS[inst.key];
    html += cardHTML(inst, {
      cls: (i === selected ? ' selected' : '') + (card.cost > C.energy ? ' cant' : ''),
      onclick: 'clickHand(' + i + ')',
    });
  });
  if (!C.hand.length) html += '<div style="font-size:22px;font-weight:900;padding:30px">Hand empty — END TURN ⏭️</div>';
  html += '</div>';
  return html;
}
function clickHand(i) {
  if (!C || C.busy) return;
  if (selected === i) { selected = -1; render(); return; }
  const card = CARDS[C.hand[i].key];
  const fx = C.hand[i].up ? upgradedFx(card) : card.fx;
  if (card.type === 'atk' && !fx.all && aliveFoes().length > 1) {
    selected = i; sfx('play'); render(); return;
  }
  const target = card.type === 'atk' && !fx.all ? C.foes.indexOf(aliveFoes()[0]) : null;
  playCard(i, target);
}

function rewardHTML() {
  const r = S.reward;
  let html = '<div class="panel"><h1>' + r.title + '</h1>';
  for (const line of r.lines) html += '<div class="rewardline">' + line + '</div>';
  if (r.cards && r.cards.length) {
    html += '<div class="lede" style="margin-top:16px"><b>🃏 Draft a card — pick 1</b> (or skip to keep your deck lean)</div>' +
      '<div class="pickrow">' + r.cards.map((key) =>
        cardHTML(key, { onclick: "takeRewardCard('" + key + "')" })).join('') + '</div>' +
      '<button class="ghostbtn" onclick="takeRewardCard(null)">Skip the card &amp; climb on 🗺️</button>';
  } else {
    html += '<button class="bigbtn" onclick="takeRewardCard(null)">Climb on 🗺️</button>';
  }
  return html + '</div>';
}
function restHTML() {
  const heal = Math.round(S.maxHp * 0.3);
  return '<div class="panel"><h1>🔥 Campfire Kitchen</h1>' +
    '<div class="lede">A quiet corner. The soup simmers. Pick one:</div>' +
    '<button class="choicebtn" onclick="restHeal()">🍲 <b>Rest &amp; eat</b> — heal ' + heal + ' HP (now ' + S.hp + '/' + S.maxHp + ')</button>' +
    '<button class="choicebtn" onclick="restUpgrade()">⭐ <b>Sharpen the menu</b> — upgrade a card (bigger numbers)</button>' +
    '<button class="choicebtn" onclick="restRemove()">🗑️ <b>Toss a card</b> — remove one card from your deck forever</button></div>';
}
function shopHTML() {
  const shop = S.shop;
  let html = '<div class="panel"><h1>🛒 The Crab Merchant</h1>' +
    '<div class="lede">“Fresh cards! Shiny relics! No refunds!” &nbsp; You have <b>🪙 ' + S.gold + '</b>.</div>' +
    '<div class="shopgrid">';
  shop.cards.forEach((item, i) => {
    html += '<div class="shopitem">' + cardHTML(item.key) +
      '<br><button class="price" ' + (item.sold || S.gold < item.cost ? 'disabled' : '') +
      ' onclick="shopBuyCard(' + i + ')">' + (item.sold ? 'SOLD ✓' : '🪙 ' + item.cost + ' — Buy') + '</button></div>';
  });
  html += '</div><div class="shopgrid">';
  if (shop.relic) {
    const r = RELICS[shop.relic.key];
    html += '<div class="shopitem"><div style="font-size:64px">' + r.icon + '</div>' +
      '<div style="font-size:21px;font-weight:900">' + esc(r.name) + '</div>' +
      '<div style="font-weight:700;max-width:240px">' + esc(r.text) + '</div>' +
      '<button class="price" ' + (shop.relic.sold || S.gold < shop.relic.cost ? 'disabled' : '') +
      ' onclick="shopBuyRelic()">' + (shop.relic.sold ? 'SOLD ✓' : '🪙 ' + shop.relic.cost + ' — Buy relic') + '</button></div>';
  }
  const sauce = SAUCES[shop.sauce.key];
  html += '<div class="shopitem"><div style="font-size:64px">' + sauce.icon + '</div>' +
    '<div style="font-size:21px;font-weight:900">' + esc(sauce.name) + '</div>' +
    '<div style="font-weight:700;max-width:240px">' + esc(sauce.text) + ' (' + S.sauces.length + '/3 carried)</div>' +
    '<button class="price" ' + (shop.sauce.sold || S.gold < shop.sauce.cost || S.sauces.length >= 3 ? 'disabled' : '') +
    ' onclick="shopBuySauce()">' + (shop.sauce.sold ? 'SOLD ✓' : '🪙 ' + shop.sauce.cost + ' — Buy sauce') + '</button></div>';
  html += '<div class="shopitem"><div style="font-size:64px">🦀</div>' +
    '<div style="font-size:21px;font-weight:900">Card Removal</div>' +
    '<div style="font-weight:700;max-width:240px">The crab eats one card from your deck. Forever.</div>' +
    '<button class="price" ' + (shop.removed || S.gold < shop.removeCost ? 'disabled' : '') +
    ' onclick="shopRemove()">' + (shop.removed ? 'DONE ✓' : '🪙 ' + shop.removeCost + ' — Remove a card') + '</button></div>';
  html += '</div><button class="bigbtn" onclick="backToMap()">Leave the shop 🗺️</button></div>';
  return html;
}
function eventHTML() {
  const ev = S.event;
  return '<div class="panel"><div style="font-size:84px;text-align:center">' + ev.icon + '</div>' +
    '<h1>' + esc(ev.title) + '</h1><div class="lede">' + esc(ev.body) + '</div>' +
    ev.choices.map((c) =>
      '<button class="choicebtn" onclick="eventChoice(\'' + c.fx + '\')">' + esc(c.label) + '</button>').join('') +
    '</div>';
}
function endHTML() {
  const score = S.stats.floors * 100 + S.stats.kills * 25 + S.stats.elites * 150 +
    S.stats.booms * 20 + (S.won ? 1000 : 0) + Math.max(0, S.hp) * 2;
  return '<div class="panel" style="text-align:center">' +
    '<div style="font-size:96px">' + (S.won ? '🏆' : '🍽️') + '</div>' +
    '<h1>' + (S.won ? 'DINNER IS SERVED!' : 'YOU GOT EATEN') + '</h1>' +
    '<div class="lede">' + (S.won
      ? 'The Devourer burps, pays the bill, and leaves a five-star review. The dungeon is fed. You win!'
      : 'The dungeon licks the plate clean. Somewhere, a new chef is already sharpening knives…') + '</div>' +
    '<div class="endstats">' +
      '<div><b>' + score + '</b>Score</div>' +
      '<div><b>' + S.stats.floors + '</b>Floors</div>' +
      '<div><b>' + S.stats.kills + '</b>Foes served</div>' +
      '<div><b>' + S.stats.elites + '</b>Elites</div>' +
      '<div><b>' + S.stats.booms + '</b>Flavor BOOMs</div>' +
      '<div><b>' + S.deck.length + '</b>Cards in deck</div>' +
      '<div><b>' + S.relics.length + '</b>Relics</div>' +
    '</div>' +
    '<div class="lede" style="margin-top:14px">Seed ' + S.seed + ' · reached Act ' + S.act + ', floor ' + S.floor + '</div>' +
    '<button class="bigbtn" onclick="location.reload()">🍔 Cook again</button></div>';
}

/* ---------------- deck overlay ---------------- */
let deckPickCb = null;
function showDeck() {
  deckPickCb = null;
  $overlay().innerHTML = '<div class="overlay" onclick="if(event.target===this)hideOverlay()">' +
    '<div class="panel"><h1>🃏 Your Deck (' + S.deck.length + ')</h1>' +
    '<div class="deckgrid">' + S.deck.map((inst) => cardHTML(inst)).join('') + '</div>' +
    '<button class="bigbtn" onclick="hideOverlay()">Close</button></div></div>';
}
function showDeckPicker(title, cb, pool) {
  deckPickCb = cb;
  const cards = pool || S.deck;
  $overlay().innerHTML = '<div class="overlay"><div class="panel"><h1>' + title + '</h1>' +
    '<div class="deckgrid">' + cards.map((inst) =>
      cardHTML(inst, { onclick: 'deckPicked(' + inst.uid + ')' })).join('') + '</div>' +
    '<button class="ghostbtn" onclick="hideOverlay()">Cancel</button></div></div>';
}
function deckPicked(uidPicked) {
  const inst = S.deck.find((d) => d.uid === uidPicked);
  const cb = deckPickCb; deckPickCb = null;
  if (inst && cb) cb(inst);
}
function hideOverlay() { $overlay().innerHTML = ''; deckPickCb = null; }

/* ---------------- keyboard ---------------- */
if (typeof document !== 'undefined') {
  document.addEventListener('keydown', (e) => {
    if (!S) return;
    if (e.key === 'Escape') { selected = -1; hideOverlay(); render(); }
    if ((e.key === 'e' || e.key === 'E') && S.screen === 'combat') endTurn();
    if ((e.key === 'd' || e.key === 'D') && S.screen !== 'title') showDeck();
    if ((e.key === 'm' || e.key === 'M')) toggleMute();
    const n = parseInt(e.key, 10);
    if (n >= 1 && n <= 9 && S.screen === 'combat' && C && C.hand[n - 1]) clickHand(n - 1);
  });
}

/* ---------------- headless bot (balance / no-soft-lock check) ----------------
   ?autotest=1 plays 8 seeded full runs with a greedy chef bot and
   prints the result. Synchronous: foe turns resolve instantly. */
let SYNC = false;
function botPlayCombat() {
  let guard = 0;
  while (C && aliveFoes().length && S.hp > 0 && guard++ < 400) {
    let acted = true;
    let inner = 0;
    while (acted && C && aliveFoes().length && inner++ < 60) {
      acted = false;
      /* play the most expensive affordable card first; attacks target
         the weakest foe, block when a big hit is coming */
      const order = C.hand.map((inst, i) => ({ inst, i }))
        .filter(({ inst }) => CARDS[inst.key].cost <= C.energy)
        .sort((a, b) => CARDS[b.inst.key].cost - CARDS[a.inst.key].cost);
      for (const { inst, i } of order) {
        const card = CARDS[inst.key];
        const fx = inst.up ? upgradedFx(card) : card.fx;
        const incoming = incomingTotal();
        if (card.type === 'skl' && fx.block && incoming <= C.block && !fx.draw && !fx.heal) continue;
        if (fx.heal && S.hp > S.maxHp - 6 && !fx.block) continue;
        let target = null;
        if (card.type === 'atk' && !fx.all) {
          const weakest = aliveFoes().slice().sort((a, b) => a.hp - b.hp)[0];
          target = C.foes.indexOf(weakest);
        }
        playCard(i, target);
        acted = true;
        break;
      }
    }
    if (C && aliveFoes().length && S.hp > 0) endTurn();
  }
}
function botRun(seed) {
  SYNC = true;
  newRun(seed);
  S.screen = 'map';
  let guard = 0;
  while (!S.over && guard++ < 600) {
    if (S.screen === 'map') {
      const open = openNodes();
      if (!open.length) break;
      let node;
      const rest = open.find((n) => n.type === 'rest');
      if (rest && S.hp < S.maxHp * 0.45) node = rest;
      else node = open.slice().sort((a, b) =>
        ({ boss: 0, elite: 3, fight: 1, treasure: 2, event: 4, shop: 5, rest: 6 }[a.type] -
         { boss: 0, elite: 3, fight: 1, treasure: 2, event: 4, shop: 5, rest: 6 }[b.type]))[0];
      enterNode(node);
    } else if (S.screen === 'combat') botPlayCombat();
    else if (S.screen === 'reward') takeRewardCard(S.reward.cards ? S.reward.cards[0] : null);
    else if (S.screen === 'rest') {
      if (S.hp < S.maxHp * 0.55) restHeal();
      else {
        const pool = S.deck.filter((d) => !d.up && CARDS[d.key].rare !== 'curse');
        if (pool.length) { pool[0].up = true; backToMap(); } else restHeal();
      }
    } else if (S.screen === 'shop') {
      const item = S.shop.cards.find((c) => !c.sold && S.gold >= c.cost);
      if (item) { S.gold -= item.cost; item.sold = true; S.deck.push(mkCard(item.key)); }
      backToMap();
    } else if (S.screen === 'event') {
      eventChoice(S.event.choices[S.event.choices.length - 1].fx);
    } else break;
  }
  SYNC = false;
  return { seed, won: S.won, over: S.over, act: S.act, floor: S.floor,
    hp: S.hp, kills: S.stats.kills, booms: S.stats.booms, deck: S.deck.length,
    screen: S.screen };
}
function runAutotest() {
  SYNC = true;
  const results = [];
  for (let i = 0; i < 8; i++) results.push(botRun(1000 + i * 777));
  SYNC = false;
  const wins = results.filter((r) => r.won).length;
  const stuck = results.filter((r) => !r.over).length;
  const summary = 'AUTOTEST wins=' + wins + '/8 stuck=' + stuck + ' ' +
    results.map((r) => 'seed' + r.seed + ':' + (r.won ? 'WIN' : 'died@a' + r.act + 'f' + r.floor) +
      '(k' + r.kills + ',boom' + r.booms + ',deck' + r.deck + ')').join(' ');
  if (typeof document !== 'undefined') {
    document.body.innerHTML = '<pre id="autotest" style="font-size:20px;padding:30px">' +
      esc(summary) + '</pre>';
  }
  return summary;
}

/* ---------------- staged screenshot scenes (?shot=...) ---------------- */
function stageShot(kind) {
  newRun(20261213);
  S.gold = 137; S.hp = 54;
  gainRelic('ladleGold'); gainRelic('ovenMitt'); gainRelic('tipJar');
  S.sauces = ['ketchup', 'mustard'];
  if (kind === 'title') { S.screen = 'title'; render(); return; }
  if (kind === 'map') {
    /* pretend we climbed 3 floors */
    let node = S.map.rows[0][1];
    for (let r = 0; r < 3; r++) {
      node.done = true; S.pos = { row: node.row, col: node.col }; S.floor = r + 1;
      const nexts = openNodes();
      node = nexts[Math.min(1, nexts.length - 1)];
    }
    S.screen = 'map';
    S.log = '🗺️ Floor 4 — pick the next course. Gold-ringed stops are open.';
    render(); return;
  }
  if (kind === 'combat' || kind === 'reward') {
    S.deck.push(mkCard('seasoning'), mkCard('burger'), mkCard('apron'), mkCard('flambe'));
    S.pos = { row: 3, col: 1 }; S.floor = 4;
    startCombat(false, false);
    /* stage a readable mid-fight: 2 foes, flavor 4/5, big hand */
    C.foes = [makeFoe('ogre', 1), makeFoe('ghost', 1)];
    C.foes[0].hp = 41; C.foes[0].spicy = 2;
    C.foes[1].hp = 19;
    C.foes[0].intent = { kind: 'atk', dmg: 12 };
    C.foes[1].intent = { kind: 'atk', dmg: 4, hits: 2 };
    C.flavor = 4; C.block = 8; C.energy = 3; C.turn = 3;
    C.hand = [mkCard('burger'), mkCard('seasoning'), mkCard('apron'), mkCard('pepper'), mkCard('mise')];
    C.log = '💥 Flavor 4/5 — one more card and the pot EXPLODES for 10 to ALL foes!';
    if (kind === 'reward') {
      C = null;
      S.reward = { title: '💀 Elite vanquished!',
        lines: ['You earned <b>48 gold</b>.',
          'Relic found: 🍲 <b>Big Pot</b> — Flavor BOOM deals 14 instead of 10.'],
        cards: ['wedding', 'flambe', 'michelin'] };
      S.screen = 'reward';
    }
    render(); return;
  }
  if (kind === 'shop') { genShop(); S.screen = 'shop'; render(); return; }
  if (kind === 'rest') { S.screen = 'rest'; render(); return; }
  if (kind === 'event') { S.event = EVENTS[0]; S.screen = 'event'; render(); return; }
  if (kind === 'end') {
    S.stats = { kills: 23, elites: 4, booms: 31, cards: 210, floors: 20 };
    S.act = 2; S.floor = 10; gameOver(true); return;
  }
  S.screen = 'map'; render();
}

/* ---------------- boot ---------------- */
if (typeof document !== 'undefined') {
  const params = new URLSearchParams(location.search);
  if (params.has('autotest')) runAutotest();
  else if (params.has('shot')) stageShot(params.get('shot'));
  else {
    S = { screen: 'title', seed: params.has('seed')
      ? parseInt(params.get('seed'), 10) || 20261213 : 20261213 };
    render();
  }
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { CARDS, RELICS, FOES, newRun, botRun, runAutotest,
    getState: () => S, getCombat: () => C };
}
