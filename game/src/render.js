// EMBER BANNER — all canvas drawing: board, units, turn order, forecast panel.
import { BX, BY, BATTLES, CLASSES, COLS, H, PANEL_X, ROWS, TILE, W } from './config.js';
import { BUTTONS, G, alive, attackTiles, battle, byId, currentUnit, forecast, heroes, foes,
  inRange, key, reachable, terrainAt, threatTiles, tileChar, unitAt } from './game.js';
import { hash2 } from './random.js';
import { isMuted } from './audio.js';

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "'Segoe UI', system-ui, sans-serif";
export const tileCenter = (x, y) => ({ cx: BX + x * TILE + TILE / 2, cy: BY + y * TILE + TILE / 2 });

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function text(c, s, x, y, size, color, align = 'left', font = SANS, weight = '') {
  c.font = `${weight} ${size}px ${font}`.trim();
  c.fillStyle = color; c.textAlign = align; c.textBaseline = 'middle';
  c.fillText(s, x, y);
}
function wrap(c, s, x, y, maxW, size, color, lh = size * 1.3, align = 'left') {
  c.font = `${size}px ${SANS}`;
  const words = s.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (c.measureText(line + ' ' + w).width > maxW && line) {
      text(c, line, x, yy, size, color, align); yy += lh; line = w;
    } else line = line ? line + ' ' + w : w;
  }
  if (line) text(c, line, x, yy, size, color, align);
  return yy + lh;
}

// ---------- terrain ----------
function drawTile(c, x, y) {
  const px = BX + x * TILE, py = BY + y * TILE;
  const ch = tileChar(x, y), h = hash2(x, y, G.battleIdx + 3);
  const checker = (x + y) % 2 === 0;
  let base = checker ? '#3d5a34' : '#36512e';
  if (G.battleIdx === 2) base = checker ? '#4a4038' : '#423830';
  if (ch === '~') base = checker ? '#1d5f7a' : '#1a5570';
  if (ch === 'R' || ch === '=') base = checker ? '#8a6f4d' : '#7d6444';
  if (ch === 'H') base = checker ? '#5c6b3a' : '#546334';
  if (ch === 'G') base = '#6b6257';
  c.fillStyle = base; c.fillRect(px, py, TILE, TILE);
  // texture flecks
  c.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 4; i++)
    c.fillRect(px + 6 + hash2(x * 4 + i, y) * 54, py + 6 + hash2(x, y * 4 + i) * 54, 3, 2);
  if (ch === '.' || ch === 'F') {  // grass tufts
    c.strokeStyle = 'rgba(160,210,120,0.5)'; c.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) {
      const gx = px + 10 + hash2(x + i * 7, y) * 48, gy = py + 14 + hash2(x, y + i * 7) * 44;
      c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx - 3, gy - 7);
      c.moveTo(gx + 3, gy); c.lineTo(gx + 5, gy - 8); c.stroke();
    }
  }
  if (ch === 'F') {
    for (const [ox, oy, s] of [[20, 42, 1], [46, 36, 0.85], [33, 52, 0.7]]) {
      c.fillStyle = '#4a3220'; c.fillRect(px + ox - 2, py + oy - 6, 4, 10);
      c.fillStyle = '#1e4630';
      c.beginPath(); c.moveTo(px + ox, py + oy - 34 * s);
      c.lineTo(px + ox - 14 * s, py + oy - 4); c.lineTo(px + ox + 14 * s, py + oy - 4); c.closePath(); c.fill();
      c.fillStyle = '#27603f';
      c.beginPath(); c.moveTo(px + ox, py + oy - 34 * s);
      c.lineTo(px + ox - 9 * s, py + oy - 12 * s); c.lineTo(px + ox + 9 * s, py + oy - 12 * s); c.closePath(); c.fill();
    }
    text(c, '+DEF', px + TILE - 4, py + 10, 10, 'rgba(190,240,200,0.85)', 'right', SANS, 'bold');
  }
  if (ch === 'H') {
    c.fillStyle = 'rgba(0,0,0,0.18)';
    c.beginPath(); c.ellipse(px + 34, py + 48, 26, 12, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#77854c';
    c.beginPath(); c.ellipse(px + 34, py + 42, 24, 13, 0, Math.PI, 0); c.fill();
    c.strokeStyle = '#5b3a1e'; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(px + 34, py + 42); c.lineTo(px + 34, py + 16); c.stroke();
    c.fillStyle = '#e8b34b';
    c.beginPath(); c.moveTo(px + 34, py + 16); c.lineTo(px + 50, py + 21); c.lineTo(px + 34, py + 26); c.closePath(); c.fill();
    text(c, 'HILL', px + TILE - 4, py + 10, 10, 'rgba(255,230,160,0.9)', 'right', SANS, 'bold');
  }
  if (ch === '~') {
    c.strokeStyle = 'rgba(170,225,245,0.65)'; c.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = py + 16 + i * 18 + Math.sin(G.time * 1.6 + x + i) * 2;
      c.beginPath();
      for (let s = 0; s <= 4; s++) {
        const wx = px + 8 + s * 13, yy = wy + Math.sin(s * 1.7 + G.time * 2 + i) * 2.4;
        s === 0 ? c.moveTo(wx, yy) : c.lineTo(wx, yy);
      }
      c.stroke();
    }
  }
  if (ch === '=') {
    c.fillStyle = '#1d5f7a'; c.fillRect(px, py, TILE, 10); c.fillRect(px, py + TILE - 10, TILE, 10);
    c.fillStyle = '#9a7a52';
    for (let i = 0; i < 5; i++) c.fillRect(px + 4 + i * 13, py + 12, 10, TILE - 24);
    c.fillStyle = '#6e5436'; c.fillRect(px, py + 10, TILE, 4); c.fillRect(px, py + TILE - 14, TILE, 4);
  }
  if (ch === 'G') {
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 2;
    c.strokeRect(px + 5, py + 5, TILE - 10, TILE - 10);
    c.fillStyle = '#857a6a';
    c.fillRect(px + 10, py + 12, 12, 12); c.fillRect(px + 46, py + 12, 12, 12);
    c.fillRect(px + 10, py + 44, 12, 12); c.fillRect(px + 46, py + 44, 12, 12);
    c.strokeStyle = '#3a2c1c'; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(px + 34, py + 50); c.lineTo(px + 34, py + 20); c.stroke();
    c.fillStyle = '#c0392b';
    c.beginPath(); c.moveTo(px + 34, py + 20); c.lineTo(px + 52, py + 25); c.lineTo(px + 34, py + 31); c.closePath(); c.fill();
    text(c, 'FORT', px + TILE - 4, py + 10, 10, 'rgba(255,220,170,0.95)', 'right', SANS, 'bold');
  }
  c.strokeStyle = 'rgba(10,16,10,0.35)'; c.lineWidth = 1;
  c.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
  void h;
}

// ---------- unit silhouettes ----------
export function drawUnitFigure(c, u, cx, cy, s = 1) {
  const cl = CLASSES[u.cls];
  const f = u.facing || 1;
  c.save(); c.translate(cx, cy); c.scale(f * s, s);
  if (u.flash > 0) { c.shadowColor = '#fff'; c.shadowBlur = 18; }
  // shadow
  c.fillStyle = 'rgba(0,0,0,0.32)';
  c.beginPath(); c.ellipse(0, 24, 17, 5.5, 0, 0, Math.PI * 2); c.fill();
  const body = cl.color, trim = cl.trim, dark = 'rgba(0,0,0,0.28)';
  const riderLike = u.cls === 'rider' || u.cls === 'raider';
  if (riderLike) {
    // horse
    c.fillStyle = u.side === 'P' ? '#7a5230' : '#4a3436';
    c.beginPath(); c.ellipse(-2, 10, 19, 9, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.moveTo(10, 6); c.lineTo(21, -8); c.lineTo(26, -4); c.lineTo(17, 9); c.closePath(); c.fill();
    c.fillRect(-16, 14, 4.5, 12); c.fillRect(9, 14, 4.5, 12);
    c.strokeStyle = '#2e1d12'; c.lineWidth = 3.4;
    c.beginPath(); c.moveTo(-19, 4); c.quadraticCurveTo(-27, 12, -24, 22); c.stroke();
    c.fillStyle = trim; c.fillRect(-9, 0, 13, 7);   // saddle blanket
    // rider torso
    c.fillStyle = body; rr(c, -7, -18, 13, 19, 5); c.fill();
    c.fillStyle = '#f0c8a0'; c.beginPath(); c.arc(0, -24, 6.4, 0, Math.PI * 2); c.fill();
    c.fillStyle = trim; c.beginPath(); c.arc(0, -26, 6.6, Math.PI, 0); c.fill();
    c.strokeStyle = '#d9dee3'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(4, -12); c.lineTo(30, -20); c.stroke();       // lance
    c.fillStyle = trim;
    c.beginPath(); c.moveTo(30, -20); c.lineTo(22, -21); c.lineTo(26, -15); c.closePath(); c.fill();
  } else {
    // cloak / robe
    c.fillStyle = body;
    c.beginPath();
    c.moveTo(-11, 24); c.quadraticCurveTo(-13, -6, -6, -14);
    c.lineTo(7, -14); c.quadraticCurveTo(13, -4, 11, 24); c.closePath(); c.fill();
    c.fillStyle = dark; c.fillRect(-11, 17, 22, 7);
    c.fillStyle = trim; c.fillRect(-7, -4, 14, 3.4);                        // belt / sash
    // head
    c.fillStyle = u.side === 'P' ? '#f0c8a0' : '#c9a189';
    c.beginPath(); c.arc(0, -21, 7, 0, Math.PI * 2); c.fill();
    if (u.cls === 'mage' || u.cls === 'hexer') {
      c.fillStyle = body;
      c.beginPath(); c.moveTo(-11, -24); c.lineTo(2, -46); c.lineTo(11, -24); c.closePath(); c.fill();
      c.fillStyle = trim; c.fillRect(-12, -26, 24, 3.6);
      c.strokeStyle = '#5b3a1e'; c.lineWidth = 3.2;
      c.beginPath(); c.moveTo(13, 22); c.lineTo(16, -26); c.stroke();
      c.fillStyle = u.cls === 'mage' ? '#ffb347' : '#e879c6';
      c.shadowColor = c.fillStyle; c.shadowBlur = 12;
      c.beginPath(); c.arc(16, -30, 5.4, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;
    } else if (u.cls === 'archer' || u.cls === 'stinger') {
      c.fillStyle = body;
      c.beginPath(); c.arc(0, -23, 8.4, Math.PI * 0.95, Math.PI * 2.05); c.fill();  // hood
      c.strokeStyle = '#6e4a26'; c.lineWidth = 3.4;
      c.beginPath(); c.arc(15, -6, 15, -1.25, 1.25); c.stroke();                    // bow
      c.strokeStyle = 'rgba(240,240,230,0.85)'; c.lineWidth = 1.3;
      const bx = 15 + Math.cos(1.25) * 15, by = Math.sin(1.25) * 15;
      c.beginPath(); c.moveTo(bx, -6 - by); c.lineTo(bx, -6 + by); c.stroke();
      c.strokeStyle = '#d9dee3'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(4, -6); c.lineTo(27, -6); c.stroke();                // arrow
    } else if (u.cls === 'healer') {
      c.strokeStyle = '#ffd166'; c.lineWidth = 2.6; c.shadowColor = '#ffd166'; c.shadowBlur = 8;
      c.beginPath(); c.ellipse(0, -32, 8, 2.8, 0, 0, Math.PI * 2); c.stroke(); c.shadowBlur = 0;
      c.strokeStyle = '#8a6a3a'; c.lineWidth = 3.2;
      c.beginPath(); c.moveTo(13, 22); c.lineTo(13, -24); c.stroke();
      c.fillStyle = '#ffb703'; c.fillRect(9.5, -30, 7, 3); c.fillRect(11.5, -32, 3, 7);
    } else {  // blade / brute / warlord
      const big = u.cls === 'warlord' || u.cls === 'brute';
      if (big) {  // horns
        c.strokeStyle = '#e8ddc8'; c.lineWidth = 3.4;
        c.beginPath(); c.moveTo(-6, -26); c.quadraticCurveTo(-15, -30, -14, -38); c.stroke();
        c.beginPath(); c.moveTo(6, -26); c.quadraticCurveTo(15, -30, 14, -38); c.stroke();
      } else {
        c.fillStyle = trim; c.beginPath(); c.arc(0, -24, 7.2, Math.PI, 0); c.fill();
        c.fillRect(-7.2, -25, 14.4, 3);
      }
      // shield
      c.fillStyle = u.side === 'P' ? '#1f7a6d' : '#6e1f16';
      c.beginPath(); c.moveTo(-17, -12); c.lineTo(-6, -12); c.lineTo(-6, 6);
      c.quadraticCurveTo(-11, 14, -17, 6); c.closePath(); c.fill();
      c.strokeStyle = trim; c.lineWidth = 1.8; c.stroke();
      c.fillStyle = trim; c.beginPath(); c.arc(-11.5, -2, 3, 0, Math.PI * 2); c.fill();
      // sword / axe
      c.strokeStyle = '#e6ebef'; c.lineWidth = big ? 4.4 : 3.4;
      c.beginPath(); c.moveTo(9, -4); c.lineTo(24, -24); c.stroke();
      c.strokeStyle = '#5b3a1e'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(6, -1); c.lineTo(11, -7); c.stroke();
      if (u.cls === 'warlord') {
        c.fillStyle = '#f9e79f';
        c.beginPath(); c.moveTo(-8, -30); c.lineTo(-8, -38); c.lineTo(-3, -32);
        c.lineTo(0, -40); c.lineTo(3, -32); c.lineTo(8, -38); c.lineTo(8, -30); c.closePath(); c.fill();
      }
    }
  }
  c.restore();
}

function drawUnit(c, u) {
  const { cx, cy } = tileCenter(u.x + u.ox, u.y + u.oy);
  const cur = currentUnit();
  const isCur = cur && cur.id === u.id && G.phase === 'battle';
  let alpha = 1;
  if (u.dead) alpha = Math.max(0, 1 - u.deathT * 1.6);
  else if (u.acted && !isCur) alpha = 0.78;
  c.save(); c.globalAlpha = alpha;
  if (isCur) {
    const pulse = 1 + Math.sin(G.time * 5) * 0.06;
    c.strokeStyle = '#ffd166'; c.lineWidth = 3.4;
    c.beginPath(); c.ellipse(cx, cy + 25, 24 * pulse, 8.5 * pulse, 0, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#ffd166';
    c.beginPath(); c.moveTo(cx - 7, cy - 52); c.lineTo(cx + 7, cy - 52); c.lineTo(cx, cy - 42);
    c.closePath(); c.fill();
  }
  if (G.pending && G.pending.targetId === u.id) {
    c.strokeStyle = '#ff5252'; c.lineWidth = 3.4;
    c.beginPath(); c.arc(cx, cy, 29, 0, Math.PI * 2); c.stroke();
  }
  drawUnitFigure(c, u, cx, cy + 4, CLASSES[u.cls].boss ? 1.14 : 0.96);
  if (!u.dead) {
    // HP bar
    const w = 46, frac = Math.max(0, u.hp / u.maxhp);
    c.fillStyle = 'rgba(8,10,8,0.75)'; rr(c, cx - w / 2 - 1.5, cy - 40, w + 3, 9, 3); c.fill();
    c.fillStyle = frac > 0.5 ? '#58c472' : frac > 0.25 ? '#e8b34b' : '#e05252';
    if (frac > 0) { rr(c, cx - w / 2, cy - 38.5, w * frac, 6, 2.5); c.fill(); }
    text(c, `${u.hp}`, cx + w / 2 + 5, cy - 35.5, 11, '#fff', 'left', SANS, 'bold');
    // name pill + class badge
    c.font = `bold 11px ${SANS}`;
    const nw = c.measureText(u.name).width + 12;
    c.fillStyle = u.side === 'P' ? 'rgba(13,60,54,0.88)' : 'rgba(74,20,16,0.88)';
    rr(c, cx - nw / 2, cy + 26, nw, 15, 7); c.fill();
    text(c, u.name, cx, cy + 33.5, 11, '#fff', 'center', SANS, 'bold');
    c.fillStyle = CLASSES[u.cls].color;
    c.beginPath(); c.arc(cx + 26, cy + 24, 9, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 1.4; c.stroke();
    text(c, CLASSES[u.cls].icon, cx + 26, cy + 24.5, 11, u.cls === 'healer' ? '#7a5a12' : '#fff', 'center', SANS, 'bold');
    if (u.burn > 0) text(c, '🔥', cx - 26, cy - 22, 15, '#ff9f43', 'center');
    if (u.acted && !isCur) text(c, '✓', cx - 26, cy + 24, 14, 'rgba(220,230,220,0.9)', 'center', SANS, 'bold');
  }
  c.restore();
}

// ---------- top bar / turn order ----------
function drawTopBar(c) {
  c.fillStyle = 'rgba(16,14,18,0.92)'; c.fillRect(0, 0, W, 84);
  c.fillStyle = '#c0392b'; c.fillRect(0, 82, W, 2.4);
  // banner mark
  c.strokeStyle = '#8a6a3a'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(30, 14); c.lineTo(30, 70); c.stroke();
  c.fillStyle = '#c0392b';
  c.beginPath(); c.moveTo(30, 15); c.lineTo(72, 24); c.lineTo(30, 38); c.closePath(); c.fill();
  c.fillStyle = '#ffd166'; c.beginPath(); c.arc(43, 26, 4.6, 0, Math.PI * 2); c.fill();
  text(c, 'EMBER BANNER', 84, 30, 27, '#f5e6c8', 'left', SERIF, 'bold');
  text(c, `${battle().name}   ·   TURN ${G.turn}   ·   ${heroes().length} vs ${foes().length}`,
    85, 59, 14, '#cbb98f');
  text(c, 'TURN ORDER ▸', 402, 20, 13, '#ffd166', 'left', SANS, 'bold');
  const ids = G.order.filter((id) => { const u = byId(id); return u && alive(u); });
  const chipW = Math.min(78, 856 / Math.max(1, ids.length));
  ids.forEach((id, i) => {
    const u = byId(id);
    const x = 402 + i * chipW, isCur = i === G.orderIdx && G.phase === 'battle';
    c.fillStyle = isCur ? 'rgba(255,209,102,0.22)' : u.acted ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.10)';
    rr(c, x + 2, 30, chipW - 5, 46, 7); c.fill();
    if (isCur) { c.strokeStyle = '#ffd166'; c.lineWidth = 2.4; rr(c, x + 2, 30, chipW - 5, 46, 7); c.stroke(); }
    c.fillStyle = CLASSES[u.cls].color;
    c.beginPath(); c.arc(x + 17, 47, 11, 0, Math.PI * 2); c.fill();
    text(c, CLASSES[u.cls].icon, x + 17, 47.5, 12, u.cls === 'healer' ? '#7a5a12' : '#fff', 'center', SANS, 'bold');
    text(c, u.name.slice(0, 7), x + 31, 43, 12.5, u.acted && !isCur ? '#8d8574' : '#f2ead8', 'left', SANS, 'bold');
    text(c, `SPD ${u.spd}`, x + 31, 59, 10.5, '#a99f88');
    const w = chipW - 14, frac = Math.max(0, u.hp / u.maxhp);
    c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(x + 7, 69, w, 4.6);
    c.fillStyle = u.side === 'P' ? '#58c472' : '#e05252'; c.fillRect(x + 7, 69, w * frac, 4.6);
    if (isCur) text(c, '▼', x + chipW / 2, 24, 13, '#ffd166', 'center', SANS, 'bold');
  });
}

// ---------- right panel ----------
function panelBox(c, x, y, w, h, title) {
  c.fillStyle = 'rgba(24,20,24,0.94)'; rr(c, x, y, w, h, 10); c.fill();
  c.strokeStyle = 'rgba(255,209,102,0.28)'; c.lineWidth = 1.4; rr(c, x, y, w, h, 10); c.stroke();
  if (title) text(c, title, x + 14, y + 16, 13, '#ffd166', 'left', SANS, 'bold');
}

function drawPanel(c) {
  const x = PANEL_X, w = W - PANEL_X - 22;
  panelBox(c, x, BY, w, 52, 'OBJECTIVE');
  text(c, battle().objective, x + 14, BY + 37, 16.5, '#f2ead8', 'left', SANS, 'bold');

  const unit = currentUnit();
  panelBox(c, x, BY + 60, w, 142, unit && unit.side === 'E' ? 'ENEMY TURN' : 'NOW ACTING');
  if (unit) {
    drawUnitFigure(c, unit, x + 46, BY + 138, 1.05);
    text(c, `${unit.name}  Lv${unit.level}`, x + 86, BY + 92, 22, '#fff', 'left', SERIF, 'bold');
    text(c, CLASSES[unit.cls].label + ' · ' + CLASSES[unit.cls].weapon, x + 86, BY + 114, 14, '#cbb98f');
    const frac = Math.max(0, unit.hp / unit.maxhp);
    c.fillStyle = 'rgba(0,0,0,0.6)'; rr(c, x + 86, BY + 126, 190, 15, 4); c.fill();
    c.fillStyle = frac > 0.5 ? '#58c472' : frac > 0.25 ? '#e8b34b' : '#e05252';
    if (frac > 0) { rr(c, x + 87, BY + 127, 188 * frac, 13, 3.5); c.fill(); }
    text(c, `HP ${unit.hp}/${unit.maxhp}`, x + 86 + 95, BY + 133.5, 13, '#fff', 'center', SANS, 'bold');
    text(c, `ATK ${unit.atk}   DEF ${unit.def}   SPD ${unit.spd}   MOVE ${unit.move}   RANGE ${unit.minR}–${unit.maxR}`,
      x + 86, BY + 158, 13.5, '#e8ddc8', 'left', SANS, 'bold');
    const cd = unit.cooldown > 0 ? ` (ready in ${unit.cooldown})` : ' — READY [Q]';
    text(c, `★ ${CLASSES[unit.cls].special}${unit.side === 'P' ? cd : ''}`,
      x + 86, BY + 180, 14.5, unit.cooldown > 0 ? '#9a8f78' : '#ffd166', 'left', SANS, 'bold');
    if (unit.side === 'P') {
      const hint = G.mode === 'special' ? 'Pick a target tile / enemy for the special. Esc cancels.'
        : G.pending ? 'Click the target again (or Enter) to confirm. Esc cancels.'
        : G.mode === 'action' ? 'Attack a red-range foe, Q special, E wait, Esc undo move.'
        : 'Click a blue tile to move, or a foe to advance & strike.';
      wrap(c, hint, x + 14, BY + 196, w - 28, 13.5, '#b8e6c9', 17);
    } else wrap(c, 'The ash host moves… watch their ranges.', x + 14, BY + 196, w - 28, 13.5, '#ffb3a7', 17);
  }

  // forecast / inspect
  const fy = BY + 210;
  panelBox(c, x, fy, w, 138, 'FORECAST');
  drawForecast(c, x, fy, w);

  // buttons
  for (const b of BUTTONS) {
    const disabled = !unit || unit.side !== 'P' || G.locked ||
      (b.id === 'special' && unit.cooldown > 0) ||
      (b.id === 'undo' && !(G.mode === 'action' && G.preMove));
    const active = (b.id === 'special' && G.mode === 'special');
    c.fillStyle = active ? '#8a5a12' : disabled ? 'rgba(255,255,255,0.05)' : 'rgba(255,209,102,0.16)';
    rr(c, b.x, b.y, b.w, b.h, 8); c.fill();
    c.strokeStyle = active ? '#ffd166' : 'rgba(255,209,102,0.4)'; c.lineWidth = 1.6;
    rr(c, b.x, b.y, b.w, b.h, 8); c.stroke();
    text(c, b.label, b.x + b.w / 2, b.y + b.h / 2, 15.5,
      disabled ? '#776f5e' : '#f5e6c8', 'center', SANS, 'bold');
  }

  // log
  const ly = 546;
  panelBox(c, x, ly, w, 98, 'BATTLE LOG');
  G.log.slice(0, 4).forEach((entry, i) => {
    const s = entry.msg.length > 52 ? entry.msg.slice(0, 51) + '…' : entry.msg;
    text(c, '· ' + s, x + 14, ly + 38 + i * 17, 13.5, entry.color);
  });

  // legend
  const gy = 652;
  const items = [['#4a90d9', 'move'], ['#e05252', 'attack range'], ['#e8913a', 'can reach & hit']];
  items.forEach(([col, label], i) => {
    const lx = x + 6 + i * 132;
    c.fillStyle = col; c.globalAlpha = 0.75; rr(c, lx, gy, 20, 14, 3); c.fill(); c.globalAlpha = 1;
    text(c, label, lx + 25, gy + 7.5, 12.5, '#d8cdb2');
  });
  text(c, `Arrows+Enter aim · H help · M ${isMuted() ? 'unmute' : 'mute'} · P pause · R restart`,
    x + 6, gy + 32, 12.5, '#9a8f78');
}

function drawForecast(c, x, fy, w) {
  const unit = currentUnit();
  const p = G.pending;
  if (unit && p && p.kind === 'attack') {
    const def = byId(p.targetId);
    if (def) {
      const f = forecast(unit, def, { special: !!p.special });
      text(c, `${unit.name} ${p.special ? '★ ' + CLASSES[unit.cls].special : 'attacks'} → ${def.name}`,
        x + 14, fy + 40, 17, '#fff', 'left', SANS, 'bold');
      text(c, `DMG ${f.dmg}`, x + 14, fy + 70, 25, '#ffd166', 'left', SANS, 'bold');
      text(c, `HIT ${f.hit}%`, x + 128, fy + 70, 25, '#a7e8bd', 'left', SANS, 'bold');
      text(c, `CRIT ${f.crit}%`, x + 248, fy + 70, 25, '#ffb3e2', 'left', SANS, 'bold');
      text(c, `${def.name} HP ${def.hp} → ${f.defHpAfter}${f.kills ? '   ☠ LETHAL' : ''}   (${f.terrain})`,
        x + 14, fy + 98, 15, f.kills ? '#ffd166' : '#e8ddc8', 'left', SANS, 'bold');
      text(c, f.counter
        ? `Counter: ${f.counter.dmg} dmg at ${f.counter.hit}%${f.counter.kills ? ' — WOULD KILL YOU' : ''}`
        : 'No counterattack — out of their range.',
        x + 14, fy + 120, 14.5, f.counter && f.counter.kills ? '#ff8a75' : '#b8c4ce');
      return;
    }
  }
  if (unit && p && p.kind === 'heal') {
    const t = byId(p.targetId);
    if (t) {
      text(c, `${unit.name} mends ${t.name}`, x + 14, fy + 44, 18, '#fff', 'left', SANS, 'bold');
      text(c, `+${Math.min(t.maxhp - t.hp, 12 + unit.level)} HP`, x + 14, fy + 78, 27, '#a7e8bd', 'left', SANS, 'bold');
      text(c, `HP ${t.hp} → ${Math.min(t.maxhp, t.hp + 12 + unit.level)} of ${t.maxhp}. Click again to confirm.`,
        x + 14, fy + 112, 15, '#e8ddc8');
      return;
    }
  }
  if (unit && p && (p.kind === 'aoe' || p.kind === 'radiant')) {
    text(c, `★ ${CLASSES[unit.cls].special}`, x + 14, fy + 44, 19, '#ffd166', 'left', SANS, 'bold');
    wrap(c, CLASSES[unit.cls].spNote + ' Click the target again (or Enter) to unleash it.',
      x + 14, fy + 74, w - 28, 15, '#e8ddc8', 20);
    return;
  }
  // inspect hovered / selected unit, else terrain under cursor
  const hoverUnit = G.hover ? unitAt(G.hover.x, G.hover.y) : null;
  const shown = hoverUnit || byId(G.inspectId);
  if (shown && alive(shown)) {
    drawUnitFigure(c, shown, x + 40, fy + 82, 0.9);
    text(c, `${shown.name} — ${CLASSES[shown.cls].label}`, x + 74, fy + 42, 17, '#fff', 'left', SANS, 'bold');
    text(c, `HP ${shown.hp}/${shown.maxhp} · ATK ${shown.atk} · DEF ${shown.def} · SPD ${shown.spd} · MOV ${shown.move} · RNG ${shown.minR}–${shown.maxR}`,
      x + 74, fy + 66, 14.5, '#e8ddc8');
    const t = terrainAt(shown.x, shown.y);
    text(c, `On ${t.name}: ${t.note}`, x + 74, fy + 88, 13.5, '#b8c4ce');
    if (unit && unit.side === 'P' && shown.side === 'E') {
      const f = forecast(unit, shown);
      text(c, inRange(unit, shown)
        ? `If ${unit.name} strikes now: ${f.dmg} dmg, ${f.hit}% hit${f.counter ? `, counter ${f.counter.dmg}` : ', no counter'}`
        : `${unit.name} must move into range ${unit.minR}–${unit.maxR} to strike ${shown.name}.`,
        x + 14, fy + 118, 14.5, '#ffd166');
    } else if (shown.side === 'E') {
      text(c, `Threat: moves ${shown.move}, strikes at range ${shown.minR}–${shown.maxR}.`,
        x + 14, fy + 118, 14.5, '#ffb3a7');
    } else {
      text(c, `★ ${CLASSES[shown.cls].special}: ${CLASSES[shown.cls].spNote}`.slice(0, 58),
        x + 14, fy + 118, 13.5, '#cbb98f');
    }
    return;
  }
  const cur = G.cursor;
  const t = terrainAt(cur.x, cur.y);
  text(c, t.name, x + 14, fy + 44, 18, '#fff', 'left', SANS, 'bold');
  wrap(c, t.note + ' Hover any unit to inspect it; hover a foe to preview the strike.',
    x + 14, fy + 74, w - 28, 15, '#e8ddc8', 20);
}

// ---------- board ----------
let highlightCache = { sig: '', moveSet: new Set(), atkSet: new Set(), threatSet: new Set() };
function drawBoard(c) {
  const unit = currentUnit();
  const playerTurn = G.phase === 'battle' && unit && unit.side === 'P' && !G.locked;
  const sig = playerTurn
    ? [unit.id, unit.x, unit.y, G.mode, G.turn,
       G.units.map((u) => u.dead ? 'x' : u.x + ',' + u.y).join(';')].join('|')
    : '';
  let moveSet = new Set(), atkSet = new Set(), threatSet = new Set();
  if (sig === highlightCache.sig) {
    ({ moveSet, atkSet, threatSet } = highlightCache);
  } else {
  if (playerTurn && (G.mode === 'move')) {
    moveSet = new Set([...reachable(unit).keys()]);
    threatSet = threatTiles(unit);
  }
  if (playerTurn && (G.mode === 'move' || G.mode === 'action' || G.mode === 'special')) {
    if (G.mode === 'special' && unit.cls === 'archer') {
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
        if (d >= 2 && d <= 4) atkSet.add(key(x, y));
      }
    } else if (G.mode === 'special' && unit.cls === 'mage') {
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
        if (d >= 1 && d <= 3) atkSet.add(key(x, y));
      }
    } else {
      atkSet = new Set(attackTiles(unit).map((t) => key(t.x, t.y)));
    }
  }
  highlightCache = { sig, moveSet, atkSet, threatSet };
  }
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTile(c, x, y);
  // highlights
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const px = BX + x * TILE, py = BY + y * TILE, k = key(x, y);
    if (threatSet.has(k) && !moveSet.has(k) && !atkSet.has(k)) {
      c.fillStyle = 'rgba(232,145,58,0.20)'; c.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      c.fillStyle = 'rgba(232,145,58,0.85)';
      c.beginPath(); c.arc(px + TILE - 9, py + 9, 3.4, 0, Math.PI * 2); c.fill();
    }
    if (moveSet.has(k) && !(unit && x === unit.x && y === unit.y)) {
      c.fillStyle = 'rgba(74,144,217,0.42)'; c.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      c.strokeStyle = 'rgba(150,200,255,0.75)'; c.lineWidth = 1.6;
      c.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
    }
    if (atkSet.has(k)) {
      const occ = unitAt(x, y);
      c.fillStyle = occ && occ.side === 'E' ? 'rgba(224,82,82,0.38)' : 'rgba(224,82,82,0.20)';
      c.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      c.strokeStyle = 'rgba(255,120,110,0.65)'; c.lineWidth = 1.4;
      c.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
    }
  }
  // AoE preview
  const aoeTile = G.pending && G.pending.kind === 'aoe' ? G.pending
    : (G.mode === 'special' && (unit?.cls === 'mage' || unit?.cls === 'archer') && G.hover
      ? { tx: G.hover.x, ty: G.hover.y } : null);
  if (aoeTile && unit) {
    const volley = unit.cls === 'archer';
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const inside = volley
        ? Math.abs(x - aoeTile.tx) + Math.abs(y - aoeTile.ty) <= 1
        : Math.abs(x - aoeTile.tx) <= 1 && Math.abs(y - aoeTile.ty) <= 1;
      if (!inside) continue;
      const px = BX + x * TILE, py = BY + y * TILE;
      c.fillStyle = 'rgba(255,159,67,0.45)'; c.fillRect(px + 1, py + 1, TILE - 2, TILE - 2);
      c.strokeStyle = '#ff9f43'; c.lineWidth = 2.4; c.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
    }
  }
  if (G.pending && G.pending.kind === 'radiant' && unit) {
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (Math.abs(x - unit.x) + Math.abs(y - unit.y) > 2) continue;
      c.fillStyle = 'rgba(167,232,189,0.30)';
      c.fillRect(BX + x * TILE + 2, BY + y * TILE + 2, TILE - 4, TILE - 4);
    }
  }
  // forecast arrow
  if (G.pending && G.pending.targetId && unit) {
    const t = byId(G.pending.targetId);
    if (t) {
      const a = tileCenter(unit.x, unit.y), b = tileCenter(t.x, t.y);
      c.strokeStyle = '#ffd166'; c.lineWidth = 3; c.setLineDash([8, 6]);
      c.beginPath(); c.moveTo(a.cx, a.cy - 18); c.lineTo(b.cx, b.cy - 18); c.stroke();
      c.setLineDash([]);
      const ang = Math.atan2(b.cy - a.cy, b.cx - a.cx);
      c.fillStyle = '#ffd166';
      c.beginPath();
      c.moveTo(b.cx - Math.cos(ang) * 26, b.cy - 18 - Math.sin(ang) * 26);
      c.lineTo(b.cx - Math.cos(ang - 2.6) * 40, b.cy - 18 - Math.sin(ang - 2.6) * 40);
      c.lineTo(b.cx - Math.cos(ang + 2.6) * 40, b.cy - 18 - Math.sin(ang + 2.6) * 40);
      c.closePath(); c.fill();
    }
  }
  // cursor + hover
  const drawCursor = (t, color, lw) => {
    if (!t) return;
    const px = BX + t.x * TILE, py = BY + t.y * TILE, L = 15;
    c.strokeStyle = color; c.lineWidth = lw;
    for (const [cx0, cy0, dx, dy] of [[px + 2, py + 2, 1, 1], [px + TILE - 2, py + 2, -1, 1],
        [px + 2, py + TILE - 2, 1, -1], [px + TILE - 2, py + TILE - 2, -1, -1]]) {
      c.beginPath(); c.moveTo(cx0 + dx * L, cy0); c.lineTo(cx0, cy0); c.lineTo(cx0, cy0 + dy * L); c.stroke();
    }
  };
  drawCursor(G.hover, 'rgba(255,255,255,0.55)', 2);
  if (G.phase === 'battle') drawCursor(G.cursor, '#ffffff', 3);
  // units sorted by row
  const sorted = [...G.units].sort((a, b) => (a.y + a.oy) - (b.y + b.oy));
  for (const u of sorted) if (!u.dead || u.deathT < 0.7) drawUnit(c, u);
  // projectiles
  for (const p of G.projectiles) {
    const a = tileCenter(p.x, p.y), b = tileCenter(p.tx, p.ty);
    const cx = a.cx + (b.cx - a.cx) * p.t;
    const cy = a.cy + (b.cy - a.cy) * p.t - Math.sin(p.t * Math.PI) * 46;
    c.fillStyle = p.color; c.shadowColor = p.color; c.shadowBlur = 10;
    c.beginPath(); c.arc(cx, cy, 5, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;
  }
  // particles + floats (tile coords)
  for (const p of G.particles) {
    const { cx, cy } = tileCenter(p.x, p.y);
    c.globalAlpha = Math.max(0, 1 - p.t / p.life);
    c.fillStyle = p.color;
    c.beginPath(); c.arc(cx, cy, p.r, 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
  for (const f of G.floats) {
    const { cx, cy } = tileCenter(f.x, f.y);
    const yy = cy - 46 - f.t * 42;
    c.globalAlpha = Math.max(0, 1 - f.t / f.life);
    c.font = `bold ${f.big ? 25 : 19}px ${SANS}`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 4; c.strokeStyle = 'rgba(10,8,8,0.85)';
    c.strokeText(f.text, cx, yy);
    c.fillStyle = f.color; c.fillText(f.text, cx, yy);
  }
  c.globalAlpha = 1;
  c.strokeStyle = 'rgba(255,209,102,0.4)'; c.lineWidth = 2.4;
  c.strokeRect(BX - 1, BY - 1, COLS * TILE + 2, ROWS * TILE + 2);
}

// ---------- overlays ----------
function drawBanner(c) {
  if (!G.banner) return;
  const b = G.banner;
  const alpha = Math.min(1, b.t / 0.4, (b.dur - b.t) / 0.25 + 0.2);
  c.save(); c.globalAlpha = Math.max(0, Math.min(1, alpha));
  const w = 640, x = (BX + COLS * TILE / 2) - w / 2, y = 300;
  c.fillStyle = 'rgba(18,12,14,0.92)'; rr(c, x, y, w, 118, 14); c.fill();
  c.strokeStyle = '#ffd166'; c.lineWidth = 2.4; rr(c, x, y, w, 118, 14); c.stroke();
  text(c, b.text, x + w / 2, y + 40, 36, '#ffd166', 'center', SERIF, 'bold');
  if (b.sub) wrap(c, b.sub, x + w / 2, y + 78, w - 70, 16.5, '#e8ddc8', 21, 'center');
  c.restore();
}

function drawTitle(c) {
  const grad = c.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, 'rgba(24,10,12,0.94)');
  grad.addColorStop(0.55, 'rgba(20,16,26,0.90)');
  grad.addColorStop(1, 'rgba(10,26,24,0.94)');
  c.fillStyle = grad; c.fillRect(0, 0, W, H);
  // ember motes
  for (let i = 0; i < 60; i++) {
    const ex = hash2(i, 7) * W, ey = (hash2(i, 13) * H + G.time * (12 + hash2(i, 3) * 22)) % H;
    c.fillStyle = `rgba(255,${150 + Math.floor(hash2(i, 5) * 70)},60,${0.25 + hash2(i, 9) * 0.5})`;
    c.beginPath(); c.arc(ex, H - ey, 1.6 + hash2(i, 11) * 2.4, 0, Math.PI * 2); c.fill();
  }
  text(c, 'EMBER BANNER', W / 2, 118, 76, '#f5e6c8', 'center', SERIF, 'bold');
  text(c, 'Five heroes. Three battles. One banner against the ash.',
    W / 2, 168, 21, '#ffd166', 'center', SERIF, 'italic');
  // hero lineup
  const lineup = heroes();
  lineup.forEach((u, i) => {
    const cx = W / 2 + (i - 2) * 128, cy = 262;
    c.fillStyle = 'rgba(255,209,102,0.10)';
    c.beginPath(); c.ellipse(cx, cy + 34, 46, 13, 0, 0, Math.PI * 2); c.fill();
    drawUnitFigure(c, { ...u, facing: 1, flash: 0 }, cx, cy, 1.55);
    text(c, u.name, cx, cy + 62, 17, '#fff', 'center', SANS, 'bold');
    text(c, CLASSES[u.cls].label, cx, cy + 83, 13.5, '#cbb98f', 'center');
  });
  const bx = W / 2 - 430, by = 408, bw = 860, bh = 196;
  c.fillStyle = 'rgba(16,14,18,0.88)'; rr(c, bx, by, bw, bh, 14); c.fill();
  c.strokeStyle = 'rgba(255,209,102,0.45)'; c.lineWidth = 1.8; rr(c, bx, by, bw, bh, 14); c.stroke();
  const lines = [
    'Units act in initiative order (top bar) — fastest first, both sides mixed.',
    'Click blue tiles to move; red tiles are attack range; orange dots can be reached & hit.',
    'Click a foe to preview damage / hit / crit / counter, click again to strike.',
    'Forest and forts give cover, hills extend ranged fire, water blocks the way.',
    'Q unleashes a class special · E waits · Esc undoes · arrows + Enter aim · M mutes.',
  ];
  lines.forEach((s, i) => text(c, s, W / 2, by + 34 + i * 30, 17.5, '#e8ddc8', 'center'));
  const pulse = 0.75 + Math.sin(G.time * 4) * 0.25;
  c.globalAlpha = pulse;
  text(c, '▶  CLICK OR PRESS ENTER TO RAISE THE BANNER', W / 2, 652, 24, '#ffd166', 'center', SANS, 'bold');
  c.globalAlpha = 1;
}

function drawEndOverlay(c) {
  if (!['clear', 'victory', 'defeat'].includes(G.phase)) return;
  c.fillStyle = 'rgba(12,10,14,0.62)'; c.fillRect(0, 84, W, H - 84);
  const w = 660, x = W / 2 - w / 2, y = 208, h = 300;
  c.fillStyle = 'rgba(20,16,20,0.96)'; rr(c, x, y, w, h, 16); c.fill();
  c.strokeStyle = G.phase === 'defeat' ? '#e05252' : '#ffd166'; c.lineWidth = 2.6;
  rr(c, x, y, w, h, 16); c.stroke();
  const title = G.phase === 'victory' ? '🏆 THE BANNER PREVAILS'
    : G.phase === 'clear' ? '⚔ BATTLE WON' : '☠ THE BANNER FALLS';
  text(c, title, W / 2, y + 52, 40, G.phase === 'defeat' ? '#ff8a75' : '#ffd166', 'center', SERIF, 'bold');
  const sub = G.phase === 'victory'
    ? 'The Ash Warlord is routed and dawn returns to the ford, the chapel and the court.'
    : G.phase === 'clear'
      ? `${battle().name} is yours. Heroes mend 40% and keep their levels. Next: ${BATTLES[G.battleIdx + 1].name}.`
      : 'The ash host holds the field. Regroup and try the battle again — levels are kept.';
  wrap(c, sub, W / 2, y + 98, w - 90, 17.5, '#e8ddc8', 23, 'center');
  const rows = heroes().length ? G.units.filter((u) => u.side === 'P') : [];
  rows.forEach((u, i) => {
    const cx = W / 2 + (i - 2) * 118, cy = y + 176;
    c.globalAlpha = u.dead ? 0.4 : 1;
    drawUnitFigure(c, { ...u, facing: 1, flash: 0 }, cx, cy, 1.15);
    text(c, `${u.name} Lv${u.level}`, cx, cy + 48, 14.5, '#fff', 'center', SANS, 'bold');
    c.globalAlpha = 1;
  });
  text(c, `Foes routed: ${G.stats.kills}    ·    Heroes fallen: ${G.stats.fallen}    ·    Rounds fought: ${G.stats.turns + G.turn}`,
    W / 2, y + 248, 16, '#cbb98f', 'center', SANS, 'bold');
  const prompt = G.phase === 'victory' ? 'Click or press Enter for a new campaign'
    : G.phase === 'clear' ? 'Click or press Enter to march to the next battle'
    : 'Click or press Enter to retry this battle';
  const pulse = 0.75 + Math.sin(G.time * 4) * 0.25;
  c.globalAlpha = pulse;
  text(c, '▶ ' + prompt, W / 2, y + 278, 19, '#ffd166', 'center', SANS, 'bold');
  c.globalAlpha = 1;
}

function drawHelp(c) {
  if (!G.help) return;
  c.fillStyle = 'rgba(10,8,12,0.78)'; c.fillRect(0, 0, W, H);
  const w = 820, x = W / 2 - w / 2, y = 92, h = 536;
  c.fillStyle = 'rgba(22,18,22,0.98)'; rr(c, x, y, w, h, 16); c.fill();
  c.strokeStyle = '#ffd166'; c.lineWidth = 2.2; rr(c, x, y, w, h, 16); c.stroke();
  text(c, 'HOW TO PLAY — EMBER BANNER', W / 2, y + 42, 30, '#ffd166', 'center', SERIF, 'bold');
  const lines = [
    ['Goal', 'Rout every foe in three battles. The last is the Ash Warlord himself.'],
    ['Turn order', 'Every unit acts once per round in initiative (SPD) order — see the top bar.'],
    ['Move & strike', 'Blue tiles = movement. Red = attack range from here. Orange dots = tiles you'],
    ['', 'can reach and hit after moving. Click a foe to advance into range automatically.'],
    ['Forecast', 'Clicking a foe previews damage, hit %, crit % and their counterattack.'],
    ['', 'Click again (or Enter) to commit. Esc cancels, and undoes a move not yet spent.'],
    ['Terrain', 'Cinderwood +2 DEF/+15 evade · Banner Fort +3 DEF and heals · Watch Hill'],
    ['', '+1 range & +2 ATK for ranged units · Glasswater is impassable · bridges cross it.'],
    ['Specials [Q]', 'Cinder Arc (burning strike) · Thorn Volley · Bannerfire (3×3 blast) ·'],
    ['', 'Radiant Mend (heal allies) · Full Charge (+1 dmg per tile ridden). 3-round recharge.'],
    ['Mira heals', 'Click a wounded ally within 2 tiles to mend them instead of attacking.'],
    ['Growth', 'Hits, kills and heals earn XP. Levels raise HP, ATK and DEF between battles.'],
    ['Keys', 'Arrows/WASD + Enter aim · Q special · E wait · Esc undo · H help · M mute ·'],
    ['', 'P pause · R restart campaign. Mouse does everything too.'],
  ];
  lines.forEach(([k, v], i) => {
    if (k) text(c, k, x + 44, y + 92 + i * 30, 16.5, '#ffd166', 'left', SANS, 'bold');
    text(c, v, x + 196, y + 92 + i * 30, 16.5, '#e8ddc8');
  });
  text(c, 'Press H or click to close', W / 2, y + h - 30, 16, '#9a8f78', 'center');
}

export function draw(c) {
  c.save();
  const bg = c.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#241a1c'); bg.addColorStop(1, '#141a16');
  c.fillStyle = bg; c.fillRect(0, 0, W, H);
  if (G.shake > 0) {
    const s = G.shake * 14;
    c.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawBoard(c);
  drawTopBar(c);
  drawPanel(c);
  drawBanner(c);
  if (G.phase === 'title') drawTitle(c);
  drawEndOverlay(c);
  drawHelp(c);
  if (G.paused && G.phase === 'battle') {
    c.fillStyle = 'rgba(10,8,12,0.6)'; c.fillRect(0, 0, W, H);
    text(c, '⏸ PAUSED', W / 2, H / 2 - 16, 44, '#ffd166', 'center', SERIF, 'bold');
    text(c, 'Press P to resume', W / 2, H / 2 + 30, 18, '#e8ddc8', 'center');
  }
  c.restore();
}
