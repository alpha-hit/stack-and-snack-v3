// Stack & Snack — Feed the dungeon before it eats you!
//
// A roguelike deckbuilder where you are the dungeon's new chef:
// every monster is hungry, your deck is the menu, and every card
// you play adds 1 Flavor — at 5 Flavor the pot explodes for
// damage to every foe. Draft 1 of 3 cards after each fight,
// climb a branching map through two acts, and serve both bosses.
//
// The game is a static page under game/ (plain HTML/CSS/JS, no
// build step, no network, no external assets). Running this file
// validates the hand-in, copies game/ and screenshots/ into the
// output directory, and writes dossier.json describing the entry.
//
//   Play it:      node serve.ts   (then open the printed URL)
//   Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//   Balance bot:  open game/index.html?autotest=1 (8 seeded runs)

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const title = 'Stack & Snack';
const tagline = 'Feed the dungeon before it eats you!';

function listFiles(dir: string, prefix = ''): { path: string; bytes: number }[] {
  const found: { path: string; bytes: number }[] = [];
  for (const name of readdirSync(dir).sort()) {
    if (name.startsWith('.')) continue;
    const full = join(dir, name);
    const rel = prefix ? `${prefix}/${name}` : name;
    if (statSync(full).isDirectory()) found.push(...listFiles(full, rel));
    else found.push({ path: rel, bytes: statSync(full).size });
  }
  return found;
}

console.log(`${title}: ${tagline}`);
console.log(`${title}: preparing hand-in in ${out}`);

const problems: string[] = [];
for (const needed of ['game/index.html', 'game/game.js', 'README.md', 'LICENSE']) {
  if (!existsSync(join(here, needed))) problems.push(`${needed} is missing.`);
}

const shotsDir = join(here, 'screenshots');
const shots = existsSync(shotsDir)
  ? readdirSync(shotsDir).filter((n) => /\.(png|jpe?g)$/i.test(n)).sort()
  : [];
if (shots.length < 3) problems.push(`Judging needs at least 3 screenshots, found ${shots.length}.`);
if (shots.length > 4) problems.push(`Judging accepts at most 4 screenshots, found ${shots.length}.`);
for (const wanted of ['1-title', '2-map', '3-combat', '4-reward']) {
  if (!shots.some((n) => n.startsWith(wanted))) problems.push(`Missing the ${wanted} screenshot scene.`);
}

/* Count the real content straight from the shipped game code so the
   dossier can never drift from what players actually get. */
const gameJs = existsSync(join(here, 'game/game.js'))
  ? readFileSync(join(here, 'game/game.js'), 'utf8') : '';
const count = (re: RegExp): number => (gameJs.match(re) ?? []).length;
const cardCount = count(/rare: '(starter|common|uncommon|rare)'/g);
if (cardCount < 30) problems.push(`Deckbuilder needs 30+ cards, found ${cardCount}.`);
if (!gameJs.includes('FLAVOR EXPLOSION')) problems.push('Signature Flavor mechanic missing.');

if (problems.length > 0) {
  for (const problem of problems) console.error(`${title} hand-in refused: ${problem}`);
  process.exitCode = 1;
} else {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

  const dossier = {
    title,
    tagline,
    kind: 'browser-game',
    genre: 'roguelike deckbuilder',
    entry: 'game/index.html',
    screenshots: shots.map((n) => `screenshots/${n}`),
    controls: 'Mouse: click a card, then click its glowing target. ' +
      'Keys 1-9 play/select a card, E end turn, D view deck, M mute, Esc cancel.',
    howToPlay: [
      'You are the dungeon chef. Red badges above each foe show exactly what it will do next; the combat bar totals incoming damage against your Block.',
      'FLAVOR: every card you play adds 1 Flavor. At 5 Flavor the pot EXPLODES for 10 damage to EVERY foe. Seasoning cards and powers charge it faster.',
      '3 Energy and 5 cards a turn. Attacks, Block, Spicy (+50% taken), Chill (-25% dealt), Sour (poison ticks), Might and powers.',
      'Climb the branching map: fights, elites (relic reward), rests, shops, events, treasure, and a boss per act. Two acts.',
      'Draft 1 of 3 cards after every win, buy cards/relics/sauces, pay the crab to eat cards out of your deck, upgrade at rests.',
      'Seeded runs: same seed, same dungeon. Win/lose screens tally floors, foes served, elites, Flavor BOOMs and score.',
    ],
    acts: 2,
    floorsPerAct: 10,
    cards: cardCount,
    relics: 12,
    sauces: 3,
    enemies: 11,
    events: 5,
    playtest: 'Built-in ?autotest=1 greedy bot plays 8 seeded full runs headlessly ' +
      '(wins some, dies some, never soft-locks); a 40-seed sweep also terminated every run.',
    deterministic: true,
    network: false,
    externalAssets: false,
    files: listFiles(join(out, 'game'), 'game'),
  };
  writeFileSync(join(out, 'dossier.json'), JSON.stringify(dossier, null, 2) + '\n');
  console.log(`${title}: ${cardCount} cards, ${dossier.relics} relics, ${dossier.acts} acts, ` +
    `${shots.length} screenshots, ${dossier.files.length} game files -> ${out}`);
  console.log(`${title}: open game/index.html in a desktop browser to play.`);
}
