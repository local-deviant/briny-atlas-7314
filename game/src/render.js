// Canvas rendering for The Salted Compass. Everything is drawn with code:
// sea, parchment map, creatures, cards. Buttons are registered into
// ui.buttons each frame so main.js can route mouse clicks by id.

import { cardDef, cardStats, cardText, enemyIntent } from './engine.js';
import { NODE_LABELS, RELIC_BY_ID } from './data.js';

export const W = 1280;
export const H = 800;

const INK = '#f4ead2';
const GOLD = '#e8b64c';
const RARITY = { starter: '#8a97a5', common: '#c9d4dc', uncommon: '#57b8a2', rare: '#e8b64c' };
const TYPE_COLOR = { attack: '#b8452f', skill: '#2f6f8f', power: '#6b4a9e' };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, str, x, y, size, color = INK, align = 'left', bold = false, font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function wrap(ctx, str, x, y, maxW, size, color, lineH, align = 'center') {
  ctx.font = `${size}px Georgia, serif`;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxW && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, x, y + i * lineH, size, color, align));
  return lines.length;
}

export function drawSea(ctx, t, storm = 0) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, storm ? '#16283d' : '#1d3a52');
  g.addColorStop(0.55, storm ? '#12303f' : '#17455c');
  g.addColorStop(1, '#0b2536');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // moon + halo
  const mg = ctx.createRadialGradient(1120, 105, 8, 1120, 105, 150);
  mg.addColorStop(0, 'rgba(244,234,210,0.85)');
  mg.addColorStop(0.25, 'rgba(244,234,210,0.25)');
  mg.addColorStop(1, 'rgba(244,234,210,0)');
  ctx.fillStyle = mg;
  ctx.fillRect(950, 0, 330, 280);
  ctx.fillStyle = '#f4ead2';
  ctx.beginPath(); ctx.arc(1120, 105, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(190,175,140,0.5)';
  ctx.beginPath(); ctx.arc(1108, 95, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(1132, 118, 5, 0, Math.PI * 2); ctx.fill();
  // stars
  ctx.fillStyle = 'rgba(244,234,210,0.7)';
  for (let i = 0; i < 70; i++) {
    const sx = (i * 173) % W;
    const sy = (i * 97) % 300;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 0.001 + i));
    ctx.globalAlpha = tw * 0.8;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  // layered waves
  for (let layer = 0; layer < 4; layer++) {
    const baseY = 560 + layer * 62;
    ctx.fillStyle = `rgba(${20 + layer * 8},${70 + layer * 12},${95 + layer * 10},${0.35 + layer * 0.14})`;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) {
      const y = baseY + Math.sin(x * 0.012 + t * 0.0011 + layer * 1.7) * 13
        + Math.sin(x * 0.03 - t * 0.0016 + layer) * 5;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(210,235,240,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const y = baseY + Math.sin(x * 0.012 + t * 0.0011 + layer * 1.7) * 13
        + Math.sin(x * 0.03 - t * 0.0016 + layer) * 5;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

export function drawCompassRose(ctx, cx, cy, r, t, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx, cy);
  ctx.rotate(Math.sin(t * 0.0004) * 0.08);
  for (let i = 0; i < 8; i++) {
    const long = i % 2 === 0;
    const len = long ? r : r * 0.55;
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = i % 2 === 0 ? GOLD : '#c9d4dc';
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.lineTo(r * 0.09, 0);
    ctx.lineTo(-r * 0.09, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#b8452f';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.09, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function button(ctx, ui, x, y, w, h, id, label, opts = {}) {
  const hover = ui.mouse.x >= x && ui.mouse.x <= x + w && ui.mouse.y >= y && ui.mouse.y <= y + h;
  const disabled = opts.disabled;
  ctx.fillStyle = disabled ? 'rgba(70,80,90,0.75)' : hover ? '#c98f2e' : (opts.color || '#8a6420');
  rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = disabled ? '#5a6672' : GOLD;
  ctx.lineWidth = 2; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 22, disabled ? '#9aa5ae' : '#fff7e0', 'center', true);
  if (!disabled) ui.buttons.push({ x, y, w, h, id });
  return hover;
}

export function drawHud(ctx, ui, run) {
  ctx.fillStyle = 'rgba(8,22,34,0.82)';
  ctx.fillRect(0, 0, W, 54);
  ctx.strokeStyle = 'rgba(232,182,76,0.5)';
  ctx.beginPath(); ctx.moveTo(0, 54); ctx.lineTo(W, 54); ctx.stroke();
  text(ctx, 'THE SALTED COMPASS', 22, 28, 20, GOLD, 'left', true);
  // HP bar
  const hpFrac = Math.max(0, run.hp / run.maxHp);
  ctx.fillStyle = '#3a1520'; rr(ctx, 330, 14, 210, 26, 8); ctx.fill();
  ctx.fillStyle = hpFrac > 0.3 ? '#c0392b' : '#e74c3c';
  if (hpFrac > 0) { rr(ctx, 330, 14, 210 * hpFrac, 26, 8); ctx.fill(); }
  text(ctx, `HP ${run.hp} / ${run.maxHp}`, 435, 28, 18, '#fff', 'center', true);
  text(ctx, `Gold ${run.gold}`, 600, 28, 20, GOLD, 'left', true);
  text(ctx, `Floor ${Math.min(run.floor, 10)} / 10`, 730, 28, 20, INK, 'left', true);
  // relic icons
  run.relics.forEach((id, i) => {
    const x = 880 + i * 38;
    ctx.fillStyle = 'rgba(232,182,76,0.18)';
    ctx.beginPath(); ctx.arc(x, 27, 16, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, RELIC_BY_ID[id].name[0], x, 28, 16, GOLD, 'center', true);
    if (Math.hypot(ui.mouse.x - x, ui.mouse.y - 27) < 18) ui.tooltip = RELIC_BY_ID[id].name + ' — ' + RELIC_BY_ID[id].text;
  });
  button(ctx, ui, 1168, 9, 96, 36, 'deck', `Deck ${run.deck.length}`, { size: 16, color: '#2f6f8f' });
}

// ---- Cards -------------------------------------------------------------------
const ART_GLYPH = {
  blade: '/', shield: 'O', wave: '~', salt: '*', harpoon: '>', fog: '=', tide: '~',
  lantern: '!', anchor: 'T', gull: '^', cannon: 'o', chart: '#', sail: 'A',
  coral: '%', siren: 'S', coin: '$', rope: '@', wind: '>', float: 'o', keg: 'X',
  compass: '+', spiral: '@', hull: '#', net: '#', kraken: '&',
};

export function drawCard(ctx, inst, x, y, w, h, opts = {}) {
  const def = cardDef(inst);
  const s = cardStats(inst);
  const hover = opts.hover;
  ctx.save();
  if (hover) { ctx.translate(0, -16); }
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = hover ? 22 : 10;
  ctx.shadowOffsetY = 6;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, '#f7efdb');
  g.addColorStop(1, '#e3d3ae');
  ctx.fillStyle = opts.dim ? '#b8ab8d' : g;
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = RARITY[def.rarity];
  ctx.lineWidth = def.rarity === 'rare' ? 5 : 3;
  rr(ctx, x, y, w, h, 14); ctx.stroke();
  // type banner
  ctx.fillStyle = TYPE_COLOR[def.type];
  rr(ctx, x + 6, y + 6, w - 12, h * 0.16, 8); ctx.fill();
  text(ctx, def.name + (inst.up ? '+' : ''), x + w / 2, y + 6 + h * 0.08, Math.min(19, w * 0.125), '#fff7e0', 'center', true);
  // art window
  const ay = y + h * 0.25;
  const ag = ctx.createLinearGradient(x, ay, x, ay + h * 0.34);
  ag.addColorStop(0, '#2a5a7a'); ag.addColorStop(1, '#123a52');
  ctx.fillStyle = ag;
  rr(ctx, x + 10, ay, w - 20, h * 0.34, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(20,40,60,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  // little waves in art
  ctx.strokeStyle = 'rgba(210,235,240,0.55)'; ctx.lineWidth = 2;
  for (let r = 0; r < 3; r++) {
    ctx.beginPath();
    for (let px = 0; px <= w - 28; px += 8) {
      const py = ay + h * 0.26 + r * 9 + Math.sin(px * 0.09 + r * 2) * 3;
      if (px === 0) ctx.moveTo(x + 14 + px, py); else ctx.lineTo(x + 14 + px, py);
    }
    ctx.stroke();
  }
  text(ctx, ART_GLYPH[def.art] || '?', x + w / 2, ay + h * 0.16, h * 0.24, GOLD, 'center', true);
  text(ctx, def.type.toUpperCase() + ' · ' + def.rarity.toUpperCase(), x + w / 2, y + h * 0.645, 12, '#6b5a38', 'center', true);
  wrap(ctx, cardText(inst), x + w / 2, y + h * 0.72, w - 22, Math.min(16, w * 0.105), '#2c2416', 19);
  // cost orb
  ctx.fillStyle = opts.affordable === false ? '#7a3b2e' : '#1d6f8f';
  ctx.beginPath(); ctx.arc(x + 4, y + 4, 21, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f4ead2'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, String(s.cost), x + 4, y + 5, 24, '#fff', 'center', true);
  if (opts.key) {
    ctx.fillStyle = 'rgba(10,25,40,0.85)';
    rr(ctx, x + w / 2 - 13, y + h - 4, 26, 22, 6); ctx.fill();
    text(ctx, opts.key, x + w / 2, y + h + 7, 14, INK, 'center', true);
  }
  ctx.restore();
}

// ---- Creatures -----------------------------------------------------------------
export function drawCreature(ctx, enemy, cx, cy, scale, t) {
  const { shape, hue } = enemy.def;
  const bob = Math.sin(t * 0.0022) * 7;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.scale(scale, scale);
  const body = `hsl(${hue} 45% 42%)`;
  const dark = `hsl(${hue} 50% 26%)`;
  const light = `hsl(${hue} 60% 66%)`;
  const eye = (x, y, r = 6) => {
    ctx.fillStyle = '#fff7e0';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14202c';
    ctx.beginPath(); ctx.arc(x - 2, y, r * 0.45, 0, Math.PI * 2); ctx.fill();
  };
  if (shape === 'crab' || shape === 'brute' || shape === 'mimic') {
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(0, 10, 95, 62, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = dark;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.ellipse(s * 105, -28, 34, 26, s * 0.5, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = dark; ctx.lineWidth = 9; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(s * 70, 38 + i * 8);
        ctx.lineTo(s * (118 + i * 10), 78 + i * 12);
        ctx.stroke();
      }
    }
    if (shape === 'mimic') {
      ctx.fillStyle = '#5a3a22';
      rr(ctx, -70, -78, 140, 44, 10); ctx.fill();
      ctx.fillStyle = GOLD; ctx.fillRect(-10, -78, 20, 44);
      ctx.fillStyle = '#fff7e0';
      for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.moveTo(-60 + i * 20, -34); ctx.lineTo(-50 + i * 20, -14); ctx.lineTo(-40 + i * 20, -34);
        ctx.fill();
      }
    } else {
      ctx.strokeStyle = dark; ctx.lineWidth = 6;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 26, -38); ctx.lineTo(s * 34, -72); ctx.stroke(); }
      eye(-34, -78, 11); eye(34, -78, 11);
    }
    ctx.strokeStyle = dark; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 22, 34, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  } else if (shape === 'gull') {
    ctx.fillStyle = '#e8eef2';
    ctx.beginPath(); ctx.ellipse(0, 16, 72, 48, -0.15, 0, Math.PI * 2); ctx.fill();
    const flap = Math.sin(t * 0.008) * 26;
    ctx.fillStyle = '#b9c9d4';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 30, -6);
      ctx.quadraticCurveTo(s * 130, -62 - flap, s * 168, -16 - flap);
      ctx.quadraticCurveTo(s * 96, 6, s * 44, 26);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#f2f6f8';
    ctx.beginPath(); ctx.arc(-58, -34, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8873a';
    ctx.beginPath(); ctx.moveTo(-88, -30); ctx.lineTo(-138, -18); ctx.lineTo(-88, -8); ctx.closePath(); ctx.fill();
    eye(-66, -42, 8);
    ctx.strokeStyle = '#e8873a'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-14, 58); ctx.lineTo(-18, 92); ctx.moveTo(22, 56); ctx.lineTo(30, 92); ctx.stroke();
  } else if (shape === 'ghost' || shape === 'witch' || shape === 'captain' || shape === 'king') {
    const ghostly = shape === 'ghost' || shape === 'captain';
    ctx.globalAlpha = ghostly ? 0.88 : 1;
    ctx.fillStyle = ghostly ? `hsla(${hue} 55% 74% / 0.9)` : body;
    ctx.beginPath();
    ctx.moveTo(-58, 96);
    ctx.quadraticCurveTo(-78, -30, -40, -78);
    ctx.quadraticCurveTo(0, -112, 42, -78);
    ctx.quadraticCurveTo(78, -28, 58, 96);
    for (let i = 0; i < 5; i++) {
      ctx.quadraticCurveTo(46 - i * 23, 72 + (i % 2) * 16, 34 - i * 23, 96);
    }
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    if (shape === 'witch') {
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.ellipse(0, -84, 72, 15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-42, -86); ctx.lineTo(8, -168); ctx.lineTo(46, -86); ctx.closePath(); ctx.fill();
      ctx.fillStyle = GOLD; ctx.fillRect(-42, -96, 88, 10);
    } else if (shape === 'captain' || shape === 'king') {
      ctx.fillStyle = shape === 'king' ? GOLD : '#22384c';
      if (shape === 'king') {
        ctx.beginPath();
        ctx.moveTo(-46, -82); ctx.lineTo(-46, -128); ctx.lineTo(-22, -100);
        ctx.lineTo(0, -140); ctx.lineTo(22, -100); ctx.lineTo(46, -128); ctx.lineTo(46, -82);
        ctx.closePath(); ctx.fill();
      } else {
        ctx.beginPath(); ctx.ellipse(0, -80, 76, 18, 0, 0, Math.PI * 2); ctx.fill();
        rr(ctx, -42, -122, 84, 44, 10); ctx.fill();
        ctx.fillStyle = GOLD; ctx.fillRect(-42, -92, 84, 9);
      }
    }
    eye(-24, -44, 10); eye(24, -44, 10);
    ctx.strokeStyle = dark; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, -6, 20, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    // arms
    ctx.strokeStyle = ghostly ? `hsla(${hue} 55% 66% / 0.9)` : body;
    ctx.lineWidth = 17; ctx.lineCap = 'round';
    const wave = Math.sin(t * 0.003) * 12;
    ctx.beginPath(); ctx.moveTo(-56, -6); ctx.quadraticCurveTo(-104, 8 + wave, -118, -34 + wave); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(56, -6); ctx.quadraticCurveTo(104, 8 - wave, 118, -34 - wave); ctx.stroke();
  } else if (shape === 'serpent' || shape === 'fish' || shape === 'hound') {
    ctx.strokeStyle = body; ctx.lineWidth = 44; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(120, 84);
    ctx.bezierCurveTo(40, 30, 90, -40, 0, -52);
    ctx.bezierCurveTo(-70, -62, -84, -6, -118, -18);
    ctx.stroke();
    ctx.strokeStyle = light; ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(112, 70);
    ctx.bezierCurveTo(40, 18, 84, -50, 0, -62);
    ctx.stroke();
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(-132, -22, 46, 34, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff7e0';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-168 + i * 18, -2); ctx.lineTo(-159 + i * 18, 14); ctx.lineTo(-150 + i * 18, -2);
      ctx.fill();
    }
    eye(-140, -38, 9);
    if (shape === 'fish') {
      ctx.strokeStyle = dark; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-120, -52); ctx.quadraticCurveTo(-92, -104, -58, -98); ctx.stroke();
      const lg = ctx.createRadialGradient(-52, -96, 2, -52, -96, 42);
      lg.addColorStop(0, 'rgba(255,224,130,0.95)'); lg.addColorStop(1, 'rgba(255,224,130,0)');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(-52, -96, 42, 0, Math.PI * 2); ctx.fill();
    }
    if (shape === 'hound') {
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.ellipse(-104, -62, 14, 34, 0.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (shape === 'spiral') {
    for (let arm = 0; arm < 3; arm++) {
      ctx.strokeStyle = `hsla(${hue + arm * 14} 65% ${58 - arm * 9}% / 0.9)`;
      ctx.lineWidth = 30 - arm * 6; ctx.lineCap = 'round';
      ctx.beginPath();
      for (let a = 0; a <= Math.PI * 3.4; a += 0.16) {
        const r = 8 + a * 15;
        const ang = a + arm * (Math.PI * 2 / 3) + t * 0.0016;
        const px = Math.cos(ang) * r;
        const py = Math.sin(ang) * r * 0.82;
        if (a === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    eye(-26, -18, 13); eye(30, -24, 10);
    ctx.strokeStyle = '#0d2c40'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(0, 26, 30, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
  }
  ctx.restore();
}

function drawPlayer(ctx, run, t) {
  const cx = 255, cy = 392 + Math.sin(t * 0.0018) * 6;
  // little charting boat
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = '#6b4a2c';
  ctx.beginPath();
  ctx.moveTo(-105, 62); ctx.lineTo(105, 62); ctx.lineTo(72, 112); ctx.lineTo(-72, 112);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a6238';
  ctx.fillRect(-105, 50, 210, 16);
  ctx.strokeStyle = '#4a341e'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(0, 52); ctx.lineTo(0, -118); ctx.stroke();
  // sail with compass mark
  const billow = Math.sin(t * 0.0024) * 7;
  ctx.fillStyle = '#f4ead2';
  ctx.beginPath();
  ctx.moveTo(4, -114);
  ctx.quadraticCurveTo(74 + billow, -62, 4, -6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d9c9a3';
  ctx.beginPath();
  ctx.moveTo(-4, -104);
  ctx.quadraticCurveTo(-58 - billow, -58, -4, -12);
  ctx.closePath(); ctx.fill();
  drawCompassRose(ctx, 26, -58, 21, t, 0.9);
  // cartographer
  ctx.fillStyle = '#2f6f8f';
  ctx.beginPath(); ctx.ellipse(-46, 22, 24, 32, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath(); ctx.arc(-46, -20, 17, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b8452f';
  ctx.beginPath(); ctx.ellipse(-46, -32, 27, 8, 0, 0, Math.PI * 2); ctx.fill();
  rr(ctx, -60, -52, 28, 22, 6); ctx.fill();
  // lantern
  const lg = ctx.createRadialGradient(88, 26, 2, 88, 26, 52);
  lg.addColorStop(0, 'rgba(255,214,110,0.9)'); lg.addColorStop(1, 'rgba(255,214,110,0)');
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.arc(88, 26, 52, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd66e';
  rr(ctx, 80, 14, 16, 24, 4); ctx.fill();
  ctx.restore();
  text(ctx, 'You — the Cartographer', cx, cy + 148, 19, INK, 'center', true);
}

function statusPills(ctx, items, x, y) {
  let px = x;
  for (const [label, color] of items) {
    ctx.font = 'bold 16px Georgia, serif';
    const w = ctx.measureText(label).width + 22;
    ctx.fillStyle = color;
    rr(ctx, px, y, w, 28, 14); ctx.fill();
    text(ctx, label, px + w / 2, y + 15, 16, '#fff', 'center', true);
    px += w + 8;
  }
}

// ---- Screens -------------------------------------------------------------------
export function drawTitle(ctx, ui, t, seed) {
  drawSea(ctx, t);
  drawCompassRose(ctx, 640, 252, 128, t, 0.95);
  text(ctx, 'THE SALTED COMPASS', 640, 448, 66, INK, 'center', true);
  text(ctx, 'Chart a sinking archipelago. Build your deck. Out-sail the Maelstrom.', 640, 500, 23, '#c9d4dc', 'center');
  text(ctx, '10 floors · 32 cards · 14 sea horrors · 8 relics · every run a new chart', 640, 536, 19, GOLD, 'center', true);
  button(ctx, ui, 490, 574, 300, 64, 'start', 'SET SAIL  (Enter)', { size: 26 });
  text(ctx, `Seed ${seed} — press R for a new chart · click cards or keys 1-9 · E ends turn · D views deck`, 640, 682, 17, '#9fb6c4', 'center');
  text(ctx, 'Enemies show their intent. Plan around it: block the big hit, punish the buff.', 640, 712, 17, '#9fb6c4', 'center');
}

const NODE_ICON = { combat: 'X', elite: '!', event: '?', rest: '+', shop: '$', treasure: '*', boss: '@' };
const NODE_COLOR = {
  combat: '#b8452f', elite: '#8e2f5a', event: '#6b4a9e', rest: '#3f8f5a',
  shop: '#b8862e', treasure: '#c9a227', boss: '#5a1f6e',
};

export function drawMap(ctx, ui, run, t) {
  drawSea(ctx, t);
  drawHud(ctx, ui, run);
  // parchment chart
  ctx.fillStyle = 'rgba(238,222,182,0.94)';
  rr(ctx, 46, 84, 1188, 610, 22); ctx.fill();
  ctx.strokeStyle = '#a8874f'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = 'rgba(140,110,60,0.35)'; ctx.lineWidth = 2;
  rr(ctx, 62, 100, 1156, 578, 16); ctx.stroke();
  text(ctx, 'CHART OF THE SINKING ISLES', 640, 128, 30, '#4a341e', 'center', true);
  text(ctx, `Choose your route on floor ${run.floor}. The Maelstrom waits on floor 10.`, 640, 160, 19, '#6b5432', 'center');
  drawCompassRose(ctx, 150, 190, 44, t, 0.55);
  const x0 = 128, dx = 112;
  const pos = (floor, idx, count) => ({
    x: x0 + (floor - 1) * dx,
    y: 430 + (idx - (count - 1) / 2) * 168,
  });
  // routes
  ctx.strokeStyle = 'rgba(110,82,44,0.55)';
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 8]);
  for (let f = 1; f < 10; f++) {
    const here = run.map[f - 1];
    const next = run.map[f];
    here.forEach((n, i) => {
      const a = pos(f, i, here.length);
      next.forEach((m, j) => {
        const b = pos(f + 1, j, next.length);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      });
    });
  }
  ctx.setLineDash([]);
  run.map.forEach((nodes, fi) => {
    const floor = fi + 1;
    text(ctx, String(floor), x0 + fi * dx, 646, 17, '#6b5432', 'center', true);
    nodes.forEach((node, i) => {
      const { x, y } = pos(floor, i, nodes.length);
      const current = floor === run.floor;
      const past = floor < run.floor;
      const r = node.type === 'boss' ? 52 : 40;
      if (current) {
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = 4 + Math.sin(t * 0.006) * 1.5;
        ctx.beginPath(); ctx.arc(x, y, r + 10, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = past ? '#b3a284' : NODE_COLOR[node.type];
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#f7efdb'; ctx.lineWidth = 3; ctx.stroke();
      text(ctx, past ? '✓' : NODE_ICON[node.type], x, y + 2, node.type === 'boss' ? 40 : 32, '#fff7e0', 'center', true);
      text(ctx, NODE_LABELS[node.type], x, y + r + 20, 15, '#4a341e', 'center', true);
      if (current) ui.buttons.push({ x: x - r, y: y - r, w: r * 2, h: r * 2, id: `node:${i}` });
    });
  });
  text(ctx, 'X fight · ! elite (relic) · ? event · + harbor · $ market · * treasure · @ boss', 640, 732, 18, '#c9d4dc', 'center');
}

const INTENT_TEXT = {
  attack: (v, s) => [`INTENT: ATTACK ${v + s}`, '#b8452f'],
  block: (v) => [`INTENT: BLOCK ${v}`, '#2f6f8f'],
  buff: (v) => [`INTENT: BUFF +${v} STR`, '#6b4a9e'],
  debuff: () => ['INTENT: DEBUFF YOU', '#8e2f5a'],
};

export function drawCombat(ctx, ui, run, t) {
  const c = run.combat;
  const enemy = c.enemy;
  drawSea(ctx, t, enemy.def.tier === 'boss' ? 1 : 0);
  ctx.save();
  if (ui.shake > 0) ctx.translate((Math.random() - 0.5) * ui.shake, (Math.random() - 0.5) * ui.shake);
  drawHud(ctx, ui, run);
  text(ctx, `Turn ${c.turn}`, 640, 84, 20, '#9fb6c4', 'center', true);

  drawPlayer(ctx, run, t);
  const pPills = [];
  if (c.block) pPills.push([`Block ${c.block}`, '#2f6f8f']);
  if (c.strength) pPills.push([`Strength +${c.strength}`, '#b8452f']);
  if (c.weak) pPills.push([`Weak ${c.weak}`, '#8e2f5a']);
  if (c.vuln) pPills.push([`Vulnerable ${c.vuln}`, '#c96a2e']);
  statusPills(ctx, pPills, 120, 466);

  // enemy
  const ex = 920, ey = 330;
  drawCreature(ctx, enemy, ex, ey, enemy.def.tier === 'boss' ? 1.25 : 1.05, t);
  text(ctx, enemy.def.name + (enemy.def.tier !== 'normal' ? `  (${enemy.def.tier.toUpperCase()})` : ''),
    ex, 128, 30, INK, 'center', true);
  const intent = enemyIntent(enemy);
  const [intentLabel, intentColor] = INTENT_TEXT[intent.kind](intent.value, enemy.strength);
  ctx.font = 'bold 21px Georgia, serif';
  const iw = ctx.measureText(intentLabel).width + 44;
  ctx.fillStyle = intentColor;
  rr(ctx, ex - iw / 2, 148, iw, 42, 21); ctx.fill();
  ctx.strokeStyle = '#fff7e0'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, intentLabel, ex, 170, 21, '#fff', 'center', true);
  // enemy hp bar
  const frac = Math.max(0, enemy.hp / enemy.maxHp);
  ctx.fillStyle = 'rgba(10,20,30,0.8)'; rr(ctx, ex - 170, 486, 340, 30, 10); ctx.fill();
  ctx.fillStyle = '#c0392b';
  if (frac > 0) { rr(ctx, ex - 170, 486, 340 * frac, 30, 10); ctx.fill(); }
  ctx.strokeStyle = '#f4ead2'; ctx.lineWidth = 2; rr(ctx, ex - 170, 486, 340, 30, 10); ctx.stroke();
  text(ctx, `${enemy.hp} / ${enemy.maxHp} HP`, ex, 502, 19, '#fff', 'center', true);
  const ePills = [];
  if (enemy.block) ePills.push([`Block ${enemy.block}`, '#2f6f8f']);
  if (enemy.strength) ePills.push([`Strength +${enemy.strength}`, '#b8452f']);
  if (enemy.weak) ePills.push([`Weak ${enemy.weak}`, '#8e2f5a']);
  if (enemy.vuln) ePills.push([`Vulnerable ${enemy.vuln}`, '#c96a2e']);
  const pillsW = ePills.reduce((sum, [label]) => sum + label.length * 9 + 30, 0);
  statusPills(ctx, ePills, ex - pillsW / 2, 528);

  // energy orb
  ctx.fillStyle = '#1d6f8f';
  ctx.beginPath(); ctx.arc(86, 668, 52, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, `${c.energy}`, 86, 656, 44, '#fff', 'center', true);
  text(ctx, 'ENERGY', 86, 692, 14, '#cfe8f2', 'center', true);
  text(ctx, `Draw ${c.drawPile.length}`, 86, 742, 17, INK, 'center', true);
  text(ctx, `Discard ${c.discard.length} · Exhaust ${c.exhaustPile.length}`, 1172, 592, 16, INK, 'center', true);

  // hand
  const n = c.hand.length;
  const cardW = 158, cardH = 216;
  const spacing = n > 1 ? Math.min(cardW + 14, 760 / (n - 1)) : 0;
  const startX = 640 - (spacing * (n - 1)) / 2 - cardW / 2;
  c.hand.forEach((inst, i) => {
    const x = startX + i * spacing;
    const y = 552;
    const hover = ui.mouse.x >= x && ui.mouse.x <= x + cardW && ui.mouse.y >= y - 18 && ui.mouse.y <= y + cardH;
    drawCard(ctx, inst, x, y, cardW, cardH, {
      hover, key: String(i + 1), affordable: cardStats(inst).cost <= c.energy,
      dim: cardStats(inst).cost > c.energy,
    });
    ui.buttons.push({ x, y: y - 18, w: cardW, h: cardH + 18, id: `card:${i}` });
  });

  button(ctx, ui, 1086, 616, 168, 62, 'endturn', 'END TURN (E)', { size: 20, color: '#b8452f' });
  ctx.restore();
  drawFloaters(ctx, ui);
}

export function drawFloaters(ctx, ui) {
  for (const f of ui.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1100);
    text(ctx, f.text, f.x, f.y - f.age * 0.055, f.size || 34, f.color, 'center', true);
  }
  ctx.globalAlpha = 1;
}

function panel(ctx, title, sub) {
  ctx.fillStyle = 'rgba(10,26,40,0.88)';
  rr(ctx, 140, 92, 1000, 616, 24); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, title, 640, 152, 40, INK, 'center', true);
  if (sub) wrap(ctx, sub, 640, 200, 860, 20, '#c9d4dc', 26);
}

export function drawReward(ctx, ui, run, t) {
  drawSea(ctx, t);
  drawHud(ctx, ui, run);
  const r = run.reward;
  panel(ctx, 'VICTORY!', `Spoils: +${r.gold} gold${r.relic ? ` and the relic ${r.relic.name}` : ''}. Add a card to your deck — or sail on lean.`);
  const n = r.choices.length;
  const cardW = 196, cardH = 276;
  const totalW = n * cardW + (n - 1) * 26;
  r.choices.forEach((inst, i) => {
    const x = 640 - totalW / 2 + i * (cardW + 26);
    const y = 268;
    const hover = ui.mouse.x >= x && ui.mouse.x <= x + cardW && ui.mouse.y >= y && ui.mouse.y <= y + cardH;
    drawCard(ctx, inst, x, y, cardW, cardH, { hover, key: String(i + 1) });
    ui.buttons.push({ x, y, w: cardW, h: cardH, id: `reward:${i}` });
  });
  button(ctx, ui, 540, 600, 200, 56, 'reward:skip', 'Skip card', { size: 21 });
}

export function drawShop(ctx, ui, run, t) {
  drawSea(ctx, t);
  drawHud(ctx, ui, run);
  panel(ctx, 'DRIFT MARKET', ui.removeMode
    ? 'Choose a card from your deck below to remove it (50 gold).'
    : 'A barge of salvaged wonders. Prices in gold; your purse is in the top bar.');
  if (ui.removeMode) {
    drawDeckGrid(ctx, ui, run, 'remove');
    button(ctx, ui, 540, 640, 200, 50, 'shop:cancelremove', 'Cancel', { size: 20 });
    return;
  }
  const cardW = 176, cardH = 248;
  run.shop.cards.forEach((item, i) => {
    const x = 196 + i * (cardW + 22);
    const y = 252;
    drawCard(ctx, item.inst, x, y, cardW, cardH, { dim: item.sold || run.gold < item.price });
    if (item.sold) text(ctx, 'SOLD', x + cardW / 2, y + cardH / 2, 34, '#b8452f', 'center', true);
    button(ctx, ui, x + 18, y + cardH + 14, cardW - 36, 46, `shop:card:${i}`,
      `${item.price} gold`, { size: 19, disabled: item.sold || run.gold < item.price });
  });
  const relic = run.shop.relic;
  if (relic) {
    text(ctx, `Relic: ${relic.def.name}`, 1010, 292, 22, GOLD, 'center', true);
    wrap(ctx, relic.def.text, 1010, 330, 210, 17, INK, 22);
    button(ctx, ui, 930, 420, 160, 50, 'shop:relic', relic.sold ? 'SOLD' : `${relic.price} gold`,
      { size: 19, disabled: relic.sold || run.gold < relic.price });
  }
  button(ctx, ui, 250, 616, 270, 54, 'shop:remove', run.shop.removed ? 'Removal used' : 'Remove a card — 50g',
    { size: 19, disabled: run.shop.removed || run.gold < 50 });
  button(ctx, ui, 760, 616, 270, 54, 'leave', 'Sail on', { size: 21 });
}

export function drawDeckGrid(ctx, ui, run, mode) {
  const cols = 8;
  const cardW = 112, cardH = 158;
  run.deck.slice(0, 24).forEach((inst, i) => {
    const x = 196 + (i % cols) * (cardW + 12);
    const y = 248 + Math.floor(i / cols) * (cardH + 14);
    const hover = ui.mouse.x >= x && ui.mouse.x <= x + cardW && ui.mouse.y >= y && ui.mouse.y <= y + cardH;
    drawCard(ctx, inst, x, y, cardW, cardH, { hover });
    if (mode) ui.buttons.push({ x, y, w: cardW, h: cardH, id: `${mode}:${i}` });
  });
  if (run.deck.length > 24) text(ctx, `…and ${run.deck.length - 24} more`, 640, 248 + 3 * (cardH + 14), 18, INK, 'center');
}

export function drawEvent(ctx, ui, run, t) {
  drawSea(ctx, t);
  drawHud(ctx, ui, run);
  const ev = run.event;
  panel(ctx, ev.def.name.toUpperCase(), ev.def.text);
  drawCompassRose(ctx, 640, 330, 62, t, 0.8);
  if (ev.resolved) {
    text(ctx, ev.resolved, 640, 452, 26, GOLD, 'center', true);
    button(ctx, ui, 515, 540, 250, 60, 'leave', 'Sail on', { size: 23 });
    return;
  }
  ev.def.choices.forEach((choice, i) => {
    const y = 438 + i * 78;
    const cantAfford = choice.effect.gold < 0 && run.gold < -choice.effect.gold;
    button(ctx, ui, 340, y, 600, 62, `event:${i}`, `${choice.label} — ${choice.sub}`,
      { size: 20, disabled: cantAfford, color: '#2f6f8f' });
  });
}

export function drawRest(ctx, ui, run, t) {
  drawSea(ctx, t);
  drawHud(ctx, ui, run);
  if (ui.upgradeMode) {
    panel(ctx, 'SAFE HARBOR', 'Choose a card to upgrade (+3 damage/block, cheaper big cards).');
    drawDeckGrid(ctx, ui, run, 'upgrade');
    button(ctx, ui, 540, 640, 200, 50, 'rest:cancel', 'Cancel', { size: 20 });
    return;
  }
  panel(ctx, 'SAFE HARBOR', 'Lanterns, fresh water, and a sailmaker who asks no questions. Choose one:');
  drawCompassRose(ctx, 640, 330, 62, t, 0.8);
  button(ctx, ui, 300, 460, 300, 70, 'rest:heal', `Rest — heal ${Math.round(run.maxHp * 0.3)} HP`, { size: 22, color: '#3f8f5a' });
  button(ctx, ui, 680, 460, 300, 70, 'rest:upgrade', 'Upgrade a card', { size: 22, color: '#6b4a9e' });
  text(ctx, `Current HP ${run.hp} / ${run.maxHp}`, 640, 592, 21, INK, 'center', true);
}

export function drawTreasure(ctx, ui, run, t) {
  drawSea(ctx, t);
  drawHud(ctx, ui, run);
  const tr = run.treasure;
  panel(ctx, 'TREASURE!', `A salt-crusted chest: +${tr.gold} gold${tr.relic ? ` and the relic ${tr.relic.name}` : ''}.`);
  if (tr.relic) wrap(ctx, tr.relic.text, 640, 268, 700, 21, GOLD, 27);
  // chest
  ctx.fillStyle = '#6b4a2c';
  rr(ctx, 520, 380, 240, 130, 14); ctx.fill();
  ctx.fillStyle = '#8a6238';
  rr(ctx, 520, 340, 240, 58, 26); ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.fillRect(624, 340, 32, 170);
  ctx.beginPath(); ctx.arc(640, 430, 24, 0, Math.PI * 2); ctx.fill();
  text(ctx, '$', 640, 432, 30, '#6b4a2c', 'center', true);
  button(ctx, ui, 515, 572, 250, 60, 'leave', 'Sail on', { size: 23 });
}

export function drawEnd(ctx, ui, run, t) {
  drawSea(ctx, t, run.won ? 0 : 1);
  drawCompassRose(ctx, 640, 218, 96, t, 0.95);
  text(ctx, run.won ? 'THE CHART IS COMPLETE' : 'THE SEA KEEPS THE CHART', 640, 378, 52, run.won ? GOLD : '#e8eef2', 'center', true);
  text(ctx, run.won
    ? 'The Maelstrom stills. Every island you inked stays inked. You win!'
    : `Your run ends on floor ${Math.min(run.floor, 10)}. The compass washes ashore for the next cartographer.`,
    640, 432, 22, INK, 'center');
  const s = run.stats;
  const lines = [
    `Fights won ${s.fights}   ·   Elites ${s.elites}   ·   Turns ${s.turns}`,
    `Cards played ${s.cardsPlayed}   ·   Damage dealt ${s.damageDealt}   ·   Gold earned ${s.goldEarned}`,
    `Deck ${run.deck.length} cards   ·   Relics ${run.relics.length}   ·   Seed ${run.seed}`,
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 492 + i * 36, 21, '#c9d4dc', 'center'));
  button(ctx, ui, 490, 626, 300, 62, 'restart', 'NEW RUN  (Enter)', { size: 24 });
}

export function drawDeckOverlay(ctx, ui, run) {
  ctx.fillStyle = 'rgba(6,16,26,0.92)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, `YOUR DECK — ${run.deck.length} cards`, 640, 64, 34, INK, 'center', true);
  if (run.relics.length) {
    text(ctx, 'Relics: ' + run.relics.map((id) => RELIC_BY_ID[id].name).join(' · '), 640, 104, 18, GOLD, 'center');
  }
  drawDeckGrid(ctx, ui, run, null);
  button(ctx, ui, 540, 724, 200, 52, 'closedeck', 'Close (D)', { size: 20 });
}

export function drawTooltip(ctx, ui) {
  if (!ui.tooltip) return;
  ctx.font = '17px Georgia, serif';
  const w = Math.min(560, ctx.measureText(ui.tooltip).width + 28);
  const x = Math.min(W - w - 12, Math.max(12, ui.mouse.x - w / 2));
  const y = Math.min(H - 64, ui.mouse.y + 24);
  ctx.fillStyle = 'rgba(8,22,34,0.95)';
  rr(ctx, x, y, w, 46, 10); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5; ctx.stroke();
  wrap(ctx, ui.tooltip, x + w / 2, y + 16, w - 20, 16, INK, 19);
}
