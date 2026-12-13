// ai.js — the enemy brain. For one foe it weighs every tile it can reach
// and every hero it could strike from there (expected damage, kill shots,
// counterattack risk, terrain safety, class habits) and returns the best
// plan. main.js animates the plan; nothing here mutates the state.

import { moveRange, forecast, inRange, terrainAt, dist } from './rules.js';

function scoreAttack(state, foe, hero, tile) {
  const ox = foe.x, oy = foe.y;
  foe.x = tile.x; foe.y = tile.y;
  const f = forecast(state, foe, hero);
  foe.x = ox; foe.y = oy;
  const expected = f.dmg * f.strikes * (f.hit / 100) * (1 + f.crit / 200);
  let score = expected * 10;
  if (f.dmg * f.strikes >= hero.hp) score += 260;              // finish them
  score += (1 - hero.hp / hero.maxhp) * 60;                    // hunt the wounded
  if (hero.cls === 'cleric' || hero.cls === 'mage') score += 35; // kill the soft, dangerous ones
  if (f.counter) {
    const taken = f.counter.dmg * f.counter.strikes * (f.counter.hit / 100);
    score -= taken * 7;
    if (f.counter.dmg * f.counter.strikes >= foe.hp) score -= 220; // suicide is bad
  }
  const t = terrainAt(state.map, tile.x, tile.y);
  score += t.def * 9 + t.avo * 0.5 + t.heal * 4;               // stand somewhere safe
  if (foe.ai === 'sniper') {
    const d = Math.abs(tile.x - hero.x) + Math.abs(tile.y - hero.y);
    if (d < 2) score -= 90;                                    // archers hate hugs
    score += d * 4;
  }
  if (foe.ai === 'boss') score += (1 - hero.hp / hero.maxhp) * 90;
  return score;
}

function bestHeal(state, foe, tiles) {
  let best = null;
  for (const tile of tiles) {
    for (const ally of state.units) {
      if (!ally.alive || ally.side !== 'foe' || ally === foe) continue;
      if (ally.hp >= ally.maxhp - 4) continue;
      const d = Math.abs(tile.x - ally.x) + Math.abs(tile.y - ally.y);
      if (d > 2) continue;
      const missing = ally.maxhp - ally.hp;
      const score = missing * 12 + (ally.boss ? 200 : 0) - tile.cost;
      if (!best || score > best.score) best = { score, tile, healTarget: ally };
    }
  }
  return best;
}

// Returns {tile, target} to move-and-strike, {tile, healTarget} to mend,
// or {tile} to advance / hold.
export function planEnemy(state, foe) {
  const tiles = [...moveRange(state, foe).values()];
  const heroes = state.units.filter((u) => u.alive && u.side === 'hero');
  if (!heroes.length) return { tile: tiles[0] };

  if (foe.ai === 'support') {
    const heal = bestHeal(state, foe, tiles);
    if (heal) return heal;
  }

  let best = null;
  for (const tile of tiles) {
    for (const hero of heroes) {
      if (!inRange(foe, state.map, hero.x, hero.y, tile.x, tile.y)) continue;
      const score = scoreAttack(state, foe, hero, tile) - tile.cost * 1.5;
      if (!best || score > best.score) best = { score, tile, target: hero };
    }
  }
  if (best && best.score > -40) return best;

  // No worthwhile strike: advance on the nearest (or weakest, for bosses)
  // hero, preferring safe ground; guards and snipers keep some distance.
  const quarry = foe.ai === 'boss'
    ? [...heroes].sort((a, b) => a.hp / a.maxhp - b.hp / b.maxhp)[0]
    : [...heroes].sort((a, b) => dist(foe, a) - dist(foe, b))[0];
  let bestTile = tiles[0], bestScore = -Infinity;
  for (const tile of tiles) {
    const d = Math.abs(tile.x - quarry.x) + Math.abs(tile.y - quarry.y);
    const t = terrainAt(state.map, tile.x, tile.y);
    let score = -d * 12 + t.def * 8 + t.avo * 0.4;
    if (foe.ai === 'sniper' && d < 3) score -= (3 - d) * 30;
    if (foe.ai === 'support') {
      const nearAlly = state.units.some((u) => u.alive && u.side === 'foe' && u !== foe &&
        Math.abs(tile.x - u.x) + Math.abs(tile.y - u.y) <= 3);
      if (nearAlly) score += 40;
    }
    if (score > bestScore) { bestScore = score; bestTile = tile; }
  }
  return { tile: bestTile };
}
