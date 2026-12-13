// EMBER BANNER — battle state, movement, combat, enemy AI and turn flow.
import { BATTLES, CLASSES, COLS, ROWS, TERRAIN, HEROES } from './config.js';
import { makeRng } from './random.js';
import { sfx } from './audio.js';

export const G = {
  phase: 'title', battleIdx: 0, turn: 1, units: [], order: [], orderIdx: 0,
  mode: 'move', cursor: { x: 1, y: 4 }, hover: null, inspectId: null,
  pending: null, preMove: null, locked: false, paused: false, help: false,
  log: [], floats: [], particles: [], projectiles: [], banner: null,
  shake: 0, time: 0, rng: makeRng(1), seed: 1, campaign: null,
  stats: { kills: 0, fallen: 0, turns: 0 }, snapshot: null, message: '',
};
let nextId = 1;
const timers = [];
const tweens = [];
export const wait = (sec) => new Promise((res) => timers.push({ t: sec, res }));
// Time-based tween: progresses with elapsed dt, so slow frames still finish on schedule.
export const tween = (dur, fn) => new Promise((res) => tweens.push({ t: 0, dur, fn, res }));
export const key = (x, y) => x + ',' + y;
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const battle = () => BATTLES[G.battleIdx];
export const terrainAt = (x, y) => TERRAIN[battle().map[y][x]];
export const tileChar = (x, y) => battle().map[y][x];
export const alive = (u) => u && !u.dead;
export const unitAt = (x, y) => G.units.find((u) => alive(u) && u.x === x && u.y === y) || null;
export const byId = (id) => G.units.find((u) => u.id === id) || null;
export const currentUnit = () => byId(G.order[G.orderIdx]);
export const heroes = () => G.units.filter((u) => u.side === 'P' && alive(u));
export const foes = () => G.units.filter((u) => u.side === 'E' && alive(u));
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export const BUTTONS = [
  { id: 'special', label: 'Special  [Q]', x: 874, y: 452, w: 178, h: 40 },
  { id: 'wait', label: 'Wait  [E]', x: 1064, y: 452, w: 178, h: 40 },
  { id: 'undo', label: 'Undo move  [Esc]', x: 874, y: 500, w: 178, h: 36 },
  { id: 'help', label: 'How to play  [H]', x: 1064, y: 500, w: 178, h: 36 },
];

export function log(msg, color = '#e8ddc8') {
  G.log.unshift({ msg, color }); G.log = G.log.slice(0, 6);
}
export function banner(text, sub = '', dur = 1.6) { G.banner = { text, sub, t: dur, dur }; }
export function floatText(x, y, text, color = '#fff', big = false) {
  G.floats.push({ x, y, text, color, big, t: 0, life: big ? 1.5 : 1.1 });
}
export function burst(x, y, color, n = 16, speed = 90) {
  for (let i = 0; i < n; i++) {
    const a = G.rng.next() * Math.PI * 2, s = speed * (0.3 + G.rng.next());
    G.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40,
      t: 0, life: 0.45 + G.rng.next() * 0.5, color, r: 2 + G.rng.next() * 3 });
  }
}

function makeUnit(side, cls, name, x, y, saved = null) {
  const c = CLASSES[cls];
  const u = { id: nextId++, side, cls, name, x, y, ox: 0, oy: 0, facing: side === 'P' ? 1 : -1,
    maxhp: c.hp, hp: c.hp, atk: c.atk, def: c.def, spd: c.spd, move: c.move,
    minR: c.minR, maxR: c.maxR, level: 1, xp: 0, cooldown: 0, burn: 0,
    dead: false, deathT: 0, movedTiles: 0, acted: false, flash: 0 };
  if (saved) Object.assign(u, saved, { x, y, dead: false, deathT: 0, burn: 0, cooldown: 0, movedTiles: 0 });
  return u;
}

export function newGame(seed = 1) {
  G.seed = seed; G.rng = makeRng(seed);
  G.phase = 'title'; G.battleIdx = 0; G.campaign = null;
  G.stats = { kills: 0, fallen: 0, turns: 0 };
  setupBattle(0, false);
  G.phase = 'title';
}

export function startCampaign() {
  G.rng = makeRng(G.seed);
  G.campaign = HEROES.map((h) => ({ cls: h.cls, name: h.name, level: 1, xp: 0,
    maxhp: CLASSES[h.cls].hp, hp: CLASSES[h.cls].hp, atk: CLASSES[h.cls].atk,
    def: CLASSES[h.cls].def, spd: CLASSES[h.cls].spd }));
  G.stats = { kills: 0, fallen: 0, turns: 0 };
  setupBattle(0, true);
}

export function setupBattle(idx, announce = true) {
  G.battleIdx = idx; G.turn = 1; G.orderIdx = 0; G.mode = 'move';
  G.pending = null; G.preMove = null; G.locked = false; G.log = [];
  G.floats = []; G.particles = []; G.projectiles = [];
  const b = battle();
  if (!G.campaign) {
    G.campaign = HEROES.map((h) => ({ cls: h.cls, name: h.name, level: 1, xp: 0,
      maxhp: CLASSES[h.cls].hp, hp: CLASSES[h.cls].hp, atk: CLASSES[h.cls].atk,
      def: CLASSES[h.cls].def, spd: CLASSES[h.cls].spd }));
  }
  G.units = b.heroes.map(([x, y], i) => {
    const s = G.campaign[i];
    return makeUnit('P', s.cls, s.name, x, y,
      { level: s.level, xp: s.xp, maxhp: s.maxhp, hp: Math.max(1, s.hp), atk: s.atk, def: s.def, spd: s.spd });
  });
  for (const f of b.foes) G.units.push(makeUnit('E', f.cls, f.name, f.x, f.y));
  G.snapshot = JSON.parse(JSON.stringify(G.campaign));
  buildOrder();
  const cur = currentUnit();
  if (cur) G.cursor = { x: cur.x, y: cur.y };
  G.phase = 'battle';
  log(b.objective, '#ffd166');
  if (announce) banner(b.name, b.intro, 2.2);
}

function saveCampaign(healFrac = 0) {
  for (const u of G.units.filter((v) => v.side === 'P')) {
    const s = G.campaign.find((c) => c.name === u.name);
    if (!s) continue;
    s.level = u.level; s.xp = u.xp; s.maxhp = u.maxhp; s.atk = u.atk; s.def = u.def; s.spd = u.spd;
    s.hp = u.dead ? Math.ceil(u.maxhp * 0.5)
      : Math.min(u.maxhp, u.hp + Math.ceil(u.maxhp * healFrac));
  }
}

function buildOrder() {
  G.order = G.units.filter(alive)
    .sort((a, b) => b.spd - a.spd || (a.side === b.side ? a.name.localeCompare(b.name) : a.side === 'P' ? -1 : 1))
    .map((u) => u.id);
  G.orderIdx = 0;
  for (const u of G.units) u.acted = false;
}

// ---------- movement ----------
export function reachable(unit) {
  const seen = new Map();
  const start = { x: unit.x, y: unit.y, cost: 0, path: [{ x: unit.x, y: unit.y }] };
  seen.set(key(unit.x, unit.y), start);
  const queue = [start];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inBoard(x, y)) continue;
      const t = terrainAt(x, y);
      if (t.cost >= 99) continue;
      const occ = unitAt(x, y);
      if (occ && occ.side !== unit.side) continue;      // cannot pass through foes
      const cost = cur.cost + t.cost;
      if (cost > unit.move) continue;
      const k = key(x, y);
      if (seen.has(k) && seen.get(k).cost <= cost) continue;
      const node = { x, y, cost, path: [...cur.path, { x, y }] };
      seen.set(k, node); queue.push(node);
    }
  }
  // cannot stop on an occupied tile (except own start)
  for (const [k, n] of [...seen]) {
    const occ = unitAt(n.x, n.y);
    if (occ && occ.id !== unit.id) seen.delete(k);
  }
  return seen;
}

export function effRange(unit, x = unit.x, y = unit.y) {
  let maxR = unit.maxR, atkBonus = 0;
  if (tileChar(x, y) === 'H' && unit.maxR >= 2) { maxR += 1; atkBonus = 2; }
  return { minR: unit.minR, maxR, atkBonus };
}
export function attackTiles(unit, x = unit.x, y = unit.y) {
  const { minR, maxR } = effRange(unit, x, y);
  const out = [];
  for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
    const d = Math.abs(tx - x) + Math.abs(ty - y);
    if (d >= minR && d <= maxR) out.push({ x: tx, y: ty });
  }
  return out;
}
export function threatTiles(unit) {
  const set = new Set();
  for (const n of reachable(unit).values())
    for (const t of attackTiles(unit, n.x, n.y)) set.add(key(t.x, t.y));
  return set;
}
export function inRange(att, def, x = att.x, y = att.y) {
  const { minR, maxR } = effRange(att, x, y);
  const d = Math.abs(def.x - x) + Math.abs(def.y - y);
  return d >= minR && d <= maxR;
}

// ---------- combat math ----------
export function forecast(att, def, opts = {}) {
  const { atkBonus } = effRange(att);
  let atk = att.atk + atkBonus;
  if (opts.special && (att.cls === 'blade' || att.cls === 'brute' || att.cls === 'warlord')) atk += 5;
  if (opts.special && (att.cls === 'rider' || att.cls === 'raider')) atk += att.movedTiles;
  const t = terrainAt(def.x, def.y);
  const dmg = Math.max(1, atk - def.def - t.def);
  const hit = Math.max(35, Math.min(98, 88 + (att.spd - def.spd) * 2 - t.eva));
  const crit = att.cls === 'archer' || att.cls === 'stinger' ? 18 : 10;
  let counter = null;
  if (!opts.aoe && alive(def) && inRange(def, att)) {
    const ct = terrainAt(att.x, att.y);
    const cd = Math.max(1, Math.round((def.atk + effRange(def).atkBonus - att.def - ct.def) * 0.7));
    counter = { dmg: cd, hit: Math.max(35, Math.min(98, 88 + (def.spd - att.spd) * 2 - ct.eva)),
      kills: cd >= att.hp };
  }
  return { dmg, hit, crit, counter, kills: dmg >= def.hp, defHpAfter: Math.max(0, def.hp - dmg),
    terrain: t.name, special: !!opts.special };
}

function gainXp(unit, amt) {
  if (unit.side !== 'P' || unit.dead) return;
  unit.xp += amt;
  const newLevel = 1 + Math.floor(unit.xp / 70);
  while (unit.level < newLevel) {
    unit.level++; unit.maxhp += 3; unit.hp = Math.min(unit.maxhp, unit.hp + 5);
    unit.atk += 1; if (unit.level % 2 === 0) unit.def += 1;
    floatText(unit.x, unit.y, 'LEVEL UP!', '#ffd166', true);
    burst(unit.x, unit.y, '#ffd166', 26, 110); sfx.level();
    log(`${unit.name} reached level ${unit.level}!`, '#ffd166');
  }
}

async function animateMove(unit, path) {
  G.locked = true; sfx.move();
  const start = path[0], segs = path.length - 1;
  let lastSeg = 0;
  await tween(Math.max(0.18, segs * 0.17), (k) => {
    const pos = k * segs, seg = Math.min(segs - 1, Math.floor(pos)), frac = pos - seg;
    const from = path[seg], to = path[seg + 1];
    if (seg !== lastSeg) { lastSeg = seg; sfx.step(); }
    unit.facing = to.x > from.x ? 1 : to.x < from.x ? -1 : unit.facing;
    unit.ox = (from.x + (to.x - from.x) * frac) - start.x;
    unit.oy = (from.y + (to.y - from.y) * frac) - start.y - Math.sin(frac * Math.PI) * 0.08;
  });
  const end = path[path.length - 1];
  unit.x = end.x; unit.y = end.y; unit.ox = 0; unit.oy = 0;
  unit.movedTiles = Math.max(0, segs);
  G.locked = false;
}

async function projectile(att, def, color) {
  const p = { x: att.x, y: att.y - 0.25, tx: def.x, ty: def.y - 0.25, t: 0, color, arc: 0.7 };
  G.projectiles.push(p);
  await tween(0.34, (k) => { p.t = k; });
  G.projectiles = G.projectiles.filter((v) => v !== p);
}

async function strike(att, def, opts = {}) {
  const f = forecast(att, def, opts);
  att.facing = def.x >= att.x ? 1 : -1;
  const ranged = dist(att, def) > 1 || att.cls === 'mage' || att.cls === 'hexer';
  if (ranged) {
    (att.cls === 'mage' || att.cls === 'hexer') ? sfx.magic() : sfx.bow();
    await projectile(att, def, att.side === 'P' ? '#ffd166' : '#ff7b6b');
  } else {
    sfx.sword();
    const dx = Math.sign(def.x - att.x) * 0.38, dy = Math.sign(def.y - att.y) * 0.38;
    await tween(0.26, (k) => {
      const s = Math.sin(k * Math.PI);
      att.ox = dx * s; att.oy = dy * s;
    });
    att.ox = 0; att.oy = 0;
  }
  if (!G.rng.chance(f.hit)) {
    floatText(def.x, def.y, terrainAt(def.x, def.y).eva ? 'MISS — cover!' : 'MISS', '#cfd8dc');
    log(`${att.name} missed ${def.name} (${f.hit}% to hit).`);
    sfx.miss(); gainXp(att, 8);
    return { hit: false, dmg: 0, killed: false };
  }
  const crit = G.rng.chance(f.crit);
  let dmg = f.dmg + G.rng.int(0, 2);
  if (crit) dmg = Math.round(dmg * 1.6);
  def.hp -= dmg; def.flash = 0.35;
  floatText(def.x, def.y, crit ? `CRIT ${dmg}!` : `-${dmg}`, crit ? '#ffd166' : '#ff8a75', crit);
  burst(def.x, def.y, crit ? '#ffd166' : '#ff6b57', crit ? 30 : 18, crit ? 140 : 100);
  if (crit) { G.shake = 0.35; sfx.crit(); } else sfx.hit();
  log(`${att.name} hit ${def.name} for ${dmg}${crit ? ' (critical!)' : ''}.`,
    att.side === 'P' ? '#a7e8bd' : '#ffb3a7');
  if (opts.special && ['blade', 'brute', 'warlord'].includes(att.cls) && def.hp > 0) {
    def.burn = 2; floatText(def.x, def.y - 0.5, 'BURNING', '#ff9f43');
  }
  gainXp(att, def.hp <= 0 ? 45 : 22);
  let killed = false;
  if (def.hp <= 0) { killed = true; await killUnit(def, att); }
  return { hit: true, dmg, killed, crit };
}

async function killUnit(unit, killer = null) {
  unit.hp = 0; unit.dead = true; unit.deathT = 0.0001;
  burst(unit.x, unit.y, unit.side === 'P' ? '#7fd8c9' : '#ff6b57', 34, 150);
  floatText(unit.x, unit.y, unit.side === 'P' ? `${unit.name} FALLEN` : `${unit.name} ROUTED`,
    unit.side === 'P' ? '#ff8a75' : '#ffd166', true);
  log(unit.side === 'P' ? `${unit.name} has fallen!` : `${unit.name} is routed!`,
    unit.side === 'P' ? '#ff8a75' : '#ffd166');
  if (unit.side === 'E') G.stats.kills++; else G.stats.fallen++;
  sfx.die(); G.shake = Math.max(G.shake, 0.25);
  await wait(0.55);
}

export function checkEnd() {
  if (G.phase !== 'battle') return true;
  if (foes().length === 0) {
    saveCampaign(0.4);
    if (G.battleIdx >= BATTLES.length - 1) {
      G.phase = 'victory'; banner('THE BANNER PREVAILS', 'The Ash Warlord is routed. Dawn returns.', 4);
      sfx.win();
    } else {
      G.phase = 'clear'; banner('BATTLE WON', `${battle().name} is yours. The banner mends and marches on.`, 4);
      sfx.win();
    }
    log('Victory!', '#ffd166');
    return true;
  }
  if (heroes().length === 0) {
    G.phase = 'defeat'; banner('THE BANNER FALLS', 'The ash host holds the field… this time.', 4);
    sfx.lose(); log('Defeat.', '#ff8a75');
    return true;
  }
  return false;
}

async function doAttack(att, def, opts = {}) {
  G.locked = true; G.pending = null;
  if (opts.special) { att.cooldown = 3; log(`${att.name} uses ${CLASSES[att.cls].special}!`, '#ffd166'); }
  const res = await strike(att, def, opts);
  if (alive(def) && alive(att) && !opts.aoe && inRange(def, att) && !checkEndSilent()) {
    await wait(0.25);
    floatText(att.x, att.y - 0.6, 'counter!', '#cfd8dc');
    const cf = forecast(def, att);
    // counter at reduced strength via a temporary atk cut
    const savedAtk = def.atk;
    def.atk = Math.max(1, Math.round(def.atk * 0.7));
    await strike(def, att, { counter: true });
    def.atk = savedAtk;
    void cf;
  }
  G.locked = false;
  if (!checkEnd()) await endUnit(att);
}
function checkEndSilent() { return foes().length === 0 || heroes().length === 0; }

async function doAoe(att, tx, ty) {
  G.locked = true; G.pending = null; att.cooldown = 3;
  const volley = att.cls === 'archer' || att.cls === 'stinger';
  log(`${att.name} uses ${CLASSES[att.cls].special}!`, '#ffd166');
  sfx.magic();
  const targets = G.units.filter((u) => alive(u) && u.id !== att.id &&
    (volley ? Math.abs(u.x - tx) + Math.abs(u.y - ty) <= 1
            : Math.abs(u.x - tx) <= 1 && Math.abs(u.y - ty) <= 1));
  burst(tx, ty, volley ? '#b8e986' : '#ff9f43', 42, 170);
  G.shake = 0.3;
  await wait(0.35);
  for (const t of targets) {
    const f = forecast(att, t, { aoe: true });
    const dmg = Math.max(1, f.dmg - (volley ? 3 : 2) + G.rng.int(0, 2));
    t.hp -= dmg; t.flash = 0.35;
    floatText(t.x, t.y, `-${dmg}`, '#ffb3a7');
    burst(t.x, t.y, '#ff9f43', 14, 100);
    log(`${t.name} takes ${dmg} from ${CLASSES[att.cls].special}.`);
    gainXp(att, t.hp <= 0 ? 40 : 18);
    if (t.hp <= 0) await killUnit(t, att);
  }
  if (!targets.length) log('It scorches empty ground.');
  G.locked = false;
  if (!checkEnd()) await endUnit(att);
}

async function doHeal(att, target, radiant = false) {
  G.locked = true; G.pending = null;
  if (radiant) att.cooldown = 3;
  sfx.heal();
  const targets = radiant
    ? heroes().filter((u) => dist(att, u) <= 2)
    : [target];
  for (const t of targets) {
    const amt = radiant ? 10 : 12 + att.level;
    const healed = Math.min(t.maxhp - t.hp, amt);
    t.hp += healed;
    floatText(t.x, t.y, `+${healed} HP`, '#a7e8bd', healed >= 10);
    burst(t.x, t.y, '#a7e8bd', 18, 70);
    log(`${att.name} mends ${t.name} for ${healed} HP.`, '#a7e8bd');
  }
  gainXp(att, radiant ? 35 : 28);
  await wait(0.5);
  G.locked = false;
  if (!checkEnd()) await endUnit(att);
}

// ---------- turn flow ----------
async function beginUnit(unit) {
  G.mode = 'move'; G.pending = null; G.preMove = null;
  unit.movedTiles = 0;
  G.cursor = { x: unit.x, y: unit.y };
  G.inspectId = unit.id;
  if (unit.burn > 0) {
    unit.burn--; unit.hp -= 3; unit.flash = 0.35;
    floatText(unit.x, unit.y, 'burn -3', '#ff9f43');
    log(`${unit.name} burns for 3.`, '#ff9f43');
    await wait(0.5);
    if (unit.hp <= 0) { await killUnit(unit); if (!checkEnd()) await advance(); return; }
  }
  if (tileChar(unit.x, unit.y) === 'G' && unit.hp < unit.maxhp) {
    const healed = Math.min(4, unit.maxhp - unit.hp);
    unit.hp += healed;
    floatText(unit.x, unit.y, `fort +${healed}`, '#a7e8bd');
    await wait(0.4);
  }
  if (unit.side === 'E') { sfx.enemy(); await wait(0.35); await enemyTurn(unit); }
  else { G.locked = false; sfx.turn(); }
}

async function advance() {
  if (checkEnd()) return;
  G.orderIdx++;
  while (G.orderIdx < G.order.length && !alive(byId(G.order[G.orderIdx]))) G.orderIdx++;
  if (G.orderIdx >= G.order.length) {
    G.turn++; G.stats.turns++;
    for (const u of G.units) if (u.cooldown > 0) u.cooldown--;
    buildOrder();
    banner(`TURN ${G.turn}`, 'Initiative reshuffles — fastest first.', 1.2);
    sfx.turn();
    await wait(0.7);
  }
  const cur = currentUnit();
  if (cur) await beginUnit(cur);
}

async function endUnit(unit) {
  unit.acted = true; G.pending = null; G.mode = 'move'; G.locked = true;
  await wait(0.3);
  await advance();
}

export async function waitUnit() {
  const u = currentUnit();
  if (!u || u.side !== 'P' || G.locked || G.phase !== 'battle') return;
  log(`${u.name} waits.`);
  sfx.wait(); G.locked = true;
  await endUnit(u);
}

// ---------- enemy AI ----------
function aiPlan(unit) {
  const reach = reachable(unit);
  let best = null;
  for (const node of reach.values()) {
    const tDef = terrainAt(node.x, node.y).def;
    for (const hero of heroes()) {
      const d = Math.abs(hero.x - node.x) + Math.abs(hero.y - node.y);
      const { minR, maxR } = effRange(unit, node.x, node.y);
      if (d < minR || d > maxR) continue;
      const savedX = unit.x, savedY = unit.y;
      unit.x = node.x; unit.y = node.y;
      const f = forecast(unit, hero);
      unit.x = savedX; unit.y = savedY;
      let score = f.dmg * f.hit / 100 + (f.kills ? 40 : 0) + tDef * 1.5 - node.cost * 0.2;
      if (f.counter) score -= f.counter.dmg * f.counter.hit / 140;
      if (hero.cls === 'healer' || hero.cls === 'mage') score += 3;
      if (!best || score > best.score) best = { node, target: hero, score, special: false };
    }
    // area specials
    if (unit.cooldown === 0 && (unit.cls === 'hexer' || unit.cls === 'stinger')) {
      for (const hero of heroes()) {
        const d = Math.abs(hero.x - node.x) + Math.abs(hero.y - node.y);
        const { minR, maxR } = effRange(unit, node.x, node.y);
        if (d < minR || d > maxR + 1) continue;
        const caught = heroes().filter((h) => unit.cls === 'hexer'
          ? Math.abs(h.x - hero.x) <= 1 && Math.abs(h.y - hero.y) <= 1
          : Math.abs(h.x - hero.x) + Math.abs(h.y - hero.y) <= 1).length;
        const friendly = foes().filter((h) => h.id !== unit.id &&
          Math.abs(h.x - hero.x) <= 1 && Math.abs(h.y - hero.y) <= 1).length;
        const score = caught * 11 - friendly * 9;
        if (caught >= 2 && (!best || score > best.score))
          best = { node, target: hero, score, special: true, aoe: true };
      }
    }
  }
  if (best) {
    if (unit.cooldown === 0 && ['brute', 'warlord'].includes(unit.cls) &&
        (best.target.hp <= forecast(unit, best.target, { special: true }).dmg + 2 || G.rng.chance(45)))
      best.special = true;
    if (unit.cooldown === 0 && unit.cls === 'raider' && best.node.path.length - 1 >= 3)
      best.special = true;
    return best;
  }
  // no attack: advance on the nearest hero, favouring cover
  let bestNode = null, bestScore = -1e9;
  for (const node of reach.values()) {
    const nearest = Math.min(...heroes().map((h) => Math.abs(h.x - node.x) + Math.abs(h.y - node.y)));
    const score = -nearest * 4 + terrainAt(node.x, node.y).def * 2 - node.cost * 0.3;
    if (score > bestScore) { bestScore = score; bestNode = node; }
  }
  return { node: bestNode, target: null, score: 0 };
}

async function enemyTurn(unit) {
  if (G.phase !== 'battle' || !alive(unit)) return;
  G.locked = true;
  log(`${unit.name} (${CLASSES[unit.cls].label}) acts…`, '#ffb3a7');
  const plan = aiPlan(unit);
  if (plan.node && (plan.node.x !== unit.x || plan.node.y !== unit.y))
    await animateMove(unit, plan.node.path);
  G.locked = false;
  if (plan.target && alive(plan.target)) {
    if (plan.aoe) await doAoe(unit, plan.target.x, plan.target.y);
    else await doAttack(unit, plan.target, { special: !!plan.special });
  } else {
    log(`${unit.name} advances and waits.`, '#ffb3a7');
    await endUnit(unit);
  }
}

// ---------- player input ----------
function bestTileToReach(unit, target, healMode = false) {
  let best = null;
  for (const node of reachable(unit).values()) {
    const d = Math.abs(target.x - node.x) + Math.abs(target.y - node.y);
    const { minR, maxR } = healMode ? { minR: 0, maxR: 2 } : effRange(unit, node.x, node.y);
    if (d < minR || d > maxR) continue;
    const score = terrainAt(node.x, node.y).def * 3 - node.cost;
    if (!best || score > best.score) best = { node, score };
  }
  return best ? best.node : null;
}

export async function clickTile(x, y) {
  if (!inBoard(x, y)) return;
  G.cursor = { x, y };
  if (G.phase === 'title') { startCampaign(); return; }
  if (G.phase === 'clear') { setupBattle(G.battleIdx + 1); return; }
  if (G.phase === 'victory') { newGame(G.seed); return; }
  if (G.phase === 'defeat') {
    G.campaign = JSON.parse(JSON.stringify(G.snapshot));
    setupBattle(G.battleIdx); return;
  }
  if (G.phase !== 'battle' || G.locked || G.paused) return;
  const unit = currentUnit();
  if (!unit || unit.side !== 'P') return;
  const clicked = unitAt(x, y);
  if (clicked) G.inspectId = clicked.id;

  // confirm a pending action by clicking its target again
  if (G.pending) {
    const p = G.pending;
    const sameTile = p.tx === x && p.ty === y;
    const sameUnit = p.targetId && clicked && clicked.id === p.targetId;
    if (sameTile || sameUnit) { await confirmPending(); return; }
    G.pending = null;
    if (G.mode === 'special') G.mode = G.preMove ? 'action' : 'move';
  }

  // special targeting
  if (G.mode === 'special') {
    if (unit.cls === 'mage') {
      const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
      if (d >= 1 && d <= 3) { G.pending = { kind: 'aoe', tx: x, ty: y }; sfx.select(); }
      return;
    }
    if (unit.cls === 'archer') {
      const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
      if (d >= 2 && d <= 4) { G.pending = { kind: 'aoe', tx: x, ty: y }; sfx.select(); }
      return;
    }
    if (clicked && clicked.side === 'E' && inRange(unit, clicked)) {
      G.pending = { kind: 'attack', targetId: clicked.id, special: true, tx: x, ty: y };
      sfx.select();
    }
    return;
  }

  // click own unit: stay put and act from here
  if (clicked && clicked.id === unit.id) {
    if (G.mode === 'move') { G.mode = 'action'; G.preMove = { x: unit.x, y: unit.y, stayed: true }; sfx.select(); }
    return;
  }

  // heal an ally
  if (unit.cls === 'healer' && clicked && clicked.side === 'P' && clicked.hp < clicked.maxhp) {
    if (dist(unit, clicked) <= 2) {
      G.pending = { kind: 'heal', targetId: clicked.id, tx: x, ty: y }; sfx.select(); return;
    }
    if (G.mode === 'move') {
      const node = bestTileToReach(unit, clicked, true);
      if (node) {
        G.preMove = { x: unit.x, y: unit.y };
        await animateMove(unit, node.path); G.mode = 'action';
        G.pending = { kind: 'heal', targetId: clicked.id, tx: x, ty: y };
      }
    }
    return;
  }

  // attack an enemy
  if (clicked && clicked.side === 'E') {
    if (inRange(unit, clicked)) {
      G.pending = { kind: 'attack', targetId: clicked.id, special: false, tx: x, ty: y };
      sfx.select(); return;
    }
    if (G.mode === 'move') {
      const node = bestTileToReach(unit, clicked);
      if (node) {
        G.preMove = { x: unit.x, y: unit.y };
        await animateMove(unit, node.path); G.mode = 'action';
        G.pending = { kind: 'attack', targetId: clicked.id, special: false, tx: x, ty: y };
        log(`${unit.name} moves into range — click again to strike, Esc to undo.`);
      } else {
        G.message = `${clicked.name} is out of reach this turn.`;
        log(G.message, '#ffb3a7');
      }
    }
    return;
  }

  // move
  if (G.mode === 'move' && !clicked) {
    const node = reachable(unit).get(key(x, y));
    if (node && (x !== unit.x || y !== unit.y)) {
      G.preMove = { x: unit.x, y: unit.y };
      await animateMove(unit, node.path);
      G.mode = 'action';
      log(`${unit.name} moves. Attack, use a special, or Wait.`);
    }
  }
}

export async function confirmPending() {
  const unit = currentUnit(), p = G.pending;
  if (!unit || !p || G.locked) return;
  if (p.kind === 'attack') {
    const target = byId(p.targetId);
    if (target && alive(target)) await doAttack(unit, target, { special: !!p.special });
  } else if (p.kind === 'heal') {
    const target = byId(p.targetId);
    if (target && alive(target)) await doHeal(unit, target);
  } else if (p.kind === 'aoe') {
    await doAoe(unit, p.tx, p.ty);
  } else if (p.kind === 'radiant') {
    await doHeal(unit, unit, true);
  }
}

export function toggleSpecial() {
  const unit = currentUnit();
  if (!unit || unit.side !== 'P' || G.locked || G.phase !== 'battle') return;
  if (unit.cooldown > 0) { log(`${CLASSES[unit.cls].special} recharges in ${unit.cooldown} round(s).`, '#ffb3a7'); return; }
  if (G.mode === 'special') { G.mode = G.preMove ? 'action' : 'move'; G.pending = null; return; }
  if (unit.cls === 'healer') {
    G.pending = { kind: 'radiant', tx: unit.x, ty: unit.y };
    log('Radiant Mend: click Mira again or press Enter to heal allies within 2.');
    sfx.select(); return;
  }
  G.mode = 'special'; G.pending = null; sfx.select();
  log(`${CLASSES[unit.cls].special}: ${CLASSES[unit.cls].spNote}`);
}

export function cancelOrUndo() {
  const unit = currentUnit();
  if (G.pending) { G.pending = null; if (G.mode === 'special') G.mode = G.preMove ? 'action' : 'move'; return; }
  if (G.mode === 'special') { G.mode = G.preMove ? 'action' : 'move'; return; }
  if (unit && G.mode === 'action' && G.preMove && !G.locked) {
    unit.x = G.preMove.x; unit.y = G.preMove.y; unit.movedTiles = 0;
    G.preMove = null; G.mode = 'move';
    log(`${unit.name} steps back.`);
  }
}

export function update(dt) {
  if (G.paused) return;
  G.time += dt;
  for (let i = timers.length - 1; i >= 0; i--) {
    timers[i].t -= dt;
    if (timers[i].t <= 0) { const r = timers[i].res; timers.splice(i, 1); r(); }
  }
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i];
    tw.t += dt;
    tw.fn(Math.min(1, tw.t / tw.dur));
    if (tw.t >= tw.dur) { tweens.splice(i, 1); tw.res(); }
  }
  if (G.banner) { G.banner.t -= dt; if (G.banner.t <= 0) G.banner = null; }
  G.shake = Math.max(0, G.shake - dt);
  for (const f of G.floats) { f.t += dt; }
  G.floats = G.floats.filter((f) => f.t < f.life);
  for (const p of G.particles) {
    p.t += dt; p.x += p.vx * dt / 68; p.y += p.vy * dt / 68; p.vy += 260 * dt;
  }
  G.particles = G.particles.filter((p) => p.t < p.life);
  for (const u of G.units) {
    u.flash = Math.max(0, u.flash - dt);
    if (u.dead && u.deathT > 0) u.deathT += dt;
  }
}
