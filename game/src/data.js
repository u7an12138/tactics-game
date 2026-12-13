// data.js — every number and name in Sable Banner Tactics: terrain, hero
// classes, enemy kinds, abilities and the six campaign missions. Pure data;
// the rules that read it live in rules.js, the enemy brain in ai.js.

export const GRID_W = 12;
export const GRID_H = 9;

// Terrain: move = movement points to enter (99 = impassable), def/avo are
// bonuses for a unit standing on it, heal is HP restored at phase start,
// range adds to a ranged unit's maximum range (hills see further).
export const TERRAIN = {
  '.': { name: 'Meadow',    move: 1,  def: 0, avo: 0,  heal: 0 },
  'r': { name: 'Old Road',  move: 1,  def: 0, avo: 0,  heal: 0 },
  'F': { name: 'Pinewood',  move: 2,  def: 2, avo: 20, heal: 0 },
  'H': { name: 'High Hill', move: 2,  def: 1, avo: 10, heal: 0, range: 1 },
  '~': { name: 'River',     move: 99, def: 0, avo: 0,  heal: 0 },
  '=': { name: 'Bridge',    move: 1,  def: 0, avo: 0,  heal: 0 },
  '#': { name: 'Fort',      move: 1,  def: 3, avo: 15, heal: 4 },
  'V': { name: 'Village',   move: 1,  def: 2, avo: 10, heal: 3 },
  'M': { name: 'Crag',      move: 99, def: 0, avo: 0,  heal: 0 },
  'a': { name: 'Ashfield',  move: 1,  def: 0, avo: -10, heal: 0 },
  's': { name: 'Shrine',    move: 1,  def: 1, avo: 10, heal: 6 },
};

// Hero classes. range is [min, max] in Manhattan tiles. Each hero has one
// signature ability on a cooldown, plus a passive the forecast accounts for.
export const CLASSES = {
  knight: {
    title: 'Knight', hp: 36, atk: 12, def: 8, spd: 4, mov: 5, range: [1, 1],
    color: '#e8b64c', cloak: '#8a5a1e', weapon: 'sword',
    ability: { id: 'cleave', name: 'Cleave', cd: 3, desc: 'Strike every adjacent enemy for 70% damage.' },
    passive: 'Shieldwall: adjacent allies take 2 less damage.',
    blurb: 'A wall that walks. Holds bridges, shrugs off arrows.',
  },
  archer: {
    title: 'Archer', hp: 25, atk: 11, def: 3, spd: 7, mov: 5, range: [2, 3],
    color: '#7fd08a', cloak: '#2e6b3e', weapon: 'bow',
    ability: { id: 'pierce', name: 'Piercing Volley', cd: 3, desc: 'A shot at range 2-4 that ignores all defence.' },
    passive: 'High Ground: +1 range and +15 hit from hills.',
    blurb: 'Death from the treeline. Never let her be cornered.',
  },
  mage: {
    title: 'Pyromancer', hp: 23, atk: 14, def: 2, spd: 6, mov: 5, range: [1, 2],
    color: '#ff8a5c', cloak: '#7a2d1d', weapon: 'staff',
    ability: { id: 'fireball', name: 'Fireball', cd: 3, desc: 'Blast a 3x3 area at range 2-3 for 60% damage.' },
    passive: 'Kindling: +3 damage to enemies in pinewood.',
    blurb: 'The Vale burns where she points. Fragile, decisive.',
  },
  cleric: {
    title: 'Cleric', hp: 27, atk: 8, def: 4, spd: 6, mov: 5, range: [1, 2],
    color: '#f2e6c9', cloak: '#9a8a5a', weapon: 'mace',
    ability: { id: 'mend', name: 'Mend', cd: 2, desc: 'Restore 16 HP to an ally within 2 tiles.' },
    passive: 'Dawn Aura: adjacent allies heal 3 HP each turn.',
    blurb: 'Keeps the banner standing one prayer at a time.',
  },
  rogue: {
    title: 'Rogue', hp: 27, atk: 11, def: 3, spd: 9, mov: 6, range: [1, 1],
    color: '#b48ce8', cloak: '#4a2d6b', weapon: 'dagger',
    ability: { id: 'venom', name: 'Venom Strike', cd: 2, desc: 'Strike and poison: 4 damage at each phase start, 3 turns.' },
    passive: 'Backstab: +40 crit when an ally is beside the target.',
    blurb: 'Fast feet, faster knives. Poisons what he cannot drop.',
  },
  lancer: {
    title: 'Lancer', hp: 32, atk: 12, def: 5, spd: 8, mov: 7, range: [1, 1],
    color: '#6cc4e8', cloak: '#24506b', weapon: 'lance',
    ability: { id: 'charge', name: 'Sable Charge', cd: 3, desc: '+6 damage and +20 hit after moving 3+ tiles.' },
    passive: 'Momentum: +1 damage per tile moved this turn (max +4).',
    blurb: 'Seven tiles of thunder. Point him and let go.',
  },
};

// The company: named heroes who level up across the campaign.
export const HEROES = [
  { id: 'bram',   name: 'Bram',   cls: 'knight', level: 1 },
  { id: 'sylvi',  name: 'Sylvi',  cls: 'archer', level: 1 },
  { id: 'odessa', name: 'Odessa', cls: 'mage',   level: 1 },
  { id: 'mira',   name: 'Mira',   cls: 'cleric', level: 1 },
  { id: 'fen',    name: 'Fen',    cls: 'rogue',  level: 1 },
  { id: 'kael',   name: 'Kael',   cls: 'lancer', level: 2, joinsAt: 2 },
];

// Enemy kinds. ai tags steer ai.js: 'rush' hunts the nearest hero, 'sniper'
// keeps its distance, 'support' heals, 'guard' holds its tile until provoked,
// 'boss' hunts the weakest hero and never retreats.
export const ENEMIES = {
  raider:  { title: 'Raider',       hp: 26, atk: 10, def: 3, spd: 5, mov: 5, range: [1, 1], color: '#c84b4b', cloak: '#5e2222', weapon: 'axe',    ai: 'rush',    xp: 30, gold: 40 },
  bowman:  { title: 'Ash Bowman',   hp: 21, atk: 10, def: 2, spd: 6, mov: 5, range: [2, 3], color: '#d08a4b', cloak: '#6b4423', weapon: 'bow',    ai: 'sniper',  xp: 34, gold: 45 },
  hexer:   { title: 'Hexer',        hp: 20, atk: 12, def: 1, spd: 6, mov: 5, range: [1, 2], color: '#9a5ce8', cloak: '#3d2461', weapon: 'staff',  ai: 'sniper',  xp: 40, gold: 60 },
  brute:   { title: 'Ogre Brute',   hp: 44, atk: 14, def: 5, spd: 3, mov: 4, range: [1, 1], color: '#8a9a4b', cloak: '#44511f', weapon: 'club',   ai: 'rush',    xp: 55, gold: 80 },
  wolf:    { title: 'Ash Wolf',     hp: 18, atk: 9,  def: 1, spd: 10, mov: 7, range: [1, 1], color: '#9aa4b0', cloak: '#4a5058', weapon: 'fang',   ai: 'rush',    xp: 26, gold: 20 },
  cultist: { title: 'Cult Acolyte', hp: 22, atk: 7,  def: 2, spd: 6, mov: 5, range: [1, 2], color: '#e8e0f0', cloak: '#5a4a6b', weapon: 'mace',   ai: 'support', xp: 38, gold: 55 },
  captain: { title: 'Raider Captain', hp: 38, atk: 13, def: 6, spd: 6, mov: 5, range: [1, 1], color: '#e84b6b', cloak: '#6b1d30', weapon: 'sword', ai: 'boss',    xp: 90, gold: 200 },
  warlord: { title: 'Warlord Vess', hp: 52, atk: 15, def: 7, spd: 7, mov: 6, range: [1, 1], color: '#ff5c3a', cloak: '#571f10', weapon: 'axe',    ai: 'boss',    xp: 140, gold: 400 },
  wraith:  { title: 'The Pale King', hp: 60, atk: 16, def: 5, spd: 8, mov: 6, range: [1, 2], color: '#cfe8ff', cloak: '#2d3d52', weapon: 'staff',  ai: 'boss',    xp: 200, gold: 800 },
};

// Campaign missions. map rows use TERRAIN keys; heroes deploy on `deploy`
// tiles, foes lists [kind, x, y, levelBonus]. objective: rout | boss |
// seize (stand on the fort) | defend (survive `turns`).
export const MISSIONS = [
  {
    name: 'Ember Ford', sub: 'Mission I — The river remembers',
    objective: 'rout', par: 6, reward: 300,
    brief: 'Raiders burned the toll-house at Ember Ford. Cross the river, break their line, and leave none standing on the far bank.',
    hint: 'Forests give +2 defence and +20 avoid. Hills extend an archer\'s range. Click a hero, then a blue tile to move.',
    map: [
      '....F...F...',
      '..F....H....',
      '.....~~..F..',
      '.V...~~.....',
      '.....==..#..',
      '..F..~~.....',
      '.....~~..F..',
      '.H...~~.....',
      '....F...F.H.',
    ],
    deploy: [[1, 3], [1, 4], [0, 4], [1, 5], [2, 4]],
    foes: [['raider', 8, 3, 0], ['raider', 9, 5, 0], ['bowman', 10, 2, 0], ['raider', 8, 6, 0], ['wolf', 10, 6, 0], ['bowman', 11, 4, 0]],
  },
  {
    name: 'Pinewood Ambush', sub: 'Mission II — Teeth in the trees',
    objective: 'rout', par: 7, reward: 380,
    brief: 'The pinewood road is a killing lane. Wolves circle in the dark between the trees — hold the road, use the shrine, and rout the pack.',
    hint: 'Fen\'s Venom Strike melts brutes over time. Odessa deals +3 to foes hiding in pinewood. Kael the lancer rides to join you.',
    map: [
      'FF..F..FF.F.',
      'F..rrr...F..',
      '..F.r.FF...F',
      '.F..r...H...',
      '....rrrrr.s.',
      '..F.r..FF...',
      '.F..r.F...F.',
      'F...r..H..F.',
      '.FF.r..FF...',
    ],
    deploy: [[4, 4], [3, 4], [4, 3], [4, 5], [5, 4], [2, 4]],
    foes: [['wolf', 8, 2, 1], ['wolf', 9, 6, 1], ['raider', 10, 4, 1], ['bowman', 9, 1, 1], ['brute', 10, 5, 1], ['raider', 8, 7, 1], ['hexer', 11, 3, 1]],
  },
  {
    name: 'The Sunken Bridge', sub: 'Mission III — Take the fort',
    objective: 'seize', par: 8, reward: 460,
    brief: 'Captain Morvane holds the bridge-fort and taxes every soul who crosses. Storm the span and seize the fort — or cut the captain down.',
    hint: 'Only Bram or Kael can seize the fort (end a turn standing on it). The bridge is a chokepoint: shieldwall matters.',
    map: [
      '...~~...F...',
      '.F.~~..H....',
      '...~~.......',
      '..F~~..F....',
      '...======#..',
      '..F~~..F....',
      '...~~.......',
      '.H.~~...F...',
      '...~~..H....',
    ],
    deploy: [[0, 4], [1, 4], [0, 3], [0, 5], [1, 3], [1, 5]],
    foes: [['raider', 7, 4, 2], ['bowman', 8, 2, 2], ['bowman', 8, 6, 2], ['brute', 9, 4, 2], ['captain', 10, 4, 2], ['hexer', 11, 3, 2], ['raider', 9, 7, 2]],
  },
  {
    name: 'Village of Bells', sub: 'Mission IV — Hold until dawn',
    objective: 'defend', turns: 6, par: 6, reward: 540,
    brief: 'The bell-village cannot run. Hold its green for six turns while the militia musters — every raider you drop buys the dawn.',
    hint: 'Villages heal 3 HP a turn. Mira\'s Dawn Aura and Mend keep the line alive; spend Fireball on clustered raiders.',
    map: [
      '..F....F....',
      '....H.......',
      '.F...VV..F..',
      '.....VV.....',
      '..r.rrrrr.r.',
      '.....VV.....',
      '.F...VV..F..',
      '....H.......',
      '..F....F....',
    ],
    deploy: [[5, 4], [4, 4], [6, 4], [5, 3], [5, 5], [3, 4]],
    foes: [['raider', 0, 1, 3], ['wolf', 0, 7, 3], ['raider', 11, 1, 3], ['wolf', 11, 7, 3], ['bowman', 11, 4, 3], ['brute', 0, 4, 3], ['hexer', 6, 0, 3], ['raider', 5, 8, 3]],
  },
  {
    name: 'The Ashen Stair', sub: 'Mission V — Warlord Vess',
    objective: 'boss', par: 9, reward: 700,
    brief: 'Warlord Vess camps on the ashfield stair, daring the Vale to climb. His acolytes mend his wounds — silence them first, then end him.',
    hint: 'Ashfield gives -10 avoid: nobody hides up there. Kill the cultists or Vess will out-heal your damage.',
    map: [
      'MM..aa..aaMM',
      'M...aa##aa.M',
      '....aaaa....',
      '.F..a..a..F.',
      '....F..F....',
      '..H......H..',
      '.F..s..s..F.',
      '....F..F....',
      '..F......F..',
    ],
    deploy: [[5, 8], [6, 8], [4, 8], [7, 8], [5, 7], [6, 7]],
    foes: [['warlord', 5, 1, 4], ['cultist', 4, 2, 4], ['cultist', 7, 2, 4], ['brute', 3, 3, 4], ['brute', 8, 3, 4], ['bowman', 2, 1, 4], ['bowman', 9, 1, 4], ['hexer', 6, 3, 4]],
  },
  {
    name: 'Heart of the Vale', sub: 'Mission VI — The Pale King',
    objective: 'boss', par: 10, reward: 1200,
    brief: 'The Pale King rises where the river bends, and the dead of every burned village march with him. One last battle for the Ashen Vale.',
    hint: 'The Pale King strikes at range 1-2 and hunts your weakest hero. Keep Mira behind Bram, and save Cleave for the swarm.',
    map: [
      '.F..M..M..F.',
      '...F.##.F...',
      '..H......H..',
      '.F..~~~~..F.',
      '....~==~....',
      '.F..~~~~..F.',
      '..H..ss..H..',
      '...F....F...',
      '.F........F.',
    ],
    deploy: [[5, 8], [6, 8], [4, 8], [7, 8], [3, 8], [8, 8]],
    foes: [['wraith', 5, 1, 5], ['hexer', 4, 2, 5], ['hexer', 7, 2, 5], ['brute', 3, 3, 5], ['brute', 8, 3, 5], ['wolf', 1, 5, 5], ['wolf', 10, 5, 5], ['cultist', 6, 1, 5], ['captain', 5, 3, 5]],
  },
];

// Shop between missions: permanent company upgrades bought with gold.
export const SHOP = [
  { id: 'whet', name: 'Whetstones', desc: '+1 attack for every hero', cost: 250, max: 3 },
  { id: 'mail', name: 'Sable Mail', desc: '+1 defence for every hero', cost: 250, max: 3 },
  { id: 'boots', name: 'Road Boots', desc: '+1 movement for every hero', cost: 400, max: 2 },
  { id: 'tonic', name: 'Ember Tonics', desc: '+4 max HP for every hero', cost: 300, max: 3 },
];

export const OBJECTIVE_TEXT = {
  rout: 'Rout the enemy — leave none standing',
  boss: 'Defeat the enemy commander',
  seize: 'Seize the fort (or defeat the captain)',
  defend: 'Defend the village green',
};
