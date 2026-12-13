// render.js — every screen: title, mission briefing, the battle board with
// its ranges / forecast / turn order, victory shop, defeat and help. It
// registers clickable buttons on state.buttons for main.js to hit-test.

import { GRID_W, GRID_H, TERRAIN, OBJECTIVE_TEXT, SHOP } from './data.js';
import { terrainAt, terrainChar, key } from './rules.js';
import { drawTile, drawUnit, drawValley, hash2 } from './sprites.js';

export const VIEW_W = 1280, VIEW_H = 720;
export const TILE = 62;
export const BOARD_X = 22, BOARD_Y = 96;
export const PANEL_X = 790, PANEL_W = 468;

const INK = '#f2ead8', DIM = '#b8b0a0', GOLD = '#ffd24c', BLUE = '#6cc4e8', RED = '#ff7a6b';
const PANEL = 'rgba(18,22,34,0.92)', EDGE = 'rgba(255,210,76,0.35)';

function rr(ctx, x, y, w, h, r = 12) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function panel(ctx, x, y, w, h, fill = PANEL) {
  rr(ctx, x, y, w, h); ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = EDGE; ctx.lineWidth = 1.4; ctx.stroke();
}
function text(ctx, str, x, y, size = 16, color = INK, align = 'left', weight = 600) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}
function wrap(ctx, str, x, y, maxW, size = 16, color = INK, lh = 22) {
  ctx.font = `500 ${size}px Georgia, serif`;
  const words = str.split(' ');
  let line = '', cy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) {
      text(ctx, line.trim(), x, cy, size, color, 'left', 500);
      line = ''; cy += lh;
    }
    line += word + ' ';
  }
  if (line.trim()) text(ctx, line.trim(), x, cy, size, color, 'left', 500);
  return cy;
}

function button(state, ctx, id, x, y, w, h, label, opts = {}) {
  const hover = state.mouse.x >= x && state.mouse.x <= x + w && state.mouse.y >= y && state.mouse.y <= y + h;
  const enabled = opts.enabled !== false;
  state.buttons.push({ id, x, y, w, h, enabled, data: opts.data });
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = !enabled ? 'rgba(60,64,78,0.7)'
    : opts.primary ? (hover ? '#e8a83c' : '#c98a2b')
    : hover ? 'rgba(80,96,140,0.95)' : 'rgba(42,52,80,0.92)';
  ctx.fill();
  ctx.strokeStyle = opts.primary ? '#ffe1a0' : 'rgba(180,200,240,0.45)';
  ctx.lineWidth = 1.4; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + (opts.sub ? -2 : 6), opts.size || 17,
    enabled ? (opts.primary ? '#2a1c08' : INK) : '#8a8fa0', 'center', 700);
  if (opts.sub) text(ctx, opts.sub, x + w / 2, y + h / 2 + 17, 12.5,
    enabled ? (opts.primary ? '#5a3d10' : DIM) : '#767b8c', 'center', 500);
  return hover;
}

function hpBar(ctx, x, y, w, unit, h = 7) {
  const frac = Math.max(0, unit.hp / unit.maxhp);
  rr(ctx, x, y, w, h, h / 2); ctx.fillStyle = 'rgba(8,10,16,0.8)'; ctx.fill();
  if (frac > 0) {
    rr(ctx, x + 1, y + 1, (w - 2) * frac, h - 2, (h - 2) / 2);
    ctx.fillStyle = frac > 0.5 ? '#6fd86f' : frac > 0.25 ? '#ffc44c' : '#ff5c4c';
    ctx.fill();
  }
}

export function draw(state, ctx) {
  state.buttons = [];
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake * 14, (Math.random() - 0.5) * state.shake * 10);
  }
  if (state.screen === 'title') drawTitle(state, ctx);
  else if (state.screen === 'brief') drawBrief(state, ctx);
  else if (state.screen === 'battle') drawBattle(state, ctx);
  else if (state.screen === 'victory') { drawBattle(state, ctx, true); drawVictory(state, ctx); }
  else if (state.screen === 'defeat') { drawBattle(state, ctx, true); drawDefeat(state, ctx); }
  else if (state.screen === 'campaignEnd') drawCampaignEnd(state, ctx);
  if (state.help) drawHelp(state, ctx);
  drawFx(state, ctx);
  ctx.restore();
}

// ---------------------------------------------------------------- title
function drawTitle(state, ctx) {
  drawValley(ctx, VIEW_W, VIEW_H, state.time);
  // Banner flag.
  const fx = 150, fy = 108;
  ctx.strokeStyle = '#3a2c1c'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(fx, fy + 300); ctx.lineTo(fx, fy); ctx.stroke();
  const wave = Math.sin(state.time * 2.2) * 7;
  ctx.fillStyle = '#232a3d';
  ctx.beginPath();
  ctx.moveTo(fx, fy + 6);
  ctx.quadraticCurveTo(fx + 90, fy - 8 + wave, fx + 178, fy + 16 + wave);
  ctx.lineTo(fx + 150, fy + 62 + wave * 0.6);
  ctx.lineTo(fx + 178, fy + 112 + wave);
  ctx.quadraticCurveTo(fx + 90, fy + 96, fx, fy + 112);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(fx + 72, fy + 56 + wave * 0.4, 21, 0, 7); ctx.fill();
  ctx.fillStyle = '#232a3d';
  ctx.beginPath(); ctx.arc(fx + 82, fy + 50 + wave * 0.4, 18, 0, 7); ctx.fill();

  text(ctx, 'SABLE BANNER', VIEW_W / 2 + 120, 168, 84, '#fff6e0', 'center', 800);
  text(ctx, 'T A C T I C S', VIEW_W / 2 + 120, 222, 40, GOLD, 'center', 700);
  text(ctx, 'Grid battles of the Ashen Vale — six missions, five heroes, one banner.', VIEW_W / 2 + 120, 258, 19, '#e8ddc4', 'center', 500);

  const bx = VIEW_W / 2 + 8, bw = 330;
  button(state, ctx, 'campaign', bx, 292, bw, 58, '⚔  Campaign', { primary: true, sub: '6 missions · heroes level up · shop between battles' });
  button(state, ctx, 'skirmish', bx, 362, bw, 50, 'Skirmish', { sub: 'One random battlefield, full company' });
  button(state, ctx, 'endless', bx, 424, bw, 50, 'Endless Waves', { sub: 'Hold the shrine field as long as you can' });
  button(state, ctx, 'help', bx, 486, bw, 44, 'How to Play  (H)');

  panel(ctx, 70, 470, 470, 196, 'rgba(14,18,30,0.82)');
  text(ctx, 'THE COMPANY', 94, 502, 15, GOLD, 'left', 700);
  const lines = [
    'Bram the Knight — a wall that walks, cleaves crowds',
    'Sylvi the Archer — range 3, piercing volleys from hills',
    'Odessa the Pyromancer — 3×3 fireballs, kindling forests',
    'Mira the Cleric — mends wounds, dawn aura heals allies',
    'Fen the Rogue — venom, backstabs, seven-tile sprints',
    'Kael the Lancer — joins in Mission II, charges like thunder',
  ];
  lines.forEach((l, i) => text(ctx, '•  ' + l, 94, 530 + i * 23, 15.5, INK, 'left', 500));

  // Hero lineup along the bottom-left ridge.
  state.titleHeroes.forEach((hero, i) => {
    drawUnit(ctx, hero, 120 + i * 88, 452 - Math.abs(i - 2.5) * 6, 92, state.time + i, {});
  });
  text(ctx, 'Mouse + keyboard · plays offline · M for sound', VIEW_W - 24, VIEW_H - 18, 13.5, 'rgba(240,230,210,0.75)', 'right', 500);
}

// ---------------------------------------------------------------- brief
function drawBrief(state, ctx) {
  drawValley(ctx, VIEW_W, VIEW_H, state.time);
  ctx.fillStyle = 'rgba(8,10,18,0.55)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const m = state.mission;
  panel(ctx, 90, 56, 700, 608);
  text(ctx, m.sub.toUpperCase(), 130, 112, 15, GOLD, 'left', 700);
  text(ctx, m.name, 130, 164, 52, '#fff6e0', 'left', 800);
  wrap(ctx, m.brief, 130, 212, 620, 19, INK, 28);
  text(ctx, 'OBJECTIVE', 130, 330, 14, GOLD, 'left', 700);
  text(ctx, '⚑  ' + OBJECTIVE_TEXT[m.objective] + (m.objective === 'defend' ? ` — survive ${m.turns} turns` : ''), 130, 360, 20, INK, 'left', 700);
  text(ctx, `Par ${m.par} turns   ·   Reward ${m.reward} gold   ·   Company gold ${state.gold}`, 130, 394, 16.5, DIM);
  panel(ctx, 130, 418, 620, 92, 'rgba(60,48,20,0.55)');
  text(ctx, 'TACTICIAN\'S NOTE', 150, 446, 13, GOLD, 'left', 700);
  wrap(ctx, m.hint, 150, 472, 582, 15.5, '#f2e2bc', 22);
  button(state, ctx, 'begin', 130, 540, 290, 62, '⚔  Begin Battle', { primary: true, size: 20 });
  button(state, ctx, 'title', 444, 540, 180, 62, '← Title');

  // Map preview + roster.
  panel(ctx, 826, 56, 364, 608);
  text(ctx, 'THE FIELD', 856, 96, 14, GOLD, 'left', 700);
  const s = 27, ox = 856, oy = 112;
  for (let y = 0; y < GRID_H; y++) for (let x = 0; x < GRID_W; x++) {
    drawTile(ctx, m.map[y][x], ox + x * s, oy + y * s, s, x, y, state.time);
  }
  for (const [kind, x, y] of m.foes) {
    ctx.fillStyle = '#ff5c4c';
    ctx.beginPath(); ctx.arc(ox + x * s + s / 2, oy + y * s + s / 2, 6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  for (const [x, y] of m.deploy) {
    ctx.fillStyle = '#5ac8ff';
    ctx.beginPath(); ctx.arc(ox + x * s + s / 2, oy + y * s + s / 2, 6, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  text(ctx, '● your company      ● the enemy', ox, oy + GRID_H * s + 26, 14, DIM);
  text(ctx, 'YOUR COMPANY', 856, 428, 14, GOLD, 'left', 700);
  state.rosterPreview.forEach((hero, i) => {
    const y = 452 + i * 34;
    drawUnit(ctx, hero, 878, y + 8, 44, state.time, {});
    text(ctx, `${hero.name} · ${hero.title}`, 906, y + 2, 16, INK, 'left', 700);
    text(ctx, `Lv ${hero.level}   HP ${hero.maxhp}   ATK ${hero.atk}   DEF ${hero.def}   MOV ${hero.mov}`, 906, y + 21, 13.5, DIM, 'left', 500);
  });
}

// ---------------------------------------------------------------- battle
function drawBattle(state, ctx, dimmed = false) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#141a2a'); grad.addColorStop(1, '#1d2a22');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  drawTopBar(state, ctx);
  drawBoard(state, ctx);
  drawSidePanel(state, ctx);

  if (state.banner && state.banner.t > 0) {
    const a = Math.min(1, state.banner.t * 2, (2.2 - state.banner.t) * 2 + 0.4);
    ctx.fillStyle = `rgba(10,12,20,${0.55 * a})`;
    ctx.fillRect(0, 300, VIEW_W, 118);
    ctx.strokeStyle = `rgba(255,210,76,${0.7 * a})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 300); ctx.lineTo(VIEW_W, 300);
    ctx.moveTo(0, 418); ctx.lineTo(VIEW_W, 418); ctx.stroke();
    ctx.globalAlpha = a;
    text(ctx, state.banner.text, VIEW_W / 2, 362, 52, state.banner.color || '#fff6e0', 'center', 800);
    if (state.banner.sub) text(ctx, state.banner.sub, VIEW_W / 2, 396, 19, DIM, 'center', 500);
    ctx.globalAlpha = 1;
  }
  if (dimmed) { ctx.fillStyle = 'rgba(6,8,14,0.45)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
}

function drawTopBar(state, ctx) {
  panel(ctx, 14, 12, VIEW_W - 28, 70, 'rgba(16,20,34,0.95)');
  text(ctx, '⚑ SABLE BANNER', 36, 56, 24, GOLD, 'left', 800);
  text(ctx, state.missionName, 320, 42, 20, INK, 'left', 700);
  text(ctx, state.objectiveText, 320, 66, 14.5, DIM, 'left', 500);
  const phaseLabel = state.phase === 'player' ? 'YOUR TURN' : 'ENEMY TURN';
  text(ctx, `Turn ${state.turn}`, 872, 42, 20, INK, 'center', 700);
  text(ctx, phaseLabel, 872, 66, 14.5, state.phase === 'player' ? BLUE : RED, 'center', 700);
  text(ctx, `🪙 ${state.gold} gold`, 1020, 42, 18, GOLD, 'center', 700);
  text(ctx, `${state.heroesAlive()} heroes · ${state.foesAlive()} foes`, 1020, 66, 14, DIM, 'center', 500);
  button(state, ctx, 'help', 1140, 24, 52, 46, '?', { size: 22 });
  button(state, ctx, 'mute', 1202, 24, 52, 46, state.muted ? '🔇' : '🔊', { size: 19 });
}

function drawBoard(state, ctx) {
  // Frame.
  rr(ctx, BOARD_X - 8, BOARD_Y - 8, GRID_W * TILE + 16, GRID_H * TILE + 16, 14);
  ctx.fillStyle = '#2a2118'; ctx.fill();
  ctx.strokeStyle = EDGE; ctx.lineWidth = 2; ctx.stroke();

  for (let y = 0; y < GRID_H; y++) for (let x = 0; x < GRID_W; x++) {
    drawTile(ctx, state.map[y][x], BOARD_X + x * TILE, BOARD_Y + y * TILE, TILE, x, y, state.time);
  }

  const tileRect = (x, y, fill) => {
    ctx.fillStyle = fill;
    ctx.fillRect(BOARD_X + x * TILE + 1, BOARD_Y + y * TILE + 1, TILE - 2, TILE - 2);
  };
  // Enemy danger zone (toggled with a foe selected / D key).
  if (state.danger) {
    for (const k of state.danger) {
      const [x, y] = k.split(',').map(Number);
      tileRect(x, y, 'rgba(255,60,50,0.16)');
    }
  }
  // Movement + attack ranges for the selected hero.
  if (state.moveTiles) {
    for (const node of state.moveTiles.values()) {
      tileRect(node.x, node.y, 'rgba(70,150,255,0.30)');
      ctx.strokeStyle = 'rgba(150,210,255,0.65)'; ctx.lineWidth = 1.4;
      ctx.strokeRect(BOARD_X + node.x * TILE + 2, BOARD_Y + node.y * TILE + 2, TILE - 4, TILE - 4);
    }
  }
  if (state.attackSet) {
    for (const k of state.attackSet) {
      const [x, y] = k.split(',').map(Number);
      tileRect(x, y, 'rgba(255,60,45,0.42)');
      ctx.strokeStyle = 'rgba(255,150,130,0.8)'; ctx.lineWidth = 1.6;
      ctx.strokeRect(BOARD_X + x * TILE + 2, BOARD_Y + y * TILE + 2, TILE - 4, TILE - 4);
    }
  }
  // Path preview dots.
  if (state.pathPreview && state.pathPreview.length > 1) {
    ctx.fillStyle = '#ffe9a3';
    for (const k of state.pathPreview) {
      const [x, y] = k.split(',').map(Number);
      ctx.beginPath();
      ctx.arc(BOARD_X + x * TILE + TILE / 2, BOARD_Y + y * TILE + TILE / 2, 5, 0, 7);
      ctx.fill();
    }
  }
  // Hover + keyboard cursor.
  const mark = (x, y, color, w) => {
    ctx.strokeStyle = color; ctx.lineWidth = w;
    ctx.strokeRect(BOARD_X + x * TILE + 2, BOARD_Y + y * TILE + 2, TILE - 4, TILE - 4);
  };
  if (state.hover) mark(state.hover.x, state.hover.y, 'rgba(255,255,255,0.85)', 2.2);
  if (state.cursor) mark(state.cursor.x, state.cursor.y, GOLD, 2.6);

  // Units, back row first.
  const units = [...state.units].filter((u) => u.alive).sort((a, b) => a.y - b.y);
  for (const unit of units) {
    const cx = BOARD_X + unit.x * TILE + TILE / 2 + (unit.px || 0);
    const cy = BOARD_Y + unit.y * TILE + TILE - 7 + (unit.py || 0);
    const dim = unit.side === 'hero' && unit.acted && state.phase === 'player';
    if (state.selected === unit) {
      ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2, 26, 9, 0, 0, 7); ctx.stroke();
      const pulse = 1 + Math.sin(state.time * 5) * 0.12;
      ctx.strokeStyle = 'rgba(255,210,76,0.5)';
      ctx.beginPath(); ctx.ellipse(cx, cy + 2, 26 * pulse, 9 * pulse, 0, 0, 7); ctx.stroke();
    }
    if (state.forecastTarget === unit) {
      ctx.strokeStyle = RED; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(cx, cy + 2, 26, 9, 0, 0, 7); ctx.stroke();
      text(ctx, '▼', cx, cy - 74 + Math.sin(state.time * 6) * 3, 20, RED, 'center', 800);
    }
    drawUnit(ctx, unit, cx, cy, TILE, state.time, { dim });
    // HP bar + level + status pips.
    hpBar(ctx, cx - 22, cy + 7, 44, unit, 7);
    text(ctx, `${unit.hp}`, cx, cy + 26, 12, '#fff', 'center', 800);
    if (unit.poison > 0) text(ctx, '☠', cx + 24, cy - 48, 15, '#8fe388', 'center', 800);
    if (unit.side === 'hero' && unit.cd === 0 && !unit.acted) {
      ctx.fillStyle = GOLD;
      ctx.beginPath(); ctx.arc(cx - 24, cy - 52, 4.5, 0, 7); ctx.fill();
    }
    if (unit.boss) text(ctx, '♛', cx, cy - 82, 19, GOLD, 'center', 800);
  }

  // Terrain tooltip under the board.
  const focus = state.hover || state.cursor;
  if (focus) {
    const t = terrainAt(state.map, focus.x, focus.y);
    const bits = [`${t.name}`];
    if (t.move >= 99) bits.push('impassable'); else bits.push(`move cost ${t.move}`);
    if (t.def) bits.push(`+${t.def} defence`);
    if (t.avo) bits.push(`${t.avo > 0 ? '+' : ''}${t.avo} avoid`);
    if (t.heal) bits.push(`heals ${t.heal}/turn`);
    if (t.range) bits.push('+1 ranged range');
    text(ctx, bits.join('  ·  '), BOARD_X, BOARD_Y + GRID_H * TILE + 34, 15, DIM, 'left', 500);
  }
  text(ctx, 'Tab next hero · E end turn · D danger zone · Esc cancel · H help',
    BOARD_X + GRID_W * TILE, BOARD_Y + GRID_H * TILE + 34, 13.5, 'rgba(184,176,160,0.8)', 'right', 500);
}

function statRow(ctx, label, value, x, y, color = INK) {
  text(ctx, label, x, y, 14, DIM, 'left', 600);
  text(ctx, String(value), x + 92, y, 16, color, 'right', 800);
}

function drawSidePanel(state, ctx) {
  const x = PANEL_X, w = PANEL_W;
  panel(ctx, x, 96, w, 566);

  // Turn order strip: fastest first, acted units dimmed.
  text(ctx, 'TURN ORDER', x + 22, 126, 13, GOLD, 'left', 700);
  const order = [...state.units].filter((u) => u.alive).sort((a, b) => b.spd - a.spd);
  order.slice(0, 14).forEach((unit, i) => {
    const cx = x + 40 + i * 31, cy = 156;
    const done = unit.side === 'hero' ? unit.acted : state.phase === 'player';
    ctx.fillStyle = unit.side === 'hero' ? 'rgba(50,110,160,0.55)' : 'rgba(160,60,50,0.55)';
    rr(ctx, cx - 14, cy - 20, 28, 34, 7); ctx.fill();
    if (state.selected === unit) { ctx.strokeStyle = GOLD; ctx.lineWidth = 2.2; rr(ctx, cx - 14, cy - 20, 28, 34, 7); ctx.stroke(); }
    drawUnit(ctx, unit, cx, cy + 12, 40, state.time, { dim: done });
  });

  const unit = state.selected || state.hoverUnit;
  let y = 196;
  if (unit) {
    panel(ctx, x + 16, y, w - 32, 182, 'rgba(28,34,54,0.9)');
    drawUnit(ctx, unit, x + 70, y + 112, 112, state.time, {});
    text(ctx, unit.name, x + 146, y + 40, 27, unit.side === 'hero' ? '#cfe8ff' : '#ffd0c4', 'left', 800);
    text(ctx, `${unit.title} · Level ${unit.level}${unit.boss ? ' · ♛ Commander' : ''}`, x + 146, y + 64, 15, DIM);
    hpBar(ctx, x + 146, y + 76, 182, unit, 13);
    text(ctx, `${unit.hp} / ${unit.maxhp} HP`, x + 146, y + 108, 15, INK, 'left', 700);
    if (unit.side === 'hero') {
      const xpFrac = unit.xp / 100;
      rr(ctx, x + 146, y + 116, 140, 7, 3); ctx.fillStyle = 'rgba(8,10,16,0.8)'; ctx.fill();
      rr(ctx, x + 147, y + 117, 138 * xpFrac, 5, 2); ctx.fillStyle = BLUE; ctx.fill();
      text(ctx, `XP ${unit.xp}/100`, x + 292, y + 123, 12.5, DIM);
    }
    if (unit.poison > 0) text(ctx, `☠ Poisoned (${unit.poison} turns)`, x + 146, y + 142, 14, '#8fe388', 'left', 700);
    const sx = x + 352;
    statRow(ctx, 'ATK', unit.atk, sx, y + 42);
    statRow(ctx, 'DEF', unit.def, sx, y + 66);
    statRow(ctx, 'SPD', unit.spd, sx, y + 90);
    statRow(ctx, 'MOV', unit.mov, sx, y + 114);
    statRow(ctx, 'RANGE', unit.range[0] === unit.range[1] ? unit.range[0] : `${unit.range[0]}-${unit.range[1]}`, sx, y + 138);
    if (unit.ability) {
      text(ctx, `★ ${unit.ability.name}${unit.cd > 0 ? `  (ready in ${unit.cd})` : '  (ready!)'}`, x + 24, y + 156, 15.5, unit.cd === 0 ? GOLD : DIM, 'left', 700);
      text(ctx, unit.ability.desc, x + 24, y + 175, 13.5, DIM, 'left', 500);
    } else if (unit.side === 'foe') {
      const habits = { rush: 'Hunts your nearest hero.', sniper: 'Keeps its distance and shoots.', support: 'Mends wounded allies.', boss: 'Hunts your weakest hero. Relentless.', guard: 'Holds its ground.' };
      text(ctx, habits[unit.ai] || '', x + 24, y + 164, 14.5, DIM, 'left', 500);
    }
    y += 196;
  } else {
    panel(ctx, x + 16, y, w - 32, 120, 'rgba(28,34,54,0.9)');
    text(ctx, state.phase === 'player' ? 'Choose a hero' : 'The enemy moves…', x + 36, y + 48, 24, INK, 'left', 800);
    wrap(ctx, state.phase === 'player'
      ? 'Click a hero to see blue movement tiles and red attack tiles. Hover an enemy to preview the fight before you commit.'
      : 'Watch their lines: snipers keep distance, acolytes mend, commanders hunt your weakest.',
      x + 36, y + 80, w - 72, 15.5, DIM, 22);
    y += 136;
  }

  // Damage forecast.
  if (state.forecast && state.selected && state.forecastTarget) {
    const f = state.forecast, att = state.selected, def = state.forecastTarget;
    panel(ctx, x + 16, y, w - 32, 116, 'rgba(70,30,26,0.85)');
    text(ctx, '⚔  BATTLE FORECAST', x + 36, y + 32, 14, '#ffb09a', 'left', 700);
    text(ctx, `${att.name} → ${def.name}`, x + 36, y + 62, 20, INK, 'left', 800);
    const dmgTxt = `${f.dmg}${f.strikes > 1 ? ' ×2' : ''} dmg · ${f.hit}% hit · ${f.crit}% crit`;
    text(ctx, dmgTxt, x + 36, y + 90, 17, f.lethal ? '#8fe388' : GOLD, 'left', 800);
    if (f.lethal) text(ctx, 'LETHAL', x + w - 40, y + 62, 17, '#8fe388', 'right', 800);
    const counterTxt = f.counter
      ? `Counter: ${f.counter.dmg}${f.counter.strikes > 1 ? ' ×2' : ''} dmg · ${f.counter.hit}% hit`
      : 'No counterattack — out of their range';
    text(ctx, counterTxt, x + 36, y + 106, 14.5, f.counter ? RED : DIM, 'left', 600);
    if (f.notes.length) text(ctx, f.notes.join(' · '), x + w - 40, y + 106, 12.5, DIM, 'right', 500);
    y += 128;
  }

  // Action buttons.
  const canAct = state.phase === 'player' && !state.busy && !state.over;
  const sel = state.selected;
  if (sel && sel.side === 'hero' && !sel.acted && canAct) {
    const abilityReady = sel.cd === 0;
    button(state, ctx, 'ability', x + 16, y, 212, 48,
      state.abilityArmed ? '★ Choose target…' : `★ ${sel.ability.name}`,
      { enabled: abilityReady, sub: abilityReady ? 'special ability' : `ready in ${sel.cd} turns`, size: 16 });
    button(state, ctx, 'wait', x + 240, y, 100, 48, 'Wait', { sub: 'end unit' });
    button(state, ctx, 'undo', x + 352, y, 100, 48, '↩ Undo', { enabled: !!state.undoPoint, sub: 'take back move' });
    y += 60;
  }
  button(state, ctx, 'endTurn', x + 16, 596, 212, 50, 'End Turn  (E)',
    { primary: canAct, enabled: canAct, size: 18 });
  button(state, ctx, 'danger', x + 240, 596, 212, 50, state.danger ? 'Hide Danger Zone' : 'Danger Zone  (D)',
    { enabled: canAct, size: 16 });

  // Battle log.
  const logY = y + 10;
  if (logY < 500) {
    text(ctx, 'BATTLE LOG', x + 22, logY, 12.5, GOLD, 'left', 700);
    const lines = state.log.slice(-4);
    lines.forEach((line, i) => {
      text(ctx, line, x + 22, logY + 22 + i * 20, 14, i === lines.length - 1 ? INK : DIM, 'left', 500);
    });
  }
}

// ---------------------------------------------------------------- victory
function drawVictory(state, ctx) {
  const x = 300, y = 66, w = 680, h = 588;
  panel(ctx, x, y, w, h, 'rgba(16,22,36,0.97)');
  text(ctx, '★  VICTORY  ★', x + w / 2, y + 70, 48, GOLD, 'center', 800);
  text(ctx, state.victoryLine || 'The field is yours.', x + w / 2, y + 104, 18, INK, 'center', 500);
  const stars = state.stars || 1;
  text(ctx, '★'.repeat(stars) + '☆'.repeat(3 - stars), x + w / 2, y + 146, 36, GOLD, 'center', 800);
  text(ctx, `Turns ${state.turn} (par ${state.par})   ·   Heroes standing ${state.heroesAlive()}/${state.heroesTotal}` +
    `   ·   Spoils +${state.spoils} gold`, x + w / 2, y + 178, 16, DIM, 'center', 600);
  text(ctx, `Company gold: 🪙 ${state.gold}`, x + w / 2, y + 206, 19, GOLD, 'center', 800);

  if (state.mode === 'campaign' && !state.campaignDone) {
    text(ctx, 'COMPANY UPGRADES — permanent, apply to every hero', x + 44, y + 248, 13.5, GOLD, 'left', 700);
    SHOP.forEach((item, i) => {
      const iy = y + 264 + i * 58;
      const owned = state.upgrades[item.id] || 0;
      panel(ctx, x + 44, iy, w - 88, 50, 'rgba(34,42,66,0.9)');
      text(ctx, `${item.name}  ${'●'.repeat(owned)}${'○'.repeat(item.max - owned)}`, x + 64, iy + 22, 17, INK, 'left', 700);
      text(ctx, item.desc, x + 64, iy + 41, 13.5, DIM, 'left', 500);
      button(state, ctx, 'buy', x + w - 196, iy + 7, 132, 36,
        owned >= item.max ? 'MAX' : `🪙 ${item.cost}`,
        { enabled: owned < item.max && state.gold >= item.cost, data: item.id, size: 16 });
    });
    button(state, ctx, 'next', x + 44, y + h - 76, 360, 56, 'Next Mission  →', { primary: true, size: 19 });
    button(state, ctx, 'title', x + 424, y + h - 76, 212, 56, 'Title');
  } else {
    const label = state.mode === 'endless' ? `You held for ${state.wave} waves!`
      : state.campaignDone ? 'The Ashen Vale is free.' : 'A fine skirmish, well fought.';
    text(ctx, label, x + w / 2, y + 270, 24, INK, 'center', 700);
    wrap(ctx, state.mode === 'endless'
      ? 'The banner still flies over the shrine field. Gather the company and try to hold one wave longer.'
      : 'Every hero who stood today is remembered in the Vale\'s songs. The banner rests — for now.',
      x + 90, y + 316, w - 180, 17, DIM, 26);
    button(state, ctx, 'again', x + 120, y + h - 110, 260, 56, 'Play Again', { primary: true, size: 19 });
    button(state, ctx, 'title', x + 404, y + h - 110, 160, 56, 'Title');
  }
}

function drawDefeat(state, ctx) {
  const x = 340, y = 170, w = 600, h = 360;
  panel(ctx, x, y, w, h, 'rgba(30,16,20,0.97)');
  text(ctx, 'THE BANNER FALLS', x + w / 2, y + 84, 44, RED, 'center', 800);
  wrap(ctx, state.defeatLine || 'The company is broken on the field. But banners have been raised again from worse — regroup, rethink the terrain, and try once more.',
    x + 60, y + 136, w - 120, 18, INK, 27);
  text(ctx, `Survived to turn ${state.turn} · ${state.kills} foes felled`, x + w / 2, y + 236, 16, DIM, 'center', 600);
  button(state, ctx, 'retry', x + 70, y + h - 96, 240, 58, '↻  Try Again', { primary: true, size: 19 });
  button(state, ctx, 'title', x + 334, y + h - 96, 196, 58, 'Title');
}

function drawCampaignEnd(state, ctx) {
  drawValley(ctx, VIEW_W, VIEW_H, state.time);
  ctx.fillStyle = 'rgba(8,10,18,0.5)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'THE VALE IS FREE', VIEW_W / 2, 210, 64, '#fff6e0', 'center', 800);
  text(ctx, '★'.repeat(Math.min(18, state.totalStars)) + `  ${state.totalStars} / 18 stars`, VIEW_W / 2, 266, 26, GOLD, 'center', 800);
  wrap(ctx, 'Six battles, one banner. Bram\'s shield, Sylvi\'s arrows, Odessa\'s fire, Mira\'s prayers, Fen\'s venom and Kael\'s thunder carried the Ashen Vale from Ember Ford to the Pale King\'s fall. The songs will get the details wrong. The company knows.',
    VIEW_W / 2 - 380, 330, 760, 19, INK, 29);
  state.titleHeroes.forEach((hero, i) => {
    drawUnit(ctx, hero, VIEW_W / 2 - 220 + i * 88, 560, 96, state.time + i, {});
  });
  button(state, ctx, 'title', VIEW_W / 2 - 150, 600, 300, 56, 'Return to Title', { primary: true, size: 19 });
}

function drawHelp(state, ctx) {
  ctx.fillStyle = 'rgba(6,8,14,0.72)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const x = 240, y = 60, w = 800, h = 600;
  panel(ctx, x, y, w, h, 'rgba(16,22,36,0.98)');
  text(ctx, 'HOW TO PLAY', x + w / 2, y + 56, 36, GOLD, 'center', 800);
  const rows = [
    ['Select a hero', 'Click them (or Tab). Blue tiles are movement, red tiles are attack range.'],
    ['Move', 'Click a blue tile. Terrain costs matter: pinewood and hills cost 2, rivers and crags block.'],
    ['Attack', 'After moving (or before), click a red enemy. The forecast shows damage, hit, crit and the counter — click again to strike.'],
    ['Abilities', 'Each hero has a signature ★ ability on cooldown: Cleave, Piercing Volley, Fireball, Mend, Venom, Sable Charge.'],
    ['Terrain', 'Pinewood +2 def/+20 avoid · Hill +1 range for archers · Fort & village heal · Ashfield -10 avoid · Shrine heals 6.'],
    ['Speed', 'A unit 4+ SPD faster strikes twice. Rogues crit +40 when an ally flanks the target.'],
    ['Enemy AI', 'Raiders rush, bowmen keep distance, acolytes mend, commanders hunt your weakest. Press D for the danger zone.'],
    ['Win', 'Rout the foe, fell the commander, seize the fort, or hold the village — each mission says which. Heroes level up and keep XP.'],
    ['Keys', 'Arrows/WASD cursor · Enter select · Tab next hero · E end turn · D danger · Esc cancel · M mute · H help'],
  ];
  rows.forEach(([k, v], i) => {
    const ry = y + 104 + i * 50;
    text(ctx, k, x + 44, ry, 17, GOLD, 'left', 800);
    wrap(ctx, v, x + 200, ry, w - 244, 15.5, INK, 21);
  });
  button(state, ctx, 'closeHelp', x + w / 2 - 110, y + h - 68, 220, 48, 'Close  (H)', { primary: true });
}

function drawFx(state, ctx) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 2));
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const pr of state.projectiles) {
    ctx.strokeStyle = pr.color; ctx.lineWidth = 3; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pr.x - pr.vx * 0.05, pr.y - pr.vy * 0.05);
    ctx.lineTo(pr.x, pr.y); ctx.stroke();
    ctx.fillStyle = pr.color;
    ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.size, 0, 7); ctx.fill();
  }
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    text(ctx, f.text, f.x, f.y, f.size || 24, f.color, 'center', 800);
  }
  ctx.globalAlpha = 1;
}
