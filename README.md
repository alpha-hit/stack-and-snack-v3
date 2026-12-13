# stack-and-snack-v3

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/alpha-hit/stack-and-snack-v3/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/alpha-hit/stack-and-snack-v3/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

# 🍔 Stack & Snack — Feed the dungeon before it eats you!

You are the dungeon's new chef. Every monster is hungry, your deck is the
menu, and **every card you play adds 1 Flavor — at 5 Flavor the pot
EXPLODES for 10 damage to every foe.** Draft a card after every fight,
climb the branching map through two acts, and serve both bosses their
last meal.

A complete roguelike deckbuilder in one static page: no build step, no
network, no external assets.

## How to play

- **Combat:** 3 Energy, draw 5 cards a turn. Click a card, then click its
  glowing target. Red badges above each foe show exactly what it will do
  next, and the combat bar totals it plainly: *"Incoming 20 · Block 8 ·
  lose 12 HP"* — every Block decision is informed, never a guess.
- **💥 Flavor:** the signature mechanic. Every card played = +1 Flavor.
  At 5, BOOM: 10 damage to ALL foes (overflow carries). Seasoning cards,
  Slow Cooker powers and the Big Pot relic build whole decks around
  exploding the pot every turn.
- **Statuses:** 🌶️ Spicy (foe takes +50%), ❄️ Chill (foe deals −25%),
  🍋 Sour (poison ticks), 💪 Might (+damage per hit), Block, Weak, Exhaust.
- **The climb:** a branching map per act — ⚔️ fights, 💀 elites (relic
  reward), 🔥 rests (heal / upgrade / toss a card), 🛒 the Crab Merchant
  (cards, relics, sauces, card removal), ❓ events, 🎁 treasure, and a
  👑 boss crowning each act: The Head Chef, then The Devourer.
- **Build your deck:** draft 1 of 3 cards after every win (36 cards:
  attacks, skills, powers), collect 12 rule-bending relics, carry up to
  3 sauces (potions), upgrade cards to ⭐ versions, thin your deck.
- **Seeded runs:** same seed, same dungeon, same drafts. Win/lose screens
  tally floors, foes served, elites, Flavor BOOMs and score.
- **Juice:** damage floaters, screen shake, Flavor-explosion flash,
  hover-lift cards, LETHAL tags, synthesized WebAudio (no audio files).

Controls: **click a card, then click its target** · **1–9** play/select a
card · **E** end turn · **D** view deck · **M** mute · **Esc** cancel.

## Screenshots

![Title screen](screenshots/1-title.jpg)
![Branching map: gold-ringed stops are open](screenshots/2-map.jpg)
![Combat: Flavor 4/5, incoming-damage readout, huge readable cards](screenshots/3-combat.jpg)
![Draft a card after an elite](screenshots/4-reward.jpg)

## Run it

```sh
node serve.ts
# then open http://localhost:8125/ in a desktop browser
```

No build step, no dependencies, no network: `game/` is plain HTML/CSS/JS.
`node main.ts` (with `MAKEFUN_OUTPUT_DIR` set) assembles the hand-in
bundle of game + screenshots + `dossier.json`. Add `?autotest=1` to the
URL to run the built-in playtest — a greedy chef bot plays 8 seeded full
runs headlessly and reports wins/deaths (no soft-locks: every run
terminates) — or `?shot=title|map|combat|reward|shop|rest|event|end`
for the staged screenshot scenes, or `?seed=12345` for a seeded run.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
