// main.js — Sable Banner Tactics: game state, input (mouse + keyboard),
// combat resolution with animation, the enemy phase, campaign / skirmish /
// endless modes, saving, and the posed scenes behind ?shot= for screenshots.

import { MISSIONS, HEROES, SHOP, OBJECTIVE_TEXT, GRID_W, GRID_H } from './data.js';
import {
  makeHero, makeEnemy, moveRange, attackTilesFrom, threatTiles, forecast,
  inRange, unitAt, terrainAt, terrainChar, gainXp, xpForKill, key, dist, clamp,
} from './rules.js';
import { planEnemy } from './ai.js';
import { draw, VIEW_W, VIEW_H, TILE, BOARD_X, BOARD_Y } from './render.js';
import { sfx, startMusic } from './audio.js';

const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
let rng = Math.random;
if (params.get('seed')) {
  let seed = Number(params.get('seed')) >>> 0 || 1;
  rng = () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, SHOT ? 0 : ms));
const statusEl = document.getElementById('status');
const announce = (msg) => { if (statusEl) statusEl.textContent = msg; };

// ------------------------------------------------------------ save data
const SAVE_KEY = 'sable-banner-tactics-v1';
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* file:// may refuse storage; play unsaved */ }
  return { missionIdx: 0, gold: 300, upgrades: {}, roster: {}, totalStars: 0 };
}
const save = loadSave();
function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* unsaved is fine */ }
}

// ------------------------------------------------------------ state
const state = {
  screen: 'title', mode: 'campaign', missionIdx: save.missionIdx || 0,
  mission: MISSIONS[0], missionName: '', objectiveText: '', par: 6,
  map: MISSIONS[0].map, units: [], turn: 1, phase: 'player',
  selected: null, hover: null, hoverUnit: null, cursor: { x: 1, y: 4 },
  moveTiles: null, attackSet: null, danger: null, pathPreview: null,
  forecast: null, forecastTarget: null, abilityArmed: false, undoPoint: null,
  log: [], gold: save.gold ?? 300, upgrades: save.upgrades || {},
  particles: [], floaters: [], projectiles: [], buttons: [],
  mouse: { x: -99, y: -99 }, time: 0, shake: 0, banner: null,
  busy: false, over: false, help: false, muted: false,
  kills: 0, killGold: 0, spoils: 0, stars: 1, wave: 1,
  heroesTotal: 5, victoryLine: '', defeatLine: '', campaignDone: false,
  rosterPreview: [], titleHeroes: [], snapshot: null, totalStars: save.totalStars || 0,
  heroesAlive() { return this.units.filter((u) => u.alive && u.side === 'hero').length; },
  foesAlive() { return this.units.filter((u) => u.alive && u.side === 'foe').length; },
};
state.titleHeroes = HEROES.map((def, i) => makeHero(def, i, 0, state.upgrades, save.roster[def.id]));

function log(msg) {
  state.log.push(msg);
  if (state.log.length > 30) state.log.shift();
  announce(msg);
}
function showBanner(text, sub = '', color = '#fff6e0') {
  state.banner = { text, sub, color, t: 2.2 };
}
function tileCenter(x, y) {
  return { x: BOARD_X + x * TILE + TILE / 2, y: BOARD_Y + y * TILE + TILE / 2 };
}
function burst(x, y, color, n = 16, speed = 130) {
  const c = tileCenter(x, y);
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2, v = speed * (0.3 + rng() * 0.9);
    state.particles.push({
      x: c.x, y: c.y - 14, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      life: 0.5 + rng() * 0.5, size: 2 + rng() * 3.4, color,
    });
  }
}
function floater(x, y, text, color = '#fff', size = 26) {
  const c = tileCenter(x, y);
  state.floaters.push({ x: c.x, y: c.y - 46, text, color, size, life: 1.25 });
}

// ------------------------------------------------------------ missions
function availableHeroes() {
  return HEROES.filter((def) =>
    state.mode !== 'campaign' || (def.joinsAt ?? 0) <= state.missionIdx);
}

function refreshRosterPreview() {
  state.rosterPreview = availableHeroes().map((def) =>
    makeHero(def, 0, 0, state.upgrades, save.roster[def.id]));
}

function openBrief(idx) {
  state.missionIdx = clamp(idx, 0, MISSIONS.length - 1);
  state.mission = MISSIONS[state.missionIdx];
  state.mode = 'campaign';
  refreshRosterPreview();
  state.screen = 'brief';
}

function snapshotRoster() {
  state.snapshot = JSON.parse(JSON.stringify({
    roster: save.roster, gold: state.gold, upgrades: state.upgrades,
  }));
}

function deployHeroes(deployTiles) {
  return availableHeroes().map((def, i) => {
    const [x, y] = deployTiles[Math.min(i, deployTiles.length - 1)];
    return makeHero(def, x, y, state.upgrades, save.roster[def.id]);
  });
}

function beginBattle({ map, deploy, foes, name, objective, par, turns }) {
  snapshotRoster();
  state.map = map;
  state.units = [
    ...deployHeroes(deploy),
    ...foes.map(([kind, x, y, bonus]) => makeEnemy(kind, x, y, bonus || 0)),
  ];
  state.heroesTotal = state.heroesAlive();
  state.missionName = name;
  state.objective = objective;
  state.objectiveText = OBJECTIVE_TEXT[objective] +
    (objective === 'defend' ? ` — survive ${turns} turns` : '');
  state.defendTurns = turns || 0;
  state.par = par;
  state.turn = 1; state.phase = 'player'; state.over = false; state.busy = false;
  state.selected = null; state.moveTiles = null; state.attackSet = null;
  state.danger = null; state.forecast = null; state.forecastTarget = null;
  state.kills = 0; state.killGold = 0; state.log = [];
  state.screen = 'battle';
  showBanner(name, state.objectiveText);
  log(`⚑ ${name} — ${state.objectiveText}.`);
  log('Click a hero to move and strike. Tab cycles heroes.');
  sfx.turn(); startMusic();
}

function startCampaignMission() {
  const m = state.mission;
  beginBattle({
    map: m.map, deploy: m.deploy, foes: m.foes, name: m.name,
    objective: m.objective, par: m.par, turns: m.turns,
  });
}

function randomSkirmish() {
  const grid = Array.from({ length: GRID_H }, () => Array(GRID_W).fill('.'));
  const riverX = 5 + Math.floor(rng() * 3);
  const bridgeY = 2 + Math.floor(rng() * 5);
  for (let y = 0; y < GRID_H; y++) grid[y][riverX] = y === bridgeY ? '=' : '~';
  const scatter = (ch, n) => {
    for (let i = 0; i < n; i++) {
      const x = Math.floor(rng() * GRID_W), y = Math.floor(rng() * GRID_H);
      if (grid[y][x] === '.' && x > 1 && x < GRID_W - 2) grid[y][x] = ch;
    }
  };
  scatter('F', 10); scatter('H', 5); scatter('M', 3);
  grid[bridgeY][GRID_W - 2] = '#';
  grid[1][2] = 'V'; grid[GRID_H - 2][2] = 's';
  const kinds = ['raider', 'bowman', 'hexer', 'wolf', 'brute', 'cultist'];
  const foes = [];
  const used = new Set();
  for (let i = 0; i < 8; i++) {
    let x, y, tries = 0;
    do {
      x = GRID_W - 1 - Math.floor(rng() * 4); y = Math.floor(rng() * GRID_H); tries++;
    } while ((used.has(key(x, y)) || grid[y][x] === '~' || grid[y][x] === 'M') && tries < 40);
    used.add(key(x, y));
    foes.push([kinds[Math.floor(rng() * kinds.length)], x, y, 2]);
  }
  foes.push(['captain', GRID_W - 2, bridgeY === 4 ? 3 : 4, 2]);
  state.mode = 'skirmish';
  beginBattle({
    map: grid.map((r) => r.join('')),
    deploy: [[1, 4], [0, 4], [1, 3], [1, 5], [0, 3], [2, 4]],
    foes, name: 'Skirmish at the Ford', objective: 'rout', par: 8,
  });
}

const ENDLESS_MAP = [
  '.F...##...F.',
  '....F..F....',
  '..H......H..',
  '....F..F....',
  '.r..rssr..r.',
  '....F..F....',
  '..H......H..',
  '....F..F....',
  '.F........F.',
];
function startEndless() {
  state.mode = 'endless';
  state.wave = 1;
  beginBattle({
    map: ENDLESS_MAP,
    deploy: [[5, 4], [6, 4], [4, 4], [7, 4], [5, 3], [6, 5]],
    foes: endlessWave(1),
    name: 'Endless Waves — Wave 1', objective: 'rout', par: 99,
  });
  state.objectiveText = 'Hold the shrine field — survive the waves';
}
function endlessWave(wave) {
  const kinds = ['raider', 'wolf', 'bowman', 'hexer', 'brute', 'cultist'];
  const spots = [[0, 0], [11, 0], [0, 8], [11, 8], [0, 4], [11, 4], [5, 0], [6, 8], [2, 0], [9, 8]];
  const count = Math.min(4 + wave, spots.length);
  const foes = [];
  for (let i = 0; i < count; i++) {
    foes.push([kinds[Math.floor(rng() * Math.min(kinds.length, 2 + wave))],
      spots[i][0], spots[i][1], Math.floor(wave / 2)]);
  }
  if (wave % 3 === 0) foes.push(['captain', 11, 4, Math.floor(wave / 2)]);
  return foes;
}

// ------------------------------------------------------------ selection
function clearSelection() {
  state.selected = null; state.moveTiles = null; state.attackSet = null;
  state.forecast = null; state.forecastTarget = null;
  state.abilityArmed = false; state.pathPreview = null;
}

function refreshRanges(unit) {
  if (unit.side !== 'hero' || unit.acted) { state.moveTiles = null; state.attackSet = null; return; }
  if (!unit.moved) {
    state.moveTiles = moveRange(state, unit);
    const attack = new Set();
    for (const node of state.moveTiles.values()) {
      for (const t of attackTilesFrom(unit, state.map, node.x, node.y)) attack.add(t);
    }
    for (const k of state.moveTiles.keys()) attack.delete(k);
    state.attackSet = attack;
  } else {
    state.moveTiles = null;
    state.attackSet = attackTilesFrom(unit, state.map);
  }
}

function selectUnit(unit) {
  clearSelection();
  state.selected = unit;
  state.danger = null;
  if (unit.side === 'hero') {
    refreshRanges(unit);
    sfx.select();
    log(`${unit.name} the ${unit.title} — ${unit.acted ? 'already acted.' : 'blue tiles move, red tiles strike.'}`);
  } else {
    state.danger = threatTiles(state, unit);
    log(`${unit.name} (Lv ${unit.level}) — red zone is everywhere it can strike next turn.`);
  }
}

function nextHero() {
  const ready = state.units.filter((u) => u.alive && u.side === 'hero' && !u.acted);
  if (!ready.length) { log('Every hero has acted — end the turn (E).'); return; }
  const idx = ready.indexOf(state.selected);
  selectUnit(ready[(idx + 1) % ready.length]);
  state.cursor = { x: state.selected.x, y: state.selected.y };
}

function updateForecast() {
  const sel = state.selected, target = state.forecastTarget;
  if (!sel || sel.side !== 'hero' || !target || !target.alive) { state.forecast = null; return; }
  const ability = state.abilityArmed ? sel.ability.id : null;
  state.forecast = forecast(state, sel, target, { ability });
}

// ------------------------------------------------------------ movement
async function animateMove(unit, path) {
  if (!path || path.length < 2) return;
  sfx.move();
  for (let i = 1; i < path.length; i++) {
    const [nx, ny] = path[i].split(',').map(Number);
    const dx = (nx - unit.x) * TILE, dy = (ny - unit.y) * TILE;
    const steps = SHOT ? 1 : 7;
    for (let s = 1; s <= steps; s++) {
      unit.px = (dx * s) / steps; unit.py = (dy * s) / steps;
      await sleep(16);
    }
    unit.x = nx; unit.y = ny; unit.px = 0; unit.py = 0; unit.movedTiles++;
  }
}

async function moveSelectedTo(node) {
  const unit = state.selected;
  state.busy = true;
  state.undoPoint = { x: unit.x, y: unit.y };
  unit.movedTiles = 0;
  await animateMove(unit, node.path);
  unit.moved = true;
  state.busy = false;
  refreshRanges(unit);
  log(`${unit.name} moves to the ${terrainAt(state.map, unit.x, unit.y).name.toLowerCase()}. Now strike, use an ability, or Wait.`);
}

// ------------------------------------------------------------ combat
async function projectile(att, def, color, size = 4) {
  const a = tileCenter(att.x, att.y), b = tileCenter(def.x, def.y);
  const pr = { x: a.x, y: a.y - 34, vx: 0, vy: 0, color, size };
  state.projectiles.push(pr);
  const steps = SHOT ? 1 : 11;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    pr.x = a.x + (b.x - a.x) * t;
    pr.y = (a.y - 34) + (b.y - 30 - (a.y - 34)) * t - Math.sin(t * Math.PI) * 26;
    pr.vx = (b.x - a.x) / 0.18; pr.vy = (b.y - a.y) / 0.18;
    await sleep(15);
  }
  state.projectiles = state.projectiles.filter((p) => p !== pr);
}

async function strike(att, def, f, opts = {}) {
  const ranged = dist(att, def) > 1 || att.weapon === 'bow' || att.weapon === 'staff';
  if (ranged) {
    if (att.weapon === 'bow') sfx.bow();
    await projectile(att, def, att.cls === 'mage' || att.cls === 'hexer' ? '#ffb03c'
      : att.cls === 'wraith' ? '#aee2ff' : '#ffe9a3', att.weapon === 'staff' ? 6 : 3.5);
  } else {
    sfx.swing();
    const dx = Math.sign(def.x - att.x) * 16, dy = Math.sign(def.y - att.y) * 10;
    att.lungeX = dx; att.lungeY = dy;
    await sleep(130);
    att.lungeX = 0; att.lungeY = 0;
  }
  const roll = rng() * 100;
  if (roll >= f.hit) {
    floater(def.x, def.y, 'MISS', '#cfd8e8', 24);
    log(`${att.name} strikes at ${def.name} — missed! (${f.hit}% hit, rolled ${Math.floor(roll)})`);
    sfx.miss();
    await sleep(260);
    return 0;
  }
  const crit = rng() * 100 < f.crit;
  const dmg = crit ? Math.floor(f.dmg * 1.8) : f.dmg;
  def.hp -= dmg;
  def.flash = 0.35;
  state.shake = crit ? 0.7 : 0.35;
  burst(def.x, def.y, crit ? '#ffd24c' : '#ff8a6b', crit ? 26 : 15);
  floater(def.x, def.y, crit ? `${dmg} CRIT!` : `-${dmg}`, crit ? '#ffd24c' : '#ffffff', crit ? 32 : 26);
  if (crit) sfx.crit(); else sfx.hit();
  log(`${att.name} hits ${def.name} for ${dmg}${crit ? ' — a critical blow!' : ''} (${Math.max(0, def.hp)}/${def.maxhp} HP left)`);
  if (opts.venom && def.hp > 0) {
    def.poison = 3;
    floater(def.x, def.y, '☠ POISONED', '#8fe388', 20);
    sfx.poison();
  }
  await sleep(340);
  if (def.hp <= 0 && def.alive) await killUnit(att, def);
  return dmg;
}

async function killUnit(att, def) {
  def.alive = false; def.hp = 0;
  burst(def.x, def.y, def.side === 'hero' ? '#6cc4e8' : '#ff7a6b', 34, 170);
  floater(def.x, def.y, def.side === 'hero' ? `${def.name} FALLS` : `${def.name} slain!`,
    def.side === 'hero' ? '#ff7a6b' : '#ffd24c', 24);
  sfx.death();
  log(def.side === 'hero' ? `✝ ${def.name} has fallen!` : `☠ ${def.name} is slain by ${att.name}.`);
  if (def.side === 'foe') {
    state.kills++;
    state.killGold += def.goldValue || 0;
    if (att.side === 'hero') {
      const msg = gainXp(att, xpForKill(att, def));
      floater(att.x, att.y, `+${xpForKill(att, def)} XP`, '#6cc4e8', 19);
      if (msg) { log(`★ ${msg}`); floater(att.x, att.y, 'LEVEL UP!', '#ffd24c', 28); sfx.levelup(); burst(att.x, att.y, '#ffd24c', 30, 120); }
    }
  }
  await sleep(300);
}

async function resolveCombat(att, def, opts = {}) {
  const f = forecast(state, att, def, { ability: opts.ability });
  await strike(att, def, f, opts);
  if (def.alive && f.counter && !opts.noCounter) {
    await sleep(140);
    const cf = { dmg: f.counter.dmg, hit: f.counter.hit, crit: f.counter.crit };
    await strike(def, att, cf);
    if (att.alive && def.alive && f.counter.strikes > 1) await strike(def, att, cf);
  }
  if (att.alive && def.alive && f.strikes > 1) {
    await sleep(120);
    await strike(att, def, f, opts);
  }
  if (att.side === 'hero' && def.alive && att.hp > 0) {
    const msg = gainXp(att, 14);
    if (msg) { log(`★ ${msg}`); sfx.levelup(); }
  }
}

async function finishHeroAction(unit) {
  unit.acted = true;
  clearSelection();
  state.undoPoint = null;
  if (checkEnd()) return;
  if (state.units.every((u) => u.side !== 'hero' || !u.alive || u.acted)) {
    log('Every hero has acted. The enemy phase begins…');
    await sleep(650);
    await enemyPhase();
  }
}

async function heroAttack(target, opts = {}) {
  const att = state.selected;
  state.busy = true;
  clearSelectionKeep(att);
  await resolveCombat(att, target, opts);
  state.busy = false;
  await finishHeroAction(att);
}
function clearSelectionKeep(unit) {
  state.moveTiles = null; state.attackSet = null;
  state.forecast = null; state.forecastTarget = null; state.abilityArmed = false;
  state.selected = unit;
}

async function useAbilityOn(targetTile, targetUnit) {
  const unit = state.selected;
  const ability = unit.ability.id;
  state.busy = true;
  clearSelectionKeep(unit);
  unit.cd = unit.ability.cd;
  if (ability === 'mend' && targetUnit) {
    const healed = Math.min(16, targetUnit.maxhp - targetUnit.hp);
    targetUnit.hp += healed;
    burst(targetUnit.x, targetUnit.y, '#aef2b0', 24, 90);
    floater(targetUnit.x, targetUnit.y, `+${healed} HP`, '#8fe388', 27);
    log(`✚ Mira mends ${targetUnit.name} for ${healed} HP.`);
    sfx.heal();
    await sleep(420);
  } else if (ability === 'fireball') {
    sfx.fireball();
    state.shake = 0.8;
    const victims = state.units.filter((u) => u.alive && u.side === 'foe' &&
      Math.abs(u.x - targetTile.x) <= 1 && Math.abs(u.y - targetTile.y) <= 1);
    burst(targetTile.x, targetTile.y, '#ff8a3c', 46, 210);
    burst(targetTile.x, targetTile.y, '#ffd24c', 30, 140);
    log(`🔥 Odessa's fireball engulfs ${victims.length} ${victims.length === 1 ? 'enemy' : 'enemies'}!`);
    await sleep(300);
    for (const victim of victims) {
      const f = forecast(state, unit, victim, { ability: 'fireball' });
      f.hit = 100;
      await strike(unit, victim, f, {});
    }
  } else if (ability === 'cleave') {
    const victims = state.units.filter((u) => u.alive && u.side === 'foe' && dist(unit, u) === 1);
    log(`⚔ Bram cleaves through ${victims.length} enemies!`);
    for (const victim of victims) {
      const f = forecast(state, unit, victim, { ability: 'cleave' });
      await strike(unit, victim, f, {});
    }
  } else if (targetUnit) {
    await resolveCombat(unit, targetUnit, {
      ability, venom: ability === 'venom', noCounter: ability === 'pierce',
    });
  }
  state.busy = false;
  await finishHeroAction(unit);
}

// ------------------------------------------------------------ end checks
function checkEnd() {
  if (state.over) return true;
  if (state.heroesAlive() === 0) { defeat(); return true; }
  if (state.mode === 'endless') {
    if (state.foesAlive() === 0) { nextWave(); return true; }
    return false;
  }
  const bossDead = state.units.some((u) => u.boss && !u.alive);
  const seized = state.units.some((u) => u.alive && u.side === 'hero' &&
    (u.cls === 'knight' || u.cls === 'lancer') && terrainChar(state.map, u.x, u.y) === '#');
  if (state.foesAlive() === 0 || (state.objective === 'boss' && bossDead) ||
      (state.objective === 'seize' && (seized || bossDead))) {
    victory();
    return true;
  }
  return false;
}

async function nextWave() {
  state.wave++;
  state.busy = true;
  showBanner(`WAVE ${state.wave}`, 'They keep coming. Hold the shrine field!', '#ffb09a');
  sfx.enemyTurn();
  for (const hero of state.units.filter((u) => u.side === 'hero' && u.alive)) {
    hero.hp = Math.min(hero.maxhp, hero.hp + 8);
    hero.acted = false; hero.moved = false; hero.cd = Math.max(0, hero.cd - 1);
  }
  state.units = state.units.filter((u) => u.side === 'hero');
  for (const [kind, x, y, bonus] of endlessWave(state.wave)) {
    state.units.push(makeEnemy(kind, x, y, bonus));
  }
  state.missionName = `Endless Waves — Wave ${state.wave}`;
  state.phase = 'player';
  log(`🌊 Wave ${state.wave} crashes in! Heroes recover 8 HP.`);
  await sleep(900);
  state.busy = false;
}

function saveRoster() {
  for (const hero of state.units.filter((u) => u.side === 'hero')) {
    save.roster[hero.heroId] = { level: hero.level, xp: hero.xp };
  }
  save.gold = state.gold;
  save.upgrades = state.upgrades;
  persist();
}

function victory() {
  state.over = true;
  const reward = state.mode === 'campaign' ? state.mission.reward : 250;
  state.spoils = reward + state.killGold;
  state.gold += state.spoils;
  const noLosses = state.heroesAlive() === state.heroesTotal;
  state.stars = state.turn <= state.par && noLosses ? 3
    : (state.turn <= state.par + 3 || noLosses) ? 2 : 1;
  state.victoryLine = {
    rout: 'The field is yours — not one enemy left standing.',
    boss: 'The commander falls, and the enemy breaks with him.',
    seize: 'The banner flies over the fort once more.',
    defend: 'Dawn breaks over the bell-village. It still stands.',
  }[state.objective] || 'The field is yours.';
  sfx.victory(); sfx.coin();
  log(`★ Victory in ${state.turn} turns! Spoils ${state.spoils} gold.`);
  if (state.mode === 'campaign') {
    state.campaignDone = state.missionIdx >= MISSIONS.length - 1;
    state.totalStars += state.stars;
    save.totalStars = state.totalStars;
    save.missionIdx = state.campaignDone ? 0 : state.missionIdx + 1;
  }
  saveRoster();
  setTimeout(() => { state.screen = state.campaignDone && state.mode === 'campaign' ? 'victory' : 'victory'; }, SHOT ? 0 : 1100);
}

function defeat() {
  state.over = true;
  state.defeatLine = state.mode === 'endless'
    ? `The company held the shrine field through ${state.wave} waves before the tide took them. The Vale will sing of it.`
    : 'The company is broken on the field. But banners have been raised again from worse — regroup, rethink the terrain, and try once more.';
  sfx.defeat();
  log('✝ The banner falls…');
  setTimeout(() => { state.screen = 'defeat'; }, SHOT ? 0 : 1100);
}

// ------------------------------------------------------------ phases
async function phaseStart(side) {
  for (const unit of state.units.filter((u) => u.alive && u.side === side)) {
    if (unit.poison > 0) {
      unit.poison--;
      unit.hp -= 4;
      floater(unit.x, unit.y, '☠ -4 poison', '#8fe388', 20);
      log(`☠ Poison burns ${unit.name} for 4.`);
      sfx.poison();
      if (unit.hp <= 0) await killUnit(unit, unit);
    }
    if (!unit.alive) continue;
    const heal = terrainAt(state.map, unit.x, unit.y).heal;
    if (heal && unit.hp < unit.maxhp) {
      const got = Math.min(heal, unit.maxhp - unit.hp);
      unit.hp += got;
      floater(unit.x, unit.y, `+${got} HP`, '#8fe388', 19);
    }
    if (side === 'hero') {
      unit.cd = Math.max(0, unit.cd - 1);
      const aura = state.units.some((u) => u.alive && u.side === 'hero' && u.cls === 'cleric' &&
        u !== unit && dist(u, unit) === 1);
      if (aura && unit.hp < unit.maxhp) {
        unit.hp = Math.min(unit.maxhp, unit.hp + 3);
        floater(unit.x, unit.y, '✚ +3 dawn aura', '#f2e6c9', 17);
      }
    }
  }
}

async function enemyPhase() {
  if (state.over) return;
  state.phase = 'enemy';
  clearSelection();
  state.danger = null;
  showBanner('ENEMY TURN', 'Hold the line, company.', '#ffb09a');
  sfx.enemyTurn();
  state.busy = true;
  await sleep(850);
  await phaseStart('foe');
  if (checkEnd()) { state.busy = false; return; }
  const foes = state.units.filter((u) => u.alive && u.side === 'foe')
    .sort((a, b) => b.spd - a.spd);
  for (const foe of foes) {
    if (!foe.alive || state.over) continue;
    const plan = planEnemy(state, foe);
    foe.movedTiles = 0;
    if (plan.tile && (plan.tile.x !== foe.x || plan.tile.y !== foe.y)) {
      await animateMove(foe, plan.tile.path);
    }
    if (plan.healTarget && plan.healTarget.alive) {
      const healed = Math.min(14, plan.healTarget.maxhp - plan.healTarget.hp);
      plan.healTarget.hp += healed;
      burst(plan.healTarget.x, plan.healTarget.y, '#c9aef2', 20, 90);
      floater(plan.healTarget.x, plan.healTarget.y, `+${healed} HP`, '#c9aef2', 24);
      log(`✚ ${foe.name} mends ${plan.healTarget.name} for ${healed}.`);
      sfx.heal();
      await sleep(420);
    } else if (plan.target && plan.target.alive && inRange(foe, state.map, plan.target.x, plan.target.y)) {
      await resolveCombat(foe, plan.target);
    } else {
      await sleep(140);
    }
    if (state.heroesAlive() === 0) { defeat(); state.busy = false; return; }
    await sleep(120);
  }
  state.busy = false;
  if (state.objective === 'defend' && state.turn >= state.defendTurns) { victory(); return; }
  await playerPhase();
}

async function playerPhase() {
  state.turn++;
  state.phase = 'player';
  for (const hero of state.units.filter((u) => u.side === 'hero')) {
    hero.acted = false; hero.moved = false; hero.movedTiles = 0;
  }
  showBanner(`TURN ${state.turn}`, state.objectiveText, '#cfe8ff');
  sfx.turn();
  await phaseStart('hero');
  if (checkEnd()) return;
  log(`— Turn ${state.turn}. Your move, tactician.`);
  const first = state.units.find((u) => u.alive && u.side === 'hero');
  if (first) selectUnit(first);
}

async function endTurn() {
  if (state.phase !== 'player' || state.busy || state.over) return;
  for (const hero of state.units.filter((u) => u.side === 'hero' && u.alive)) hero.acted = true;
  clearSelection();
  await enemyPhase();
}

// ------------------------------------------------------------ input
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W; canvas.height = VIEW_H;
function fitCanvas() {
  const scale = Math.min(innerWidth / VIEW_W, innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
  canvas.style.position = 'absolute';
  canvas.style.left = `${Math.floor((innerWidth - VIEW_W * scale) / 2)}px`;
  canvas.style.top = `${Math.floor((innerHeight - VIEW_H * scale) / 2)}px`;
}
addEventListener('resize', fitCanvas);
fitCanvas();

function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW_W / rect.width),
    y: (event.clientY - rect.top) * (VIEW_H / rect.height),
  };
}
function tileAtPoint(p) {
  const x = Math.floor((p.x - BOARD_X) / TILE);
  const y = Math.floor((p.y - BOARD_Y) / TILE);
  return x >= 0 && y >= 0 && x < GRID_W && y < GRID_H ? { x, y } : null;
}

canvas.addEventListener('mousemove', (event) => {
  state.mouse = toLogical(event);
  if (state.screen !== 'battle') return;
  const tile = tileAtPoint(state.mouse);
  state.hover = tile;
  state.hoverUnit = tile ? unitAt(state.units, tile.x, tile.y) : null;
  // Path preview + forecast preview follow the mouse.
  state.pathPreview = null;
  const sel = state.selected;
  if (sel && sel.side === 'hero' && !sel.acted && tile) {
    if (state.moveTiles && state.moveTiles.has(key(tile.x, tile.y))) {
      state.pathPreview = state.moveTiles.get(key(tile.x, tile.y)).path;
    }
    const foe = state.hoverUnit;
    if (foe && foe.side === 'foe' && inRange(sel, state.map, foe.x, foe.y)) {
      if (state.forecastTarget !== foe) { state.forecastTarget = foe; updateForecast(); }
    } else if (state.forecastTarget && foe !== state.forecastTarget && !state.abilityArmed) {
      state.forecastTarget = null; state.forecast = null;
    }
  }
});

canvas.addEventListener('click', async (event) => {
  sfx.unlock();
  const p = toLogical(event);
  state.mouse = p;
  const btn = [...state.buttons].reverse().find((b) =>
    b.enabled && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (btn) { await onButton(btn); return; }
  if (state.help || state.screen !== 'battle' || state.busy || state.over) return;
  if (state.phase !== 'player') return;
  const tile = tileAtPoint(p);
  if (!tile) return;
  state.cursor = tile;
  await onTileClick(tile);
});

async function onButton(btn) {
  switch (btn.id) {
    case 'campaign': openBrief(save.missionIdx || 0); sfx.select(); break;
    case 'skirmish': randomSkirmish(); break;
    case 'endless': startEndless(); break;
    case 'help': state.help = true; break;
    case 'closeHelp': state.help = false; break;
    case 'mute': state.muted = sfx.toggleMute(); break;
    case 'begin': startCampaignMission(); break;
    case 'title':
      state.screen = 'title'; state.help = false; state.over = false;
      state.titleHeroes = HEROES.map((def, i) => makeHero(def, i, 0, state.upgrades, save.roster[def.id]));
      break;
    case 'endTurn': await endTurn(); break;
    case 'danger': toggleDanger(); break;
    case 'wait': {
      const unit = state.selected;
      if (unit) { log(`${unit.name} waits, watching the field.`); await finishHeroAction(unit); }
      break;
    }
    case 'undo': {
      const unit = state.selected;
      if (unit && state.undoPoint && !unit.acted) {
        unit.x = state.undoPoint.x; unit.y = state.undoPoint.y;
        unit.moved = false; unit.movedTiles = 0; state.undoPoint = null;
        refreshRanges(unit);
        log(`${unit.name} steps back. No harm done.`);
        sfx.select();
      }
      break;
    }
    case 'ability': await armAbility(); break;
    case 'buy': buyUpgrade(btn.data); break;
    case 'next':
      if (state.campaignDone) { state.screen = 'campaignEnd'; }
      else openBrief(state.missionIdx + 1);
      break;
    case 'again':
      if (state.mode === 'skirmish') randomSkirmish();
      else if (state.mode === 'endless') startEndless();
      else openBrief(state.missionIdx);
      break;
    case 'retry': {
      if (state.snapshot) {
        save.roster = state.snapshot.roster;
        state.gold = state.snapshot.gold;
        state.upgrades = state.snapshot.upgrades;
      }
      state.over = false;
      if (state.mode === 'campaign') startCampaignMission();
      else if (state.mode === 'skirmish') randomSkirmish();
      else startEndless();
      break;
    }
    default: break;
  }
}

function toggleDanger() {
  if (state.danger) { state.danger = null; return; }
  const all = new Set();
  for (const foe of state.units.filter((u) => u.alive && u.side === 'foe')) {
    for (const t of threatTiles(state, foe)) all.add(t);
  }
  state.danger = all;
  log('Danger zone shown — every red tile is in some enemy\'s reach.');
}

async function armAbility() {
  const unit = state.selected;
  if (!unit || unit.cd > 0 || unit.acted) return;
  if (unit.ability.id === 'cleave') {
    const victims = state.units.filter((u) => u.alive && u.side === 'foe' && dist(unit, u) === 1);
    if (!victims.length) { log('Cleave needs an enemy beside Bram. Move adjacent first.'); sfx.error(); return; }
    await useAbilityOn(null, null);
    return;
  }
  if (unit.ability.id === 'charge' && unit.movedTiles < 3) {
    log('Sable Charge needs Kael to move 3+ tiles first — build up speed!');
    sfx.error();
    return;
  }
  state.abilityArmed = !state.abilityArmed;
  if (state.abilityArmed) {
    // Show the ability's reach in red.
    const reach = new Set();
    const [lo, hi] = unit.ability.id === 'pierce' ? [2, 4]
      : unit.ability.id === 'fireball' ? [2, 3]
      : unit.ability.id === 'mend' ? [0, 2] : [1, 1];
    for (let y = 0; y < GRID_H; y++) for (let x = 0; x < GRID_W; x++) {
      const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
      if (d >= lo && d <= hi) reach.add(key(x, y));
    }
    state.attackSet = reach;
    state.moveTiles = null;
    log(`★ ${unit.ability.name} — ${unit.ability.desc} Click a target.`);
  } else {
    refreshRanges(unit);
  }
  sfx.select();
}

function buyUpgrade(id) {
  const item = SHOP.find((s) => s.id === id);
  const owned = state.upgrades[id] || 0;
  if (!item || owned >= item.max || state.gold < item.cost) { sfx.error(); return; }
  state.gold -= item.cost;
  state.upgrades[id] = owned + 1;
  save.gold = state.gold; save.upgrades = state.upgrades; persist();
  log(`Bought ${item.name} — ${item.desc}.`);
  sfx.coin();
}

async function onTileClick(tile) {
  const clicked = unitAt(state.units, tile.x, tile.y);
  const sel = state.selected;

  if (state.abilityArmed && sel && sel.side === 'hero') {
    const ability = sel.ability.id;
    const d = Math.abs(tile.x - sel.x) + Math.abs(tile.y - sel.y);
    if (ability === 'mend' && clicked && clicked.side === 'hero' && d <= 2) {
      await useAbilityOn(tile, clicked); return;
    }
    if (ability === 'fireball' && d >= 2 && d <= 3) {
      await useAbilityOn(tile, null); return;
    }
    if (clicked && clicked.side === 'foe') {
      const ok = ability === 'pierce' ? (d >= 2 && d <= 4)
        : ability === 'venom' || ability === 'charge' ? d === 1 : false;
      if (ok) { await useAbilityOn(tile, clicked); return; }
    }
    log('That target is out of the ability\'s reach. Esc to cancel.');
    sfx.error();
    return;
  }

  if (sel && sel.side === 'hero' && !sel.acted) {
    if (clicked && clicked.side === 'foe') {
      if (inRange(sel, state.map, clicked.x, clicked.y)) {
        if (state.forecastTarget === clicked) { await heroAttack(clicked); }
        else {
          state.forecastTarget = clicked; updateForecast(); sfx.select();
          log(`Forecast ready — click ${clicked.name} again to strike.`);
        }
        return;
      }
      // Out of reach from here: auto-move to a tile that can strike, if any.
      if (!sel.moved && state.moveTiles) {
        const options = [...state.moveTiles.values()]
          .filter((n) => inRange(sel, state.map, clicked.x, clicked.y, n.x, n.y))
          .sort((a, b) => terrainAt(state.map, b.x, b.y).def - terrainAt(state.map, a.x, a.y).def);
        if (options.length) {
          await moveSelectedTo(options[0]);
          state.forecastTarget = clicked; updateForecast();
          log(`${sel.name} closes in — click ${clicked.name} again to strike.`);
          return;
        }
      }
      log(`${clicked.name} is out of ${sel.name}'s reach this turn.`);
      sfx.error();
      return;
    }
    if (state.moveTiles && state.moveTiles.has(key(tile.x, tile.y)) &&
        !(tile.x === sel.x && tile.y === sel.y)) {
      await moveSelectedTo(state.moveTiles.get(key(tile.x, tile.y)));
      return;
    }
    if (clicked && clicked.side === 'hero' && clicked !== sel) { selectUnit(clicked); return; }
    if (clicked === sel) { clearSelection(); return; }
    return;
  }

  if (clicked) selectUnit(clicked);
  else clearSelection();
}

addEventListener('keydown', async (event) => {
  const k = event.key.toLowerCase();
  if (k === 'h') { state.help = !state.help; return; }
  if (k === 'm') { state.muted = sfx.toggleMute(); return; }
  if (state.screen === 'title' && (k === 'enter' || k === ' ')) { openBrief(save.missionIdx || 0); return; }
  if (state.screen !== 'battle' || state.busy || state.over) return;
  const moves = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: null };
  if (k === 'd') { toggleDanger(); return; }
  if (moves[k]) {
    const [dx, dy] = moves[k];
    state.cursor = {
      x: clamp(state.cursor.x + dx, 0, GRID_W - 1),
      y: clamp(state.cursor.y + dy, 0, GRID_H - 1),
    };
    state.hover = state.cursor;
    state.hoverUnit = unitAt(state.units, state.cursor.x, state.cursor.y);
    event.preventDefault();
    return;
  }
  if (k === 'tab') { event.preventDefault(); if (state.phase === 'player') nextHero(); return; }
  if (k === 'e') { await endTurn(); return; }
  if (k === 'escape') {
    if (state.abilityArmed && state.selected) { state.abilityArmed = false; refreshRanges(state.selected); }
    else clearSelection();
    return;
  }
  if ((k === 'enter' || k === ' ') && state.phase === 'player') {
    event.preventDefault();
    await onTileClick(state.cursor);
  }
});

// ------------------------------------------------------------ main loop
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;
  state.shake = Math.max(0, state.shake - dt * 2.2);
  if (state.banner) { state.banner.t -= dt; if (state.banner.t <= 0) state.banner = null; }
  for (const p of state.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.floaters) { f.y -= 42 * dt; f.life -= dt * 0.8; }
  state.floaters = state.floaters.filter((f) => f.life > 0);
  for (const u of state.units) u.flash = Math.max(0, (u.flash || 0) - dt);
  draw(state, ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ------------------------------------------------------------ screenshot poses
function poseShot(name) {
  state.gold = 640;
  if (name === 'cover' || name === 'battle' || name === 'forecast') {
    state.missionIdx = name === 'battle' ? 0 : 5;
    state.mission = MISSIONS[state.missionIdx];
    state.mode = 'campaign';
    startCampaignMission();
    state.banner = null;
    const byId = (id) => state.units.find((u) => u.heroId === id);
    const foes = state.units.filter((u) => u.side === 'foe');
    if (name === 'battle') {
      state.turn = 2;
      const bram = byId('bram'); bram.x = 4; bram.y = 4;
      const sylvi = byId('sylvi'); sylvi.x = 3; sylvi.y = 3;
      const odessa = byId('odessa'); odessa.x = 3; odessa.y = 5;
      const mira = byId('mira'); mira.x = 2; mira.y = 4;
      const fen = byId('fen'); fen.x = 4; fen.y = 6;
      foes[0].x = 7; foes[0].y = 4; foes[0].hp = 17;
      foes[2].hp = 13;
      selectUnit(bram);
      state.hover = { x: 7, y: 4 };
      state.log = ['⚑ Ember Ford — rout the enemy.', 'Sylvi wounds the Ash Bowman for 8.', 'Bram holds the bridge. Blue tiles move, red tiles strike.'];
    } else {
      state.turn = 4;
      const bram = byId('bram'); bram.x = 5; bram.y = 5; bram.hp = 29; bram.level = 3;
      const sylvi = byId('sylvi'); sylvi.x = 2; sylvi.y = 6; sylvi.level = 3; sylvi.atk = 13;
      const odessa = byId('odessa'); odessa.x = 6; odessa.y = 6; odessa.level = 3; odessa.atk = 16;
      const mira = byId('mira'); mira.x = 5; mira.y = 7;
      const fen = byId('fen'); fen.x = 7; fen.y = 5; fen.hp = 21;
      const kael = byId('kael'); if (kael) { kael.x = 8; kael.y = 7; kael.level = 3; }
      foes.forEach((f, i) => { f.hp = Math.max(6, f.hp - [0, 9, 12, 18, 7, 5, 8, 10, 16][i] || 0); });
      const target = foes.find((f) => f.kind === 'captain') || foes[0];
      target.x = 6; target.y = 4;
      if (name === 'cover') {
        selectUnit(odessa);
        state.forecastTarget = target; updateForecast();
        state.hover = { x: target.x, y: target.y };
        state.log = ['🔥 Odessa\'s fireball engulfs 3 enemies!', '☠ Fen poisons the Ogre Brute.', '♛ The Pale King hunts your weakest hero…', 'Forecast ready — click again to strike.'];
      } else {
        sylvi.x = 2; sylvi.y = 6;
        const hexer = foes.find((f) => f.kind === 'hexer') || foes[1];
        hexer.x = 5; hexer.y = 6; hexer.hp = 8;
        selectUnit(sylvi);
        state.forecastTarget = hexer; updateForecast();
        state.hover = { x: hexer.x, y: hexer.y };
        state.log = ['Sylvi takes the high hill — range 4!', '★ Piercing Volley is ready.', 'Forecast: lethal. Click again to loose.'];
      }
    }
  } else if (name === 'victory') {
    state.missionIdx = 2;
    state.mission = MISSIONS[2];
    state.mode = 'campaign';
    startCampaignMission();
    state.banner = null;
    state.turn = 7; state.par = 8; state.stars = 3; state.spoils = 640;
    state.gold = 980; state.upgrades = { whet: 1, mail: 1 };
    state.victoryLine = 'The banner flies over the fort once more.';
    state.screen = 'victory';
    state.log = ['★ Victory in 7 turns! Spoils 640 gold.'];
  } else if (name === 'title') {
    state.screen = 'title';
  }
  draw(state, ctx);
}
if (SHOT) poseShot(SHOT);
