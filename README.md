# Sable Banner Tactics ⚑

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/u7an12138/tactics-game/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/u7an12138/tactics-game/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

Entered in [Make the best turn-based tactics game](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600) on make.fun.

A complete, original turn-based tactics game that plays offline in a desktop
browser from its own static files — no build step, no library, no network
request. Every tile, tree, banner and little painted soldier is drawn on
canvas from code, and every sound is synthesized with WebAudio.

Six named heroes carry one sable banner across the Ashen Vale: Bram the
Knight, Sylvi the Archer, Odessa the Pyromancer, Mira the Cleric, Fen the
Rogue, and Kael the Lancer who rides in during Mission II.

## How to play

Open `game/index.html` in a desktop browser, or serve it:

```sh
node serve.ts          # then open http://localhost:8080
```

| Action | Keys / mouse |
| --- | --- |
| Select a hero | Click them, or `Tab` to cycle ready heroes |
| Move | Click a blue tile (path preview follows the mouse) |
| Attack | Click a red enemy to see the **battle forecast**, click again to strike |
| Ability | `★` button, then click a target in the red reach |
| Undo a move | `↩ Undo` before acting |
| Danger zone | `D` — every tile some enemy can strike next turn |
| End turn | `E` or the gold button |
| Cursor | Arrow keys / `WASD`, `Enter` to confirm, `Esc` to cancel |
| Help / sound | `H` / `M` |

## What's in the Vale

- **6 campaign missions** with different objectives — rout the enemy, seize
  the bridge-fort, defend the bell-village for six turns, fell Warlord Vess,
  and face the Pale King — each with a briefing, a map preview, par turns,
  a 1–3 star grade, and a tactician's note.
- **Skirmish** (a random river battlefield) and **Endless Waves** (hold the
  shrine field as waves scale up) modes beside the campaign.
- **6 hero classes**, each with a signature ability on cooldown (Cleave,
  Piercing Volley, 3×3 Fireball, Mend, Venom Strike, Sable Charge) and a
  passive the forecast accounts for: shieldwall, high ground, kindling,
  dawn aura, backstab crits, lancer momentum.
- **9 enemy kinds with distinct AI** — raiders rush, ash bowmen and hexers
  keep their distance, cult acolytes mend their allies, wolves flank fast,
  and commanders hunt your weakest hero. The AI weighs expected damage,
  kill shots, counterattack risk and terrain safety for every tile.
- **Terrain that changes the maths**: pinewood (+2 defence, +20 avoid, costs
  2 to enter), hills (+1 range for archers), rivers and crags that block,
  bridges that choke, forts and villages that heal, ashfields where nobody
  can hide, shrines that restore 6 HP.
- **A real battle forecast** before every strike: damage, hit %, crit %,
  double strikes from speed, the counterattack, and a LETHAL marker.
- **Progression**: heroes gain XP, level up and keep their growth between
  missions (saved locally); spoils buy permanent company upgrades —
  whetstones, sable mail, road boots, ember tonics — in the victory shop.
- **Feel**: lunging melee, arcing arrows and fireballs, particles, floating
  damage, screen shake on crits, turn banners, a battle log that explains
  every miss, and a quiet lute arpeggio under the fighting.

## Entry layout (make.fun)

- `main.ts` — Node 22 program that hands the entry in: copies `game/` and
  `screenshots/` to `/output` and writes `dossier.json`
  (`MAKEFUN_OUTPUT_DIR=out node main.ts` to try it locally).
- `vendor/makefun-game.ts` — the kit library, copied unchanged.
- `game/` — the playable game (`index.html` + `src/*.js` ES modules:
  `data.js` numbers and missions, `rules.js` movement/forecast engine,
  `ai.js` enemy brain, `sprites.js` all art, `render.js` screens,
  `audio.js` synthesized sound, `main.js` state and input).
- `screenshots/` — 4 real renders of the game's own code, posed through
  `?shot=cover|battle|forecast|victory&seed=7` (see `shots.json`).
- `serve.ts` — tiny static server for local play.

MIT licensed. An original work: its own names, maps, art and sounds.
