// sprites.js — all of the art, drawn from code on canvas: terrain tiles
// (pinewood, river, bridge, fort, village, crag, ashfield, shrine) and
// every unit's little painted figure with its class weapon. No image files.

export function hash2(x, y) {
  let h = (x * 374761393 + y * 668265263) ^ 0x5bf03635;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

const GRASS = ['#4a7a45', '#527f47', '#45703f', '#59854b'];

export function drawTile(ctx, ch, x, y, s, gx, gy, time) {
  const h = hash2(gx, gy);
  // Base ground.
  let base = GRASS[Math.floor(h * 4)];
  if (ch === 'a') base = h > 0.5 ? '#5a5049' : '#52473f';
  if (ch === 'r') base = '#8a7a5c';
  if (ch === '~') base = '#2d5a7a';
  if (ch === 'M') base = '#6b6f78';
  if (ch === '#') base = '#7a7f8a';
  if (ch === 'V') base = '#5d8148';
  ctx.fillStyle = base;
  ctx.fillRect(x, y, s, s);
  // Checker shading so the grid reads at a glance.
  if ((gx + gy) % 2 === 0) { ctx.fillStyle = 'rgba(255,255,240,0.045)'; ctx.fillRect(x, y, s, s); }
  else { ctx.fillStyle = 'rgba(0,0,0,0.05)'; ctx.fillRect(x, y, s, s); }

  // Grass tufts / ash cracks / road stones.
  ctx.strokeStyle = 'rgba(20,40,18,0.35)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i++) {
    const tx = x + 6 + hash2(gx * 7 + i, gy) * (s - 12);
    const ty = y + 8 + hash2(gx, gy * 7 + i) * (s - 14);
    if (ch === '.' || ch === 'F' || ch === 'H' || ch === 'V' || ch === 's') {
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx - 2, ty - 5);
      ctx.moveTo(tx + 3, ty); ctx.lineTo(tx + 4, ty - 6); ctx.stroke();
    } else if (ch === 'a') {
      ctx.strokeStyle = 'rgba(255,110,50,0.5)';
      ctx.beginPath(); ctx.moveTo(tx - 5, ty); ctx.lineTo(tx, ty + 2); ctx.lineTo(tx + 6, ty - 1); ctx.stroke();
      ctx.strokeStyle = 'rgba(20,40,18,0.35)';
    } else if (ch === 'r') {
      ctx.fillStyle = 'rgba(60,50,35,0.35)';
      ctx.beginPath(); ctx.ellipse(tx, ty, 4.5, 3, h * 3, 0, 7); ctx.fill();
    }
  }

  if (ch === '~') {
    const grad = ctx.createLinearGradient(x, y, x, y + s);
    grad.addColorStop(0, '#35688c'); grad.addColorStop(1, '#244d6b');
    ctx.fillStyle = grad; ctx.fillRect(x, y, s, s);
    ctx.strokeStyle = 'rgba(190,230,255,0.55)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = y + 12 + i * 18 + Math.sin(time * 1.6 + gx + i * 2) * 2.5;
      ctx.beginPath();
      ctx.moveTo(x + 6, wy);
      ctx.quadraticCurveTo(x + s / 2, wy - 5, x + s - 6, wy);
      ctx.stroke();
    }
  }
  if (ch === '=') {
    ctx.fillStyle = '#2d5a7a'; ctx.fillRect(x, y, s, s);
    ctx.fillStyle = '#9a7448'; ctx.fillRect(x, y + 7, s, s - 14);
    ctx.fillStyle = '#7d5c36';
    for (let i = 0; i < 4; i++) ctx.fillRect(x + 4 + i * (s / 4), y + 7, 3, s - 14);
    ctx.fillStyle = '#6b4c2a';
    ctx.fillRect(x, y + 4, s, 5); ctx.fillRect(x, y + s - 9, s, 5);
  }
  if (ch === 'F') {
    const trees = [[0.3, 0.62, 1], [0.68, 0.55, 0.85], [0.5, 0.34, 0.7]];
    for (const [fx, fy, sc] of trees) {
      const tx = x + s * fx, ty = y + s * fy, th = s * 0.52 * sc;
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath(); ctx.ellipse(tx, ty + 3, th * 0.34, th * 0.12, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#5a4028'; ctx.fillRect(tx - 2.5, ty - th * 0.18, 5, th * 0.2);
      for (let layer = 0; layer < 3; layer++) {
        const w = th * (0.62 - layer * 0.15), ly = ty - th * (0.12 + layer * 0.26);
        ctx.fillStyle = ['#2c5a34', '#35703f', '#3f8449'][layer];
        ctx.beginPath();
        ctx.moveTo(tx - w / 2, ly); ctx.lineTo(tx + w / 2, ly); ctx.lineTo(tx, ly - th * 0.42);
        ctx.closePath(); ctx.fill();
      }
    }
  }
  if (ch === 'H') {
    ctx.fillStyle = '#7a8a52';
    ctx.beginPath(); ctx.ellipse(x + s / 2, y + s * 0.66, s * 0.42, s * 0.3, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#93a562';
    ctx.beginPath(); ctx.ellipse(x + s / 2, y + s * 0.6, s * 0.3, s * 0.22, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#8d929c';
    ctx.beginPath();
    ctx.moveTo(x + s * 0.34, y + s * 0.52); ctx.lineTo(x + s * 0.48, y + s * 0.3);
    ctx.lineTo(x + s * 0.62, y + s * 0.52); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c9ced6';
    ctx.beginPath();
    ctx.moveTo(x + s * 0.43, y + s * 0.38); ctx.lineTo(x + s * 0.48, y + s * 0.3);
    ctx.lineTo(x + s * 0.54, y + s * 0.38); ctx.closePath(); ctx.fill();
  }
  if (ch === 'M') {
    ctx.fillStyle = '#565b66';
    ctx.beginPath();
    ctx.moveTo(x + 2, y + s - 3); ctx.lineTo(x + s * 0.5, y + 4); ctx.lineTo(x + s - 2, y + s - 3);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6e747f';
    ctx.beginPath();
    ctx.moveTo(x + s * 0.5, y + 4); ctx.lineTo(x + s - 2, y + s - 3); ctx.lineTo(x + s * 0.5, y + s - 3);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8edf4';
    ctx.beginPath();
    ctx.moveTo(x + s * 0.4, y + s * 0.24); ctx.lineTo(x + s * 0.5, y + 4);
    ctx.lineTo(x + s * 0.6, y + s * 0.24); ctx.lineTo(x + s * 0.53, y + s * 0.19);
    ctx.lineTo(x + s * 0.47, y + s * 0.26); ctx.closePath(); ctx.fill();
  }
  if (ch === '#') {
    ctx.fillStyle = '#8a8f9a'; ctx.fillRect(x + 5, y + 14, s - 10, s - 18);
    ctx.fillStyle = '#767b88';
    for (let i = 0; i < 4; i++) ctx.fillRect(x + 6 + i * ((s - 12) / 4), y + 6, (s - 12) / 4 - 3, 10);
    ctx.fillStyle = '#5d626e'; ctx.fillRect(x + s / 2 - 7, y + s - 24, 14, 20);
    ctx.fillStyle = '#3a3f4a'; ctx.fillRect(x + s / 2 - 5, y + s - 22, 10, 18);
    // Banner over the gate.
    ctx.fillStyle = '#c84b4b';
    ctx.beginPath();
    ctx.moveTo(x + s / 2 - 8, y + 16); ctx.lineTo(x + s / 2 + 8, y + 16);
    ctx.lineTo(x + s / 2 + 8, y + 30); ctx.lineTo(x + s / 2, y + 25); ctx.lineTo(x + s / 2 - 8, y + 30);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(x + s / 2, y + 21, 3, 0, 7); ctx.fill();
  }
  if (ch === 'V') {
    const hx = x + s * 0.5, hy = y + s * 0.62;
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(hx, hy + s * 0.26, s * 0.34, s * 0.1, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#e4d3ac'; ctx.fillRect(hx - s * 0.28, hy - s * 0.12, s * 0.56, s * 0.36);
    ctx.fillStyle = '#a8542e';
    ctx.beginPath();
    ctx.moveTo(hx - s * 0.36, hy - s * 0.12); ctx.lineTo(hx + s * 0.36, hy - s * 0.12);
    ctx.lineTo(hx, hy - s * 0.42); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6b4c2a'; ctx.fillRect(hx - 5, hy + s * 0.02, 10, s * 0.22);
    ctx.fillStyle = '#ffe9a3';
    ctx.fillRect(hx - s * 0.22, hy - s * 0.04, 7, 7); ctx.fillRect(hx + s * 0.14, hy - s * 0.04, 7, 7);
  }
  if (ch === 's') {
    ctx.fillStyle = 'rgba(160,230,255,0.16)';
    ctx.beginPath(); ctx.arc(x + s / 2, y + s / 2, s * 0.4 + Math.sin(time * 2 + gx) * 2, 0, 7); ctx.fill();
    ctx.fillStyle = '#9aa4b4';
    for (const [fx, fh] of [[0.3, 0.4], [0.5, 0.55], [0.7, 0.36]]) {
      rr(ctx, x + s * fx - 5, y + s * (0.85 - fh), 10, s * fh, 4); ctx.fill();
    }
    ctx.fillStyle = '#cfeeff';
    ctx.beginPath(); ctx.arc(x + s / 2, y + s * 0.34, 4 + Math.sin(time * 3) * 1.2, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(10,16,12,0.28)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
}

// One painted figure. (cx, cy) is the feet centre; s is the tile size.
// opts: {dim, selected, facing: 1|-1, ghost}
export function drawUnit(ctx, unit, cx, cy, s, time, opts = {}) {
  const bob = Math.sin(time * 2.4 + unit.bobSeed) * s * 0.02;
  const big = unit.kind === 'brute' || unit.boss ? 1.16 : 1;
  const u = (s / 62) * big;
  ctx.save();
  ctx.translate(cx + (unit.lungeX || 0), cy + bob + (unit.lungeY || 0));
  if (opts.dim) ctx.globalAlpha = 0.55;

  // Team ring + shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath(); ctx.ellipse(0, 2 * u, 17 * u, 5.5 * u, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = unit.side === 'hero' ? 'rgba(90,200,255,0.9)' : 'rgba(255,90,80,0.9)';
  ctx.lineWidth = 2.4 * u;
  ctx.beginPath(); ctx.ellipse(0, 2 * u, 17 * u, 5.5 * u, 0, 0, 7); ctx.stroke();

  if (unit.weapon === 'fang') { drawWolf(ctx, unit, u); ctx.restore(); return; }

  const face = opts.facing || (unit.side === 'hero' ? 1 : -1);
  // Cloak body: broad shoulders, tapered hem, a darker inner robe.
  const grad = ctx.createLinearGradient(0, -44 * u, 0, 0);
  grad.addColorStop(0, unit.color); grad.addColorStop(1, unit.cloak);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-14 * u, 0);
  ctx.quadraticCurveTo(-16 * u, -20 * u, -13 * u, -33 * u);
  ctx.quadraticCurveTo(-7 * u, -39 * u, 0, -39 * u);
  ctx.quadraticCurveTo(7 * u, -39 * u, 13 * u, -33 * u);
  ctx.quadraticCurveTo(16 * u, -20 * u, 14 * u, 0);
  ctx.quadraticCurveTo(0, 4 * u, -14 * u, 0);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.4 * u; ctx.stroke();
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.moveTo(-5 * u, -38 * u); ctx.lineTo(5 * u, -38 * u);
  ctx.lineTo(8 * u, 0); ctx.lineTo(-8 * u, 0);
  ctx.closePath(); ctx.fill();
  // Arms in sleeves, hands at the belt line.
  ctx.strokeStyle = unit.cloak; ctx.lineWidth = 7 * u; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-12 * u, -32 * u); ctx.quadraticCurveTo(-17 * u, -20 * u, -13 * u, -11 * u); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12 * u, -32 * u); ctx.quadraticCurveTo(17 * u, -20 * u, 14 * u, -12 * u); ctx.stroke();
  ctx.fillStyle = unit.cls === 'wraith' ? '#dfeaf2' : '#f0c49a';
  ctx.beginPath(); ctx.arc(-13 * u, -10 * u, 3.4 * u, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(14 * u, -11 * u, 3.4 * u, 0, 7); ctx.fill();
  // Scarf / collar in the team colour.
  ctx.fillStyle = unit.side === 'hero' ? '#3a7ab8' : '#a83a32';
  ctx.beginPath(); ctx.ellipse(0, -37 * u, 8.5 * u, 3.6 * u, 0, 0, 7); ctx.fill();
  // Belt + chest emblem.
  ctx.fillStyle = 'rgba(40,26,14,0.85)'; ctx.fillRect(-10 * u, -17 * u, 20 * u, 4 * u);
  ctx.fillStyle = '#ffd98a'; ctx.fillRect(-2.5 * u, -17 * u, 5 * u, 4 * u);
  ctx.fillStyle = 'rgba(255,240,200,0.9)';
  ctx.beginPath(); ctx.arc(0, -29 * u, 3.4 * u, 0, 7); ctx.fill();
  // Pauldrons for the armoured.
  if (['knight', 'lancer', 'captain', 'warlord'].includes(unit.cls)) {
    ctx.fillStyle = '#c9ced6';
    for (const sx of [-11, 11]) { ctx.beginPath(); ctx.arc(sx * u, -34 * u, 6 * u, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#9aa2ae';
    for (const sx of [-11, 11]) { ctx.beginPath(); ctx.arc(sx * u, -35 * u, 4 * u, 0, 7); ctx.fill(); }
  }
  // Head.
  const skin = unit.cls === 'wraith' ? '#dfeaf2' : '#f0c49a';
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(0, -44 * u, 9.5 * u, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.2 * u; ctx.stroke();
  // Hair / hood / helm by class.
  ctx.fillStyle = unit.cloak;
  if (['mage', 'hexer', 'cleric', 'cultist', 'rogue', 'wraith'].includes(unit.cls)) {
    ctx.beginPath(); ctx.arc(0, -46 * u, 11.5 * u, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-11.5 * u, -46 * u); ctx.lineTo(0, -62 * u); ctx.lineTo(11.5 * u, -46 * u);
    ctx.quadraticCurveTo(0, -52 * u, -11.5 * u, -46 * u); ctx.fill();
  } else if (['knight', 'captain', 'warlord'].includes(unit.cls)) {
    ctx.fillStyle = '#b8bec9';
    ctx.beginPath(); ctx.arc(0, -45 * u, 10.5 * u, Math.PI, 0); ctx.fill();
    ctx.fillRect(-10.5 * u, -45 * u, 21 * u, 3.5 * u);
    ctx.fillStyle = unit.color; // plume
    ctx.beginPath();
    ctx.moveTo(-2 * u, -55 * u); ctx.quadraticCurveTo(8 * u * face, -60 * u, 12 * u * face, -50 * u);
    ctx.quadraticCurveTo(5 * u * face, -52 * u, 1 * u, -50 * u); ctx.closePath(); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(0, -47 * u, 9.8 * u, Math.PI * 0.9, Math.PI * 2.1); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-8 * u, -40 * u, 3.5 * u, 7 * u, 0.2, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(8 * u, -40 * u, 3.5 * u, 7 * u, -0.2, 0, 7); ctx.fill();
  }
  if (unit.boss) { // crown of the commander
    ctx.fillStyle = '#ffd24c';
    ctx.beginPath();
    ctx.moveTo(-8 * u, -54 * u); ctx.lineTo(-8 * u, -61 * u); ctx.lineTo(-3 * u, -56 * u);
    ctx.lineTo(0, -63 * u); ctx.lineTo(3 * u, -56 * u); ctx.lineTo(8 * u, -61 * u); ctx.lineTo(8 * u, -54 * u);
    ctx.closePath(); ctx.fill();
  }
  // Eyes.
  ctx.fillStyle = unit.cls === 'wraith' ? '#7ad0ff' : '#26201a';
  ctx.beginPath(); ctx.arc(-3.4 * u, -44 * u, 1.5 * u, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(3.4 * u, -44 * u, 1.5 * u, 0, 7); ctx.fill();

  drawWeapon(ctx, unit, u, face, time);

  if (unit.flash > 0) {
    ctx.globalAlpha = Math.min(0.75, unit.flash * 2.4);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, -30 * u, 20 * u, 0, 7); ctx.fill();
    ctx.globalAlpha = opts.dim ? 0.55 : 1;
  }
  ctx.restore();
}

function drawWolf(ctx, unit, u) {
  ctx.fillStyle = '#7d8794';
  ctx.beginPath(); ctx.ellipse(0, -15 * u, 19 * u, 10 * u, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#98a2ae';
  ctx.beginPath(); ctx.ellipse(-3 * u, -18 * u, 14 * u, 7 * u, 0, 0, 7); ctx.fill();
  // Legs + tail.
  ctx.fillStyle = '#6b7480';
  for (const lx of [-13, -6, 8, 14]) ctx.fillRect(lx * u - 2 * u, -12 * u, 4.5 * u, 12 * u);
  ctx.strokeStyle = '#7d8794'; ctx.lineWidth = 5 * u; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(17 * u, -18 * u); ctx.quadraticCurveTo(26 * u, -24 * u, 24 * u, -10 * u); ctx.stroke();
  // Head, ears, snout, ember eyes.
  ctx.fillStyle = '#8b95a2';
  ctx.beginPath(); ctx.arc(-19 * u, -24 * u, 9 * u, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-26 * u, -30 * u); ctx.lineTo(-24 * u, -39 * u); ctx.lineTo(-19 * u, -31 * u); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-17 * u, -31 * u); ctx.lineTo(-13 * u, -39 * u); ctx.lineTo(-11 * u, -30 * u); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#aab3bf';
  ctx.beginPath(); ctx.ellipse(-27 * u, -20 * u, 7 * u, 4.5 * u, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff';
  for (const fx of [-30, -25]) {
    ctx.beginPath(); ctx.moveTo(fx * u, -17 * u); ctx.lineTo((fx + 2) * u, -17 * u); ctx.lineTo((fx + 1) * u, -12 * u); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ff9a3c';
  ctx.beginPath(); ctx.arc(-21 * u, -26 * u, 2 * u, 0, 7); ctx.fill();
  if (unit.flash > 0) {
    ctx.globalAlpha = Math.min(0.75, unit.flash * 2.4);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -18 * u, 20 * u, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawWeapon(ctx, unit, u, face, time) {
  const hx = 14 * u * face, hy = -24 * u;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.scale(face, 1);
  ctx.lineCap = 'round';
  const steel = '#dde4ec', dark = '#5a4632';
  switch (unit.weapon) {
    case 'sword': {
      ctx.strokeStyle = steel; ctx.lineWidth = 4 * u;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(13 * u, -20 * u); ctx.stroke();
      ctx.strokeStyle = '#ffd24c'; ctx.lineWidth = 3.4 * u;
      ctx.beginPath(); ctx.moveTo(-4 * u, -4 * u); ctx.lineTo(5 * u, 3 * u); ctx.stroke();
      break;
    }
    case 'axe': {
      ctx.strokeStyle = dark; ctx.lineWidth = 4 * u;
      ctx.beginPath(); ctx.moveTo(-2 * u, 6 * u); ctx.lineTo(10 * u, -18 * u); ctx.stroke();
      ctx.fillStyle = steel;
      ctx.beginPath();
      ctx.moveTo(8 * u, -20 * u); ctx.quadraticCurveTo(22 * u, -18 * u, 20 * u, -4 * u);
      ctx.quadraticCurveTo(13 * u, -10 * u, 8 * u, -9 * u); ctx.closePath(); ctx.fill();
      break;
    }
    case 'bow': {
      ctx.strokeStyle = dark; ctx.lineWidth = 3.4 * u;
      ctx.beginPath(); ctx.arc(6 * u, -8 * u, 16 * u, -1.25, 1.25); ctx.stroke();
      ctx.strokeStyle = 'rgba(240,240,230,0.85)'; ctx.lineWidth = 1.3 * u;
      const bx = 6 * u + Math.cos(1.25) * 16 * u, by = Math.sin(1.25) * 16 * u;
      ctx.beginPath(); ctx.moveTo(bx, -8 * u - by); ctx.lineTo(bx, -8 * u + by); ctx.stroke();
      ctx.strokeStyle = '#e8d9b0'; ctx.lineWidth = 2 * u;
      ctx.beginPath(); ctx.moveTo(bx - 2 * u, -8 * u); ctx.lineTo(bx + 15 * u, -8 * u); ctx.stroke();
      break;
    }
    case 'staff': {
      ctx.strokeStyle = dark; ctx.lineWidth = 3.6 * u;
      ctx.beginPath(); ctx.moveTo(-2 * u, 10 * u); ctx.lineTo(7 * u, -30 * u); ctx.stroke();
      const glow = 0.7 + Math.sin(time * 4 + unit.bobSeed) * 0.3;
      ctx.fillStyle = unit.cls === 'wraith' ? '#aee2ff' : '#ffb03c';
      ctx.globalAlpha = glow;
      ctx.beginPath(); ctx.arc(8 * u, -33 * u, 6 * u, 0, 7); ctx.fill();
      ctx.globalAlpha = 0.3 * glow;
      ctx.beginPath(); ctx.arc(8 * u, -33 * u, 11 * u, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
      break;
    }
    case 'mace': {
      ctx.strokeStyle = dark; ctx.lineWidth = 3.6 * u;
      ctx.beginPath(); ctx.moveTo(-2 * u, 6 * u); ctx.lineTo(9 * u, -14 * u); ctx.stroke();
      ctx.fillStyle = '#ffd98a';
      ctx.beginPath(); ctx.arc(11 * u, -17 * u, 6.5 * u, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff3cf';
      ctx.beginPath(); ctx.arc(9 * u, -19 * u, 2.4 * u, 0, 7); ctx.fill();
      break;
    }
    case 'dagger': {
      ctx.strokeStyle = steel; ctx.lineWidth = 3.4 * u;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(11 * u, -9 * u); ctx.stroke();
      ctx.fillStyle = '#8fe388';
      ctx.beginPath(); ctx.arc(12 * u, -10 * u, 2.2 * u, 0, 7); ctx.fill();
      break;
    }
    case 'lance': {
      ctx.strokeStyle = dark; ctx.lineWidth = 3.6 * u;
      ctx.beginPath(); ctx.moveTo(-6 * u, 8 * u); ctx.lineTo(16 * u, -30 * u); ctx.stroke();
      ctx.fillStyle = steel;
      ctx.beginPath();
      ctx.moveTo(16 * u, -30 * u); ctx.lineTo(21 * u, -38 * u); ctx.lineTo(20 * u, -27 * u);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#6cc4e8'; // pennant
      ctx.beginPath();
      ctx.moveTo(15 * u, -29 * u); ctx.lineTo(3 * u, -25 * u); ctx.lineTo(13 * u, -21 * u);
      ctx.closePath(); ctx.fill();
      break;
    }
    case 'club': {
      ctx.strokeStyle = '#6b4c2a'; ctx.lineWidth = 7 * u;
      ctx.beginPath(); ctx.moveTo(-2 * u, 6 * u); ctx.lineTo(11 * u, -16 * u); ctx.stroke();
      ctx.fillStyle = '#7d5c36';
      ctx.beginPath(); ctx.arc(12 * u, -18 * u, 6 * u, 0, 7); ctx.fill();
      break;
    }
    default: break;
  }
  ctx.restore();
}

// Title-screen valley: layered ridges, a river, pine silhouettes, embers.
export function drawValley(ctx, w, h, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#1b2440'); sky.addColorStop(0.45, '#4a3a5e');
  sky.addColorStop(0.72, '#b45a3c'); sky.addColorStop(1, '#2c3a2e');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
  // Sun + stars.
  ctx.fillStyle = 'rgba(255,214,150,0.95)';
  ctx.beginPath(); ctx.arc(w * 0.78, h * 0.34, 44, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,180,110,0.25)';
  ctx.beginPath(); ctx.arc(w * 0.78, h * 0.34, 78, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 70; i++) {
    const sx = hash2(i, 3) * w, sy = hash2(3, i) * h * 0.4;
    ctx.globalAlpha = 0.25 + hash2(i, i) * 0.6;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  const ridge = (baseY, amp, color, seed) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 32) {
      const y = baseY - (Math.sin(x * 0.004 + seed) * 0.5 + hash2(Math.floor(x / 32), seed) * 0.7) * amp;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  };
  ridge(h * 0.58, 120, '#3a4468', 5);
  ridge(h * 0.7, 95, '#2c3a4a', 11);
  ridge(h * 0.86, 70, '#22382a', 17);
  // River of light down the valley.
  ctx.strokeStyle = 'rgba(150,210,240,0.5)'; ctx.lineWidth = 14; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(w * 0.62, h * 0.62);
  ctx.bezierCurveTo(w * 0.55, h * 0.76, w * 0.7, h * 0.84, w * 0.58, h);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(220,245,255,0.55)'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w * 0.62, h * 0.62);
  ctx.bezierCurveTo(w * 0.55, h * 0.76, w * 0.7, h * 0.84, w * 0.58, h);
  ctx.stroke();
  // Pine silhouettes along the bottom.
  ctx.fillStyle = '#16241a';
  for (let i = 0; i < 26; i++) {
    const px = hash2(i, 21) * w, ph = 46 + hash2(21, i) * 74, py = h - hash2(i, 31) * 26;
    ctx.beginPath();
    ctx.moveTo(px - ph * 0.3, py); ctx.lineTo(px + ph * 0.3, py); ctx.lineTo(px, py - ph);
    ctx.closePath(); ctx.fill();
  }
  // Drifting embers.
  for (let i = 0; i < 34; i++) {
    const ex = (hash2(i, 41) * w + time * (9 + hash2(i, 43) * 16)) % w;
    const ey = h - ((hash2(41, i) * h + time * (14 + hash2(i, 47) * 22)) % h);
    ctx.fillStyle = `rgba(255,${150 + Math.floor(hash2(i, 53) * 70)},70,${0.35 + hash2(i, 59) * 0.5})`;
    ctx.beginPath(); ctx.arc(ex, ey, 1.6 + hash2(i, 61) * 2, 0, 7); ctx.fill();
  }
}
