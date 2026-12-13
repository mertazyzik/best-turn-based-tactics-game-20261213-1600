// Screenshot staging: ?shot=cover|title|boss|victory&seed=1 poses the real game.
import { G, setupBattle, startCampaign, log, banner } from './game.js';

function setUnit(name, x, y, hp) {
  const u = G.units.find((v) => v.name === name);
  if (u) { u.x = x; u.y = y; if (hp != null) u.hp = hp; }
  return u;
}
function setOrder(firstName) {
  const first = G.units.find((u) => u.name === firstName);
  G.order = [first.id, ...G.order.filter((id) => id !== first.id)];
  G.orderIdx = 0;
  G.cursor = { x: first.x, y: first.y };
  G.inspectId = first.id;
}

export function stageShot(shot) {
  if (shot === 'title') {
    startCampaign(); G.phase = 'title'; G.banner = null;
    return;
  }
  if (shot === 'cover') {
    startCampaign();
    G.turn = 3; G.banner = null; G.log = [];
    // mid-battle at the ford: Wren the archer on the hill, forecast on Ghor
    setUnit('Sera', 6, 4, 27); setUnit('Wren', 5, 3, 26); setUnit('Orin', 4, 6, 19);
    setUnit('Mira', 5, 5, 24); setUnit('Kael', 6, 6, 31);
    setUnit('Ghor', 8, 4, 30); setUnit('Vex', 9, 2, 24); setUnit('Skar', 8, 6, 22);
    setUnit('Mol', 8, 3, 38); setUnit('Ilya', 10, 5, 23);
    const wren = setOrder('Wren'), ghor = G.units.find((u) => u.name === 'Ghor');
    // Wren at (5,3) hill, Ghor (8,4): distance 4 = hill-extended range
    G.mode = 'move';
    G.pending = { kind: 'attack', targetId: ghor.id, special: false, tx: ghor.x, ty: ghor.y };
    G.hover = { x: ghor.x, y: ghor.y };
    void wren;
    log('Wren takes the Watch Hill — range extended!', '#ffd166');
    log('Kael routed a raider at the bridge.', '#a7e8bd');
    log('Sera holds the bridge against Ghor.', '#e8ddc8');
    return;
  }
  if (shot === 'boss') {
    startCampaign();
    for (const s of G.campaign) { s.level = 3; s.xp = 150; s.maxhp += 6; s.hp = s.maxhp; s.atk += 2; }
    setupBattle(2, false);
    G.turn = 4; G.banner = null; G.log = [];
    setUnit('Sera', 6, 4, 34); setUnit('Wren', 5, 2, 28); setUnit('Orin', 5, 5, 30);
    setUnit('Mira', 4, 4, 27); setUnit('Kael', 6, 7, 33);
    setUnit('Ash Warlord', 8, 4, 44); setUnit('Ghor', 8, 3, 30); setUnit('Mol', 8, 5, 38);
    setUnit('Vex', 10, 2, 24); setUnit('Ilya', 10, 6, 18); setUnit('Skar', 7, 7, 29);
    setOrder('Orin');
    G.mode = 'special';
    G.pending = { kind: 'aoe', tx: 8, ty: 4 };
    G.hover = { x: 8, y: 4 };
    log('Orin gathers Bannerfire over the court…', '#ffd166');
    log('The Ash Warlord holds the fort ring.', '#ffb3a7');
    return;
  }
  if (shot === 'victory') {
    startCampaign();
    for (const s of G.campaign) { s.level = 4; s.xp = 230; s.maxhp += 9; s.hp = s.maxhp; s.atk += 3; }
    setupBattle(2, false);
    G.turn = 7; G.banner = null; G.log = [];
    setUnit('Sera', 7, 4, 31); setUnit('Wren', 6, 2, 26); setUnit('Orin', 6, 6, 22);
    setUnit('Mira', 5, 4, 29); setUnit('Kael', 8, 5, 28);
    for (const u of G.units.filter((v) => v.side === 'E')) { u.dead = true; u.hp = 0; u.deathT = 9; }
    G.stats = { kills: 17, fallen: 1, turns: 16 };
    G.phase = 'victory';
    log('The Ash Warlord is routed!', '#ffd166');
    banner('THE BANNER PREVAILS', 'Dawn returns.', 99);
    G.banner = null;
    return;
  }
}
