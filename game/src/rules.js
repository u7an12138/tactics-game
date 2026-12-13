// rules.js — the tactics engine: unit creation, movement ranges over
// terrain costs, attack ranges, and the damage forecast both sides fight
// by. No drawing and no input here; ai.js and main.js call into this.

import { CLASSES, ENEMIES, TERRAIN, GRID_W, GRID_H } from './data.js';

let nextId = 1;
export const key = (x, y) => x + ',' + y;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const inGrid = (x, y) => x >= 0 && y >= 0 && x < GRID_W && y < GRID_H;
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function terrainAt(map, x, y) {
  if (!inGrid(x, y)) return TERRAIN['M'];
  return TERRAIN[map[y][x]] || TERRAIN['.'];
}
export function terrainChar(map, x, y) { return inGrid(x, y) ? map[y][x] : 'M'; }
export function unitAt(units, x, y) {
  return units.find((u) => u.alive && u.x === x && u.y === y) || null;
}

function baseUnit(fields) {
  return Object.assign({
    id: nextId++, alive: true, xp: 0, cd: 0, poison: 0,
    moved: false, acted: false, movedTiles: 0,
    px: 0, py: 0, flash: 0, lungeX: 0, lungeY: 0, bobSeed: Math.random() * 9,
  }, fields);
}

export function makeHero(def, x, y, upgrades, saved) {
  const c = CLASSES[def.cls];
  const level = saved?.level ?? def.level;
  const grown = level - 1;
  const maxhp = c.hp + grown * 3 + (upgrades.tonic || 0) * 4;
  return baseUnit({
    side: 'hero', heroId: def.id, name: def.name, cls: def.cls, title: c.title,
    x, y, level, xp: saved?.xp ?? 0,
    maxhp, hp: maxhp,
    atk: c.atk + grown + (upgrades.whet || 0),
    def: c.def + Math.floor(grown / 2) + (upgrades.mail || 0),
    spd: c.spd + Math.floor(grown / 2),
    mov: c.mov + (upgrades.boots || 0),
    range: c.range, color: c.color, cloak: c.cloak, weapon: c.weapon,
    ability: c.ability, passive: c.passive, blurb: c.blurb,
  });
}

export function makeEnemy(kind, x, y, bonus = 0) {
  const e = ENEMIES[kind];
  const maxhp = e.hp + bonus * 3;
  return baseUnit({
    side: 'foe', kind, name: e.title, cls: kind, title: e.title,
    x, y, level: 1 + bonus, maxhp, hp: maxhp,
    atk: e.atk + bonus, def: e.def + Math.floor(bonus / 2),
    spd: e.spd + Math.floor(bonus / 2), mov: e.mov,
    range: e.range, color: e.color, cloak: e.cloak, weapon: e.weapon,
    ai: e.ai, xpValue: e.xp, goldValue: e.gold,
    boss: e.ai === 'boss',
  });
}

// Effective attack range from a tile: hills extend ranged units by one.
export function rangeFrom(unit, map, x = unit.x, y = unit.y) {
  const bonus = unit.range[1] > 1 ? (terrainAt(map, x, y).range || 0) : 0;
  return [unit.range[0], unit.range[1] + bonus];
}

export function inRange(unit, map, tx, ty, fromX = unit.x, fromY = unit.y) {
  const d = Math.abs(tx - fromX) + Math.abs(ty - fromY);
  const [lo, hi] = rangeFrom(unit, map, fromX, fromY);
  return d >= lo && d <= hi;
}

// All tiles a unit can attack from (x, y), as a Set of "x,y".
export function attackTilesFrom(unit, map, x = unit.x, y = unit.y) {
  const [lo, hi] = rangeFrom(unit, map, x, y);
  const out = new Set();
  for (let ty = 0; ty < GRID_H; ty++) for (let tx = 0; tx < GRID_W; tx++) {
    const d = Math.abs(tx - x) + Math.abs(ty - y);
    if (d >= lo && d <= hi) out.add(key(tx, ty));
  }
  return out;
}

// Dijkstra over terrain costs. Allies can be passed through but not stopped
// on; enemies block entirely. Returns Map key -> {x, y, cost, path:[keys]}.
export function moveRange(state, unit) {
  const { map, units } = state;
  const best = new Map();
  const start = key(unit.x, unit.y);
  best.set(start, { x: unit.x, y: unit.y, cost: 0, path: [start] });
  const queue = [best.get(start)];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      if (!inGrid(nx, ny)) continue;
      const step = terrainAt(map, nx, ny).move;
      if (step >= 99) continue;
      const occupant = unitAt(units, nx, ny);
      if (occupant && occupant.side !== unit.side) continue;
      const cost = cur.cost + step;
      if (cost > unit.mov) continue;
      const k = key(nx, ny);
      if (!best.has(k) || cost < best.get(k).cost) {
        const node = { x: nx, y: ny, cost, path: [...cur.path, k] };
        best.set(k, node);
        queue.push(node);
      }
    }
  }
  // Cannot end on an occupied tile (own start tile excepted).
  for (const [k, node] of [...best]) {
    const occ = unitAt(units, node.x, node.y);
    if (occ && occ !== unit) best.delete(k);
  }
  return best;
}

// Tiles a unit could strike after moving — the red "danger" overlay shown
// for enemies, and the attack preview for heroes.
export function threatTiles(state, unit) {
  const out = new Set();
  for (const node of moveRange(state, unit).values()) {
    for (const t of attackTilesFrom(unit, state.map, node.x, node.y)) out.add(t);
  }
  return out;
}

function shieldwallBonus(state, defender) {
  if (defender.side !== 'hero') return 0;
  const guarded = state.units.some((u) =>
    u.alive && u.side === 'hero' && u.cls === 'knight' && u !== defender &&
    Math.abs(u.x - defender.x) + Math.abs(u.y - defender.y) === 1);
  return guarded ? 2 : 0;
}

// The full combat forecast: what the UI shows before you commit, and what
// resolveStrike in main.js rolls against. opts: {ability: 'pierce'|...}.
export function forecast(state, att, def, opts = {}) {
  const map = state.map;
  const d = dist(att, def);
  const attTerrain = terrainAt(map, att.x, att.y);
  const defTerrain = terrainAt(map, def.x, def.y);
  let atk = att.atk;
  let hit = 88 + (att.spd - def.spd) * 3 - defTerrain.avo;
  let crit = 6 + Math.max(0, att.spd - def.spd) * 2;
  const notes = [];

  if (att.cls === 'mage' && terrainChar(map, def.x, def.y) === 'F') { atk += 3; notes.push('Kindling +3'); }
  if (att.cls === 'archer' && terrainChar(map, att.x, att.y) === 'H') { hit += 15; notes.push('High Ground +15 hit'); }
  if (att.cls === 'lancer' && att.movedTiles > 0) {
    const m = Math.min(4, att.movedTiles); atk += m; notes.push(`Momentum +${m}`);
  }
  if (att.cls === 'rogue') {
    const flanked = state.units.some((u) =>
      u.alive && u.side === att.side && u !== att &&
      Math.abs(u.x - def.x) + Math.abs(u.y - def.y) === 1);
    if (flanked) { crit += 40; notes.push('Backstab +40 crit'); }
  }
  if (opts.ability === 'pierce') { notes.push('Ignores defence'); }
  if (opts.ability === 'charge') { atk += 6; hit += 20; notes.push('Sable Charge +6'); }
  if (opts.ability === 'cleave' || opts.ability === 'fireball') atk = Math.floor(atk * 0.7);

  const wall = shieldwallBonus(state, def);
  if (wall) notes.push('Shieldwall -2');
  const defence = opts.ability === 'pierce' ? 0 : def.def + defTerrain.def + wall;
  const dmg = Math.max(1, atk - defence);
  const strikes = att.spd >= def.spd + 4 && !opts.ability ? 2 : 1;
  if (strikes === 2) notes.push('Strikes twice (speed)');

  // Counterattack: defender replies if the attacker is inside its range.
  let counter = null;
  if (inRange(def, map, att.x, att.y)) {
    const cWall = shieldwallBonus(state, att);
    const cDmg = Math.max(1, def.atk - (att.def + attTerrain.def + cWall));
    const cHit = clamp(88 + (def.spd - att.spd) * 3 - attTerrain.avo, 25, 100);
    const cCrit = clamp(6 + Math.max(0, def.spd - att.spd) * 2, 0, 60);
    counter = { dmg: cDmg, hit: cHit, crit: cCrit, strikes: def.spd >= att.spd + 4 ? 2 : 1 };
  }
  return {
    dmg, hit: clamp(hit, 25, 100), crit: clamp(crit, 0, 85), strikes,
    counter, notes, distance: d,
    lethal: dmg * strikes >= def.hp,
  };
}

// XP and level-ups. Returns a level-up message or null.
export function gainXp(unit, amount) {
  if (unit.side !== 'hero' || !unit.alive) return null;
  unit.xp += amount;
  if (unit.xp < 100) return null;
  unit.xp -= 100;
  unit.level += 1;
  unit.maxhp += 3; unit.hp = Math.min(unit.maxhp, unit.hp + 6);
  unit.atk += 1;
  if (unit.level % 2 === 0) unit.def += 1; else unit.spd += 1;
  return `${unit.name} reached level ${unit.level}!`;
}

export function xpForKill(att, def) {
  const base = def.xpValue || 30;
  return Math.max(12, base + (def.level - att.level) * 6);
}
