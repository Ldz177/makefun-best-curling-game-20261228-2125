// FROSTLINE content tables. 12 ice conditions x 8 AI skips x 6 formats
// = 576 procedurally generated, auto-validated matches.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// friction: base deceleration px/s^2. curl: lateral bend strength.
// lane: how strongly a brushed frost lane carries later stones.
// pebble: visual grain density. tint: ice colour wash.
export const ICES = [
  { name: 'Championship Pebble', friction: 54, curl: 1.00, lane: 1.00, pebble: 0.9, tint: '#dceefb', note: 'Textbook arena ice. Honest curl, honest lanes.' },
  { name: 'Morning Frost',       friction: 62, curl: 0.82, lane: 1.25, pebble: 1.3, tint: '#e6f2fc', note: 'Heavy early frost: brush lanes shine like rails.' },
  { name: 'Glasshouse Sheet',    friction: 46, curl: 1.18, lane: 0.80, pebble: 0.5, tint: '#d4ecfa', note: 'Slick and swingy. Draw weight is a rumour.' },
  { name: 'Prairie Rink',        friction: 58, curl: 0.92, lane: 1.10, pebble: 1.0, tint: '#e2f0f8', note: 'Small-town ice, big-hearted lanes.' },
  { name: 'Midnight Flood',      friction: 50, curl: 1.08, lane: 0.95, pebble: 0.7, tint: '#cfe8f7', note: 'Flooded at midnight, fast by morning.' },
  { name: 'Granite Dust',        friction: 66, curl: 0.74, lane: 1.35, pebble: 1.5, tint: '#e9f1f4', note: 'Gritty and slow — until somebody brushes a road.' },
  { name: 'Olympic Keen',        friction: 48, curl: 1.24, lane: 0.88, pebble: 0.6, tint: '#d8effc', note: 'Keen, curling, unforgiving of lazy weight.' },
  { name: 'Spring Thaw',         friction: 60, curl: 0.86, lane: 1.18, pebble: 1.1, tint: '#e4f3ee', note: 'Soft top layer. Lanes melt in and carry.' },
  { name: 'Black Ice Sheet',     friction: 44, curl: 1.30, lane: 0.72, pebble: 0.4, tint: '#c9e4f5', note: 'Nearly frictionless. Stones travel forever.' },
  { name: 'Club Night Ice',      friction: 56, curl: 0.96, lane: 1.05, pebble: 1.0, tint: '#dfedf9', note: 'League-night ice, scuffed by a hundred shoes.' },
  { name: 'Arctic Window',       friction: 52, curl: 1.12, lane: 0.92, pebble: 0.8, tint: '#d6eefb', note: 'Cold enough to hear the building tick.' },
  { name: 'Last Rock Pebble',    friction: 57, curl: 1.02, lane: 1.42, pebble: 1.2, tint: '#e8f3fb', note: 'Lanes here are highways. Build one, defend it.' },
];

// skill: aim/weight error (lower = sharper). aggression: takeout appetite.
// laneSense: how deliberately the skip rides / builds frost lanes.
// sweep: sweeping strength. colour: handle colour. quote: table talk.
export const SKIPS = [
  { name: 'Mara Voss',     tag: 'The Surgeon',    skill: 0.55, aggression: 0.35, laneSense: 0.9, sweep: 0.9, colour: '#2456c8', quote: 'I do not chase stones. I schedule them.' },
  { name: 'Big Anton',     tag: 'The Wrecking Ball', skill: 0.85, aggression: 0.95, laneSense: 0.3, sweep: 0.7, colour: '#2456c8', quote: 'Guards are just stones that have not met me.' },
  { name: 'June Park',     tag: 'The Cartographer', skill: 0.65, aggression: 0.45, laneSense: 1.0, sweep: 0.85, colour: '#2456c8', quote: 'Every lane you brush, I have already mapped.' },
  { name: 'Old Tam',       tag: 'The Patient One', skill: 0.75, aggression: 0.2, laneSense: 0.6, sweep: 0.6, colour: '#2456c8', quote: 'Blank ends build character. And hammers.' },
  { name: 'Rhea Kold',     tag: 'The Freezer',    skill: 0.6, aggression: 0.55, laneSense: 0.8, sweep: 1.0, colour: '#2456c8', quote: 'Freeze on mine. I dare you to move either.' },
  { name: 'Captain Ilo',   tag: 'The Gambler',    skill: 0.95, aggression: 0.8, laneSense: 0.5, sweep: 0.8, colour: '#2456c8', quote: 'Double or nothing is a strategy. Fight me.' },
  { name: 'Sister Agnes',  tag: 'The Metronome',  skill: 0.5, aggression: 0.4, laneSense: 0.7, sweep: 0.75, colour: '#2456c8', quote: 'Same weight. Same line. Every single rock.' },
  { name: 'Viktor Hale',   tag: 'The Landlord',   skill: 0.7, aggression: 0.65, laneSense: 0.95, sweep: 0.9, colour: '#2456c8', quote: 'You built that road on my sheet. Rent is due.' },
];

// stones: per team per end. ends: regulation ends. preplaced: stones already
// in the house at end start (mixed-doubles flavour). fgz: free-guard stones.
export const FORMATS = [
  { name: 'Classic Eight',   ends: 8,  stones: 8, preplaced: 0, fgz: 4, note: 'The full championship distance.' },
  { name: 'Sprint Four',     ends: 4,  stones: 6, preplaced: 0, fgz: 3, note: 'Four ends, no time to feel the ice out.' },
  { name: 'Mixed Doubles',   ends: 8,  stones: 5, preplaced: 2, fgz: 2, note: 'Two stones pre-placed: one guard, one in the house.' },
  { name: 'Skins Night',     ends: 6,  stones: 8, preplaced: 0, fgz: 4, note: 'Six ends under the lights. Every end a final.' },
  { name: 'Marathon Ten',    ends: 10, stones: 8, preplaced: 0, fgz: 4, note: 'Ten ends. Fresh lanes to fight over every end.' },
  { name: 'Blitz Three',     ends: 3,  stones: 5, preplaced: 1, fgz: 2, note: 'Three ends, one stone already counting.' },
];

export const MATCH_COUNT = ICES.length * SKIPS.length * FORMATS.length; // 576

export function generateMatch(index) {
  const i = ((index % MATCH_COUNT) + MATCH_COUNT) % MATCH_COUNT;
  const ice = ICES[i % ICES.length];
  const skip = SKIPS[Math.floor(i / ICES.length) % SKIPS.length];
  const format = FORMATS[Math.floor(i / (ICES.length * SKIPS.length)) % FORMATS.length];
  return { index: i, ice, skip, format,
           label: `${format.name} · ${ice.name} · vs ${skip.name}` };
}

export function validateMatch(m) {
  const errs = [];
  if (!(m.ice.friction >= 40 && m.ice.friction <= 72)) errs.push('friction');
  if (!(m.ice.curl >= 0.6 && m.ice.curl <= 1.45)) errs.push('curl');
  if (!(m.ice.lane >= 0.6 && m.ice.lane <= 1.6)) errs.push('lane');
  if (!(m.skip.skill >= 0.4 && m.skip.skill <= 1.1)) errs.push('skill');
  if (!(m.format.stones >= 4 && m.format.stones <= 8)) errs.push('stones');
  if (!(m.format.ends >= 3 && m.format.ends <= 10)) errs.push('ends');
  if (m.format.fgz >= m.format.stones * 2) errs.push('fgz');
  return errs;
}
