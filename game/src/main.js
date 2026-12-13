// EMBER BANNER — boot, input (mouse + keyboard) and the frame loop.
import { BX, BY, COLS, ROWS, TILE } from './config.js';
import { BUTTONS, G, cancelOrUndo, clickTile, confirmPending, currentUnit, newGame,
  setupBattle, startCampaign, toggleSpecial, update, waitUnit } from './game.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';
import { isMuted, setMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1) || 1;
newGame(seed);
const shot = params.get('shot');
if (shot) stageShot(shot);
window.__ember = { G, clickTile, currentUnit, startCampaign, setupBattle };

function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * canvas.width / r.width,
           y: (e.clientY - r.top) * canvas.height / r.height };
}
function tileFrom(p) {
  const x = Math.floor((p.x - BX) / TILE), y = Math.floor((p.y - BY) / TILE);
  return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
}

canvas.addEventListener('mousemove', (e) => {
  const t = tileFrom(toGame(e));
  G.hover = t;
  if (t && G.phase === 'battle' && !G.locked) G.cursor = { ...t };
});
canvas.addEventListener('click', async (e) => {
  const p = toGame(e);
  if (G.help) { G.help = false; return; }
  if (G.phase === 'battle') {
    for (const b of BUTTONS) {
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
        if (b.id === 'special') toggleSpecial();
        else if (b.id === 'wait') await waitUnit();
        else if (b.id === 'undo') cancelOrUndo();
        else if (b.id === 'help') G.help = true;
        return;
      }
    }
  }
  const t = tileFrom(p);
  if (t) await clickTile(t.x, t.y);
  else if (G.phase !== 'battle') await clickTile(G.cursor.x, G.cursor.y);
});

window.addEventListener('keydown', async (e) => {
  const k = e.code;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(k)) e.preventDefault();
  if (k === 'KeyM') { setMuted(!isMuted()); return; }
  if (k === 'KeyH') { G.help = !G.help; return; }
  if (G.help) { if (k === 'Escape' || k === 'Enter') G.help = false; return; }
  if (k === 'KeyP' && G.phase === 'battle') { G.paused = !G.paused; return; }
  if (k === 'KeyR') { startCampaign(); return; }
  if (G.phase !== 'battle') {
    if (k === 'Enter' || k === 'Space') await clickTile(G.cursor.x, G.cursor.y);
    return;
  }
  const move = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
    ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }[k];
  if (move) {
    G.cursor.x = Math.max(0, Math.min(COLS - 1, G.cursor.x + move[0]));
    G.cursor.y = Math.max(0, Math.min(ROWS - 1, G.cursor.y + move[1]));
    G.hover = { ...G.cursor };
    sfx.select();
    return;
  }
  if (k === 'Enter' || k === 'Space') {
    if (G.pending && G.cursor.x === G.pending.tx && G.cursor.y === G.pending.ty)
      await confirmPending();
    else await clickTile(G.cursor.x, G.cursor.y);
  }
  else if (k === 'KeyQ') toggleSpecial();
  else if (k === 'KeyE') await waitUnit();
  else if (k === 'Escape') cancelOrUndo();
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  update(dt);
  draw(ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
