// EMBER BANNER — classes, terrain and the three battle maps.
export const W = 1280, H = 720;
export const COLS = 12, ROWS = 9, TILE = 68;
export const BX = 22, BY = 92;               // board origin
export const PANEL_X = 858;

export const TERRAIN = {
  '.': { name: 'Embergrass', def: 0, eva: 0, cost: 1, note: 'Open ground.' },
  'F': { name: 'Cinderwood', def: 2, eva: 15, cost: 2, note: '+2 DEF, +15 evade. Slow going.' },
  'H': { name: 'Watch Hill', def: 1, eva: 5, cost: 2, note: '+1 DEF. Ranged units +1 range, +2 ATK.' },
  '~': { name: 'Glasswater', def: 0, eva: 0, cost: 99, note: 'Impassable.' },
  '=': { name: 'Old Bridge', def: 0, eva: 0, cost: 1, note: 'A crossing over the water.' },
  'G': { name: 'Banner Fort', def: 3, eva: 10, cost: 1, note: '+3 DEF, +10 evade, heals 4 HP each round.' },
  'R': { name: 'Ash Road', def: 0, eva: 0, cost: 1, note: 'Fast, exposed ground.' },
};

// side: 'P' player banner, 'E' enemy host
export const CLASSES = {
  blade:  { label: 'Ember Blade', icon: 'B', hp: 34, atk: 11, def: 5, spd: 7, move: 4, minR: 1, maxR: 1,
            weapon: 'Emberbrand', special: 'Cinder Arc', spNote: 'Heavy adjacent strike, sets the target burning.',
            color: '#2fb7a5', trim: '#ffd166' },
  archer: { label: 'Thorn Archer', icon: 'A', hp: 26, atk: 10, def: 3, spd: 9, move: 4, minR: 2, maxR: 3,
            weapon: 'Thornbow', special: 'Thorn Volley', spNote: 'Rain of thorns: target and neighbours take damage.',
            color: '#7ac74f', trim: '#ffe9a8' },
  mage:   { label: 'Pyre Mage', icon: 'M', hp: 24, atk: 13, def: 2, spd: 6, move: 3, minR: 1, maxR: 3,
            weapon: 'Pyre Staff', special: 'Bannerfire', spNote: 'Blast a 3x3 patch of ground. Friendly fire is real.',
            color: '#9b6dd6', trim: '#ffb3e2' },
  healer: { label: 'Dawn Mender', icon: 'D', hp: 27, atk: 8, def: 3, spd: 8, move: 4, minR: 1, maxR: 2,
            weapon: 'Dawn Rod', special: 'Radiant Mend', spNote: 'Heal every ally within 2 tiles for 10 HP.',
            color: '#f2f0e4', trim: '#ffb703' },
  rider:  { label: 'Banner Rider', icon: 'R', hp: 31, atk: 10, def: 4, spd: 11, move: 6, minR: 1, maxR: 1,
            weapon: 'Lance of Dawn', special: 'Full Charge', spNote: 'Strike with +1 damage per tile moved this turn.',
            color: '#4a90d9', trim: '#ffd166' },
  brute:  { label: 'Ash Brute', icon: 'X', hp: 38, atk: 11, def: 4, spd: 5, move: 3, minR: 1, maxR: 1,
            weapon: 'Cinder Axe', special: 'Cinder Arc', spNote: 'Heavy adjacent strike, sets the target burning.',
            color: '#c0392b', trim: '#5b1a12' },
  stinger:{ label: 'Gloom Stinger', icon: 'S', hp: 24, atk: 10, def: 2, spd: 9, move: 4, minR: 2, maxR: 3,
            weapon: 'Gloom Bow', special: 'Thorn Volley', spNote: 'Rain of thorns over a small area.',
            color: '#8e44ad', trim: '#2c1238' },
  hexer:  { label: 'Hex Scribe', icon: 'H', hp: 23, atk: 12, def: 2, spd: 6, move: 3, minR: 1, maxR: 3,
            weapon: 'Hex Quill', special: 'Bannerfire', spNote: 'Blasts a 3x3 patch of ground.',
            color: '#6c3483', trim: '#f5b7d0' },
  raider: { label: 'Ash Raider', icon: 'V', hp: 29, atk: 10, def: 3, spd: 10, move: 6, minR: 1, maxR: 1,
            weapon: 'Ash Lance', special: 'Full Charge', spNote: 'Charges harder the farther it rides.',
            color: '#d35400', trim: '#3a1c00' },
  warlord:{ label: 'The Ash Warlord', icon: 'W', hp: 56, atk: 14, def: 6, spd: 8, move: 4, minR: 1, maxR: 2,
            weapon: 'Sceptre of Cinders', special: 'Cinder Arc', spNote: 'A burning royal strike at range 1-2.',
            color: '#922b21', trim: '#f9e79f', boss: true },
};

export const HEROES = [
  { cls: 'blade', name: 'Sera' }, { cls: 'archer', name: 'Wren' },
  { cls: 'mage', name: 'Orin' }, { cls: 'healer', name: 'Mira' },
  { cls: 'rider', name: 'Kael' },
];

export const BATTLES = [
  {
    name: 'I. The Ember Ford', objective: 'Rout the ash host at the ford.',
    intro: 'Raiders hold the far bank. Cross the bridge — or wade the shallows of arrows.',
    map: [
      '..F....~..F.',
      '.F..H..~.F..',
      '....F..~....',
      '..H....=..H.',
      'RRRRRRR=RRRR',
      '....F..~..F.',
      '.F....G~....',
      '..H..F.~.H..',
      '....F..~..F.',
    ],
    heroes: [[1, 3], [0, 4], [1, 6], [0, 6], [2, 4]],
    foes: [
      { cls: 'brute', name: 'Ghor', x: 9, y: 4 }, { cls: 'stinger', name: 'Vex', x: 10, y: 2 },
      { cls: 'raider', name: 'Skar', x: 9, y: 6 }, { cls: 'brute', name: 'Mol', x: 8, y: 3 },
      { cls: 'hexer', name: 'Ilya', x: 11, y: 5 },
    ],
  },
  {
    name: 'II. Chapel of Ashes', objective: 'Clear the chapel grounds.',
    intro: 'Hex scribes have taken the old chapel. Its forts mend whoever holds them.',
    map: [
      '.F..H....F..',
      '..F....G....',
      '....FF......',
      '.H..F..FF.H.',
      '...G....G...',
      '.H..F..FF.H.',
      '....FF......',
      '..F....G....',
      '.F..H....F..',
    ],
    heroes: [[0, 3], [0, 5], [1, 4], [0, 4], [1, 2]],
    foes: [
      { cls: 'brute', name: 'Ghor', x: 9, y: 4 }, { cls: 'hexer', name: 'Ilya', x: 10, y: 3 },
      { cls: 'stinger', name: 'Vex', x: 10, y: 6 }, { cls: 'raider', name: 'Skar', x: 8, y: 2 },
      { cls: 'brute', name: 'Mol', x: 9, y: 6 }, { cls: 'hexer', name: 'Sable', x: 11, y: 4 },
    ],
  },
  {
    name: "III. The Warlord's Court", objective: 'Defeat the Ash Warlord.',
    intro: 'The banner of cinders flies over the court. End it here.',
    map: [
      '..F......F..',
      '.H..G..G..H.',
      '....F..F....',
      '.F..HHHH..F.',
      '...H.GG.H...',
      '.F..HHHH..F.',
      '....F..F....',
      '.H..G..G..H.',
      '..F......F..',
    ],
    heroes: [[0, 3], [0, 5], [1, 4], [0, 4], [1, 6]],
    foes: [
      { cls: 'warlord', name: 'Ash Warlord', x: 9, y: 4 },
      { cls: 'brute', name: 'Ghor', x: 8, y: 3 }, { cls: 'brute', name: 'Mol', x: 8, y: 5 },
      { cls: 'stinger', name: 'Vex', x: 10, y: 2 }, { cls: 'hexer', name: 'Ilya', x: 10, y: 6 },
      { cls: 'raider', name: 'Skar', x: 7, y: 7 },
    ],
  },
];
