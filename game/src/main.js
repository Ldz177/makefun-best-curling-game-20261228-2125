// FROSTLINE — curling where every brush trail is both your road and theirs.
// Drag to throw, then hold + wiggle the mouse to sweep: sweeping lays a
// frost lane that stays on the ice all end. Later stones riding a lane run
// faster and straighter — whoever's lane it is.
import { SHEET, makeStone, stepPhysics, anyMoving, settleRemovals,
         scoreEnd, drawSpeed, speed } from './physics.js';
import { ICES, SKIPS, FORMATS, MATCH_COUNT, generateMatch, mulberry32 } from './data.js';
import { chooseShot, SHOT_CALLS } from './ai.js';
import { draw, TEAM } from './render.js';
import * as Snd from './audio.js';

const cv = document.getElementById('cv');
const g = cv.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '7', 10);
const rng = mulberry32(seed * 2654435761);

const G = {
  phase: 'menu', match: generateMatch(seed), menuOptions: [], menuIndex: 1,
  stones: [], lanes: [], end: 1, score: [0, 0], endScores: [],
  hammer: 0, turnTeam: 0, stonesThrown: [0, 0], activeStone: null,
  aim: { angle: 0, power: 330, spin: 0.8 }, preview: [],
  mouse: { x: 700, y: 360, inside: false, down: false, speed: 0 },
  brush: { active: false, power: 0, steer: 0 },
  message: '', subMessage: '', countingIds: new Set(),
  endTitle: '', endLines: [], time: 0, timer: 0, frozen: false,
  snapshot: null, aiShot: null, laneTimer: 0, dragStart: null,
};
window.__frostline = G;

function menuOptions() {
  const base = Math.floor(rng() * MATCH_COUNT);
  G.menuOptions = [0, 1, 2].map(i => generateMatch(base + i * 173));
  G.match = G.menuOptions[G.menuIndex];
}
menuOptions();

function say(msg, sub = '') { G.message = msg; G.subMessage = sub; }

function startMatch(match) {
  G.match = match;
  G.score = [0, 0]; G.endScores = []; G.end = 1; G.hammer = 0;
  startEnd();
  say(`${match.format.name} — End 1`,
      `${match.ice.name} · vs ${match.skip.name}, ${match.skip.tag}. You have hammer.`);
}

function startEnd() {
  G.stones = []; G.lanes = []; G.stonesThrown = [0, 0];
  G.countingIds = new Set(); G.activeStone = null;
  const f = G.match.format, cx = SHEET.houseX, cy = SHEET.centreY;
  if (f.preplaced >= 1) { // a stone already counting for the hammer team
    const s = makeStone(G.hammer, cx + 34, cy - 26); s.thrown = true; G.stones.push(s);
  }
  if (f.preplaced >= 2) { // and a guard for the other team
    const s = makeStone(1 - G.hammer, cx - 152, cy + 6); s.thrown = true; G.stones.push(s);
  }
  G.turnTeam = 1 - G.hammer;
  nextTurn();
}

function totalThrows() { return G.stonesThrown[0] + G.stonesThrown[1]; }
function endFinished() {
  const n = G.match.format.stones;
  return G.stonesThrown[0] >= n && G.stonesThrown[1] >= n;
}

function nextTurn() {
  if (endFinished()) return finishEnd();
  const team = G.turnTeam;
  const s = makeStone(team, SHEET.hackX, SHEET.centreY);
  G.stones.push(s); G.activeStone = s;
  G.snapshot = G.stones.filter(x => x !== s && !x.removed)
    .map(x => ({ stone: x, x: x.x, y: x.y }));
  if (team === 0) {
    G.phase = 'aim';
    G.aim = { angle: 0, power: drawSpeed(G.match.ice, SHEET.houseX), spin: G.aim.spin || 0.8 };
    updatePreview();
    const last = G.stonesThrown[0] === G.match.format.stones - 1;
    say(last && G.hammer === 0 ? 'Hammer stone — last rock of the end'
                               : 'Your stone',
        'Drag back & release to throw · A/D curl · then hold + wiggle to sweep your lane');
  } else {
    G.phase = 'aiThink'; G.timer = 0.85;
    say(`${G.match.skip.name} is reading the house…`,
        `"${G.match.skip.quote}"`);
  }
}

function updatePreview() {
  // Ghost the shot on clean ice (lanes included) until first contact.
  const sim = G.stones.map(s => ({ ...s }));
  const thrown = sim[sim.length - 1];
  thrown.moving = true; thrown.thrown = true; thrown.spin = G.aim.spin;
  thrown.vx = Math.cos(G.aim.angle) * G.aim.power;
  thrown.vy = Math.sin(G.aim.angle) * G.aim.power;
  G.preview = [];
  let t = 0;
  while (thrown.moving && t < 26) {
    const ev = stepPhysics(sim, 1 / 60, { ice: G.match.ice, lanes: G.lanes, sweep: null });
    t += 1 / 60;
    if (Math.round(t * 60) % 5 === 0) G.preview.push({ x: thrown.x, y: thrown.y });
    if (ev.length) break;
  }
  G.preview.push({ x: thrown.x, y: thrown.y });
}

function throwStone(team, angle, power, spin) {
  const s = G.activeStone;
  s.thrown = true; s.moving = true; s.spin = spin;
  s.vx = Math.cos(angle) * power; s.vy = Math.sin(angle) * power;
  G.stonesThrown[team]++;
  G.phase = 'sliding'; G.laneTimer = 0;
  G.brush = { active: false, power: 0, steer: 0 };
  Snd.release();
  if (team === 0) say('Away she goes!', 'Hold mouse + wiggle to sweep — brush beside the stone to steer it');
}

function aiThrow() {
  const skip = G.match.skip;
  const shot = chooseShot({
    stones: G.stones.filter(s => s !== G.activeStone), lanes: G.lanes,
    ice: G.match.ice, skip, team: 1, rng,
    stonesLeft: G.match.format.stones - G.stonesThrown[1],
    hammerTeam: G.hammer,
  });
  G.aiShot = shot;
  const calls = SHOT_CALLS[shot.type];
  say(`${skip.name}: "${calls[Math.floor(rng() * calls.length)]}"`,
      shot.type === 'draw' ? 'Watch the lane they leave behind…' :
      shot.type === 'takeout' ? 'That is coming in hot.' : 'Sweepers on it.');
  throwStone(1, shot.angle, shot.power, shot.spin);
}

function layLane(s) {
  const v = speed(s) || 1;
  G.lanes.push({ x: s.x + (s.vx / v) * 30, y: s.y + (s.vy / v) * 30,
                 angle: Math.atan2(s.vy, s.vx), team: s.team });
  if (G.lanes.length > 900) G.lanes.splice(0, G.lanes.length - 900);
}

function settleShot() {
  settleRemovals(G.stones);
  // Free guard zone: an opponent guard in the zone may not be removed by
  // the first `fgz` stones of the end — it is replaced, shooter removed.
  const thrownTotal = totalThrows();
  if (thrownTotal <= G.match.format.fgz && G.snapshot) {
    const shooter = G.activeStone;
    for (const snap of G.snapshot) {
      const s = snap.stone;
      const wasGuard = s.team !== shooter.team &&
        snap.x > SHEET.hogFarX && snap.x < SHEET.teeX &&
        Math.abs(snap.y - SHEET.centreY) < SHEET.houseR;
      if (wasGuard && s.removed) {
        s.removed = false; s.x = snap.x; s.y = snap.y; s.vx = s.vy = 0;
        shooter.removed = true;
        say('Free guard zone!', 'That guard cannot be removed yet — stone replaced, shooter gone.');
        Snd.chime(false);
      }
    }
  }
  G.activeStone = null;
  G.turnTeam = 1 - G.turnTeam;
  // If the other team is out of stones but this one is not, keep throwing.
  const n = G.match.format.stones;
  if (G.stonesThrown[G.turnTeam] >= n && G.stonesThrown[1 - G.turnTeam] < n)
    G.turnTeam = 1 - G.turnTeam;
  nextTurn();
}

function finishEnd() {
  const sc = scoreEnd(G.stones);
  G.countingIds = new Set(sc.counting.map(s => s.id));
  const row = [0, 0];
  if (sc.team !== -1) { row[sc.team] = sc.points; G.score[sc.team] += sc.points; }
  G.endScores[G.end - 1] = row;
  const endsTotal = G.match.format.ends;
  const matchDone = G.end >= endsTotal && G.score[0] !== G.score[1];
  const who = sc.team === 0 ? 'You score' : sc.team === 1 ? `${G.match.skip.name} scores` : 'Blank end';
  G.endTitle = sc.team === -1 ? `End ${G.end}: blank — hammer stays`
                              : `End ${G.end}: ${who} ${sc.points}`;
  G.endLines = [
    `Score — You ${G.score[0]} : ${G.score[1]} ${G.match.skip.name}`,
    sc.team === -1 ? 'Nobody counted. The hammer is retained.'
      : `${sc.points} stone${sc.points > 1 ? 's' : ''} counting, closest to the button wins the end.`,
    matchDone ? (G.score[0] > G.score[1] ? '🏆 You win the match!' : 'The skip takes this one.')
      : G.end >= endsTotal ? 'Tied — extra end, hammer decides it.'
      : `Hammer next end: ${sc.team === -1 ? (G.hammer === 0 ? 'you (retained)' : G.match.skip.name)
                                          : (sc.team === 0 ? G.match.skip.name : 'you')}`,
    matchDone ? '' : 'Click / ENTER for the next end',
  ];
  if (sc.team !== -1) G.hammer = 1 - sc.team;
  G.phase = matchDone ? 'matchOver' : 'endScore';
  say('', '');
  Snd.chime(sc.team === 0);
  Snd.setSlide(0); Snd.setSweep(0);
}

function advance() {
  if (G.phase === 'endScore') {
    G.end++;
    startEnd();
    say(`End ${G.end}`, G.hammer === 0 ? 'Your hammer.' : `${G.match.skip.name} has hammer — steal it.`);
  } else if (G.phase === 'matchOver') {
    G.phase = 'menu'; menuOptions(); say('', '');
  } else if (G.phase === 'menu') {
    startMatch(G.menuOptions[G.menuIndex]);
  }
}

// ---------- input ----------
function toGame(e) {
  const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) * 1280 / r.width,
           y: (e.clientY - r.top) * 720 / r.height };
}
let lastMouse = null, lastMouseT = 0;
cv.addEventListener('mousemove', e => {
  const p = toGame(e), now = performance.now();
  if (lastMouse && now > lastMouseT) {
    const d = Math.hypot(p.x - lastMouse.x, p.y - lastMouse.y);
    G.mouse.speed = G.mouse.speed * 0.6 + (d / Math.max(1, now - lastMouseT) * 16) * 0.4;
  }
  lastMouse = p; lastMouseT = now;
  G.mouse.x = p.x; G.mouse.y = p.y; G.mouse.inside = true;
  if (G.phase === 'aim' && G.dragStart) {
    const s = G.activeStone;
    const dx = s.x - p.x, dy = s.y - p.y;
    const len = Math.hypot(dx, dy);
    if (len > 14) {
      G.aim.angle = Math.max(-0.3, Math.min(0.3, Math.atan2(dy, Math.max(30, dx))));
      G.aim.power = Math.max(210, Math.min(630, 215 + len * 1.55));
      updatePreview();
    }
  } else if (G.phase === 'aim' && p.x > SHEET.hackX + 60) {
    G.aim.angle = Math.max(-0.24, Math.min(0.24,
      Math.atan2(p.y - SHEET.centreY, p.x - SHEET.hackX)));
    updatePreview();
  }
});
cv.addEventListener('mousedown', e => {
  Snd.initAudio();
  const p = toGame(e);
  G.mouse.down = true;
  if (G.phase === 'menu') {
    const i = G.menuOptions.findIndex((_, k) =>
      p.x > 190 + k * 310 && p.x < 476 + k * 310 && p.y > 238 && p.y < 490);
    if (i >= 0) { G.menuIndex = i; advance(); }
    return;
  }
  if (G.phase === 'endScore' || G.phase === 'matchOver') { advance(); return; }
  if (G.phase === 'aim') G.dragStart = p;
});
window.addEventListener('mouseup', () => {
  G.mouse.down = false;
  if (G.phase === 'aim' && G.dragStart) {
    const pulled = Math.hypot(G.dragStart.x - G.mouse.x, G.dragStart.y - G.mouse.y);
    G.dragStart = null;
    if (pulled > 42) throwStone(0, G.aim.angle, G.aim.power, G.aim.spin);
  }
});
cv.addEventListener('wheel', e => {
  if (G.phase !== 'aim') return;
  e.preventDefault();
  G.aim.power = Math.max(210, Math.min(630, G.aim.power - Math.sign(e.deltaY) * 9));
  updatePreview();
}, { passive: false });
window.addEventListener('keydown', e => {
  Snd.initAudio();
  const k = e.key.toLowerCase();
  if (G.phase === 'menu') {
    if (k === 'arrowleft') G.menuIndex = (G.menuIndex + 2) % 3;
    if (k === 'arrowright') G.menuIndex = (G.menuIndex + 1) % 3;
    if (k === 'enter' || k === ' ') advance();
    G.match = G.menuOptions[G.menuIndex];
    return;
  }
  if (k === 'm') { G.phase = 'menu'; menuOptions(); say('', ''); return; }
  if (k === 'n') { startMatch(generateMatch(G.match.index + 1)); return; }
  if (k === 'r') { startMatch(G.match); return; }
  if ((k === 'enter' || k === ' ') &&
      (G.phase === 'endScore' || G.phase === 'matchOver')) { advance(); return; }
  if (G.phase === 'aim') {
    if (k === 'a' || k === 'arrowleft') G.aim.spin = Math.max(-1, G.aim.spin - 0.2);
    if (k === 'd' || k === 'arrowright') G.aim.spin = Math.min(1, G.aim.spin + 0.2);
    if (k === 'w' || k === 'arrowup') G.aim.power = Math.min(630, G.aim.power + 8);
    if (k === 's' || k === 'arrowdown') G.aim.power = Math.max(210, G.aim.power - 8);
    if (k === ' ' || k === 'enter') { throwStone(0, G.aim.angle, G.aim.power, G.aim.spin); return; }
    updatePreview();
  }
});

// ---------- main loop ----------
let lastT = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  if (!G.frozen) update(dt);
  draw(g, G);
  requestAnimationFrame(frame);
}
function update(dt) {
  G.time += dt;
  G.mouse.speed *= Math.pow(0.02, dt); // decay wiggle energy
  if (G.phase === 'aiThink') {
    G.timer -= dt;
    if (G.timer <= 0) aiThrow();
    return;
  }
  if (G.phase !== 'sliding') { Snd.setSlide(0); Snd.setSweep(0); return; }
  const s = G.activeStone;
  // Sweeping: the player wiggles; the AI sweeps to its skip's strength.
  let sweep = null;
  if (s && s.moving) {
    if (G.turnTeam === 0) {
      const near = Math.hypot(G.mouse.x - s.x, G.mouse.y - s.y) < 240;
      const target = (G.mouse.down && near)
        ? Math.min(1, 0.35 + G.mouse.speed / 26) : 0;
      G.brush.power += (target - G.brush.power) * Math.min(1, dt * 9);
      G.brush.steer = Math.max(-1, Math.min(1, (G.mouse.y - s.y) / 64));
    } else {
      const target = s.x > SHEET.hogNearX ? G.match.skip.sweep * 0.72 : 0;
      G.brush.power += (target - G.brush.power) * Math.min(1, dt * 5);
      G.brush.steer = 0;
    }
    G.brush.active = G.brush.power > 0.22;
    if (G.brush.active) {
      sweep = { stone: s, power: G.brush.power, steer: G.brush.steer };
      G.laneTimer += dt;
      if (G.laneTimer > 0.085) { G.laneTimer = 0; layLane(s); }
    }
  }
  const events = stepPhysics(G.stones, dt, { ice: G.match.ice, lanes: G.lanes, sweep });
  for (const ev of events) if (ev.impact > 26) Snd.clack(ev.impact);
  const fastest = Math.max(0, ...G.stones.filter(x => !x.removed).map(speed));
  Snd.setSlide(fastest / 620);
  Snd.setSweep(G.brush.active ? G.brush.power : 0);
  if (!anyMoving(G.stones)) settleShot();
}

// ---------- screenshot staging (?shot=cover|aim|sweep|score|menu) ----------
function stageShot(name) {
  G.frozen = true;
  if (name === 'menu') { G.phase = 'menu'; return; }
  startMatch(generateMatch(211));
  const cx = SHEET.houseX, cy = SHEET.centreY;
  G.end = 5; G.score = [4, 3];
  G.endScores = [[2,0],[0,1],[1,0],[1,2]];
  G.hammer = 0; G.stonesThrown = [5, 5];
  G.stones = []; G.lanes = [];
  // Two brushed roads into the house: gold (yours) and cyan (theirs).
  const lanePath = (team, y0, y1, bend) => {
    for (let i = 0; i <= 34; i++) {
      const t = i / 34, x = 430 + t * 560;
      const y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * bend;
      G.lanes.push({ x, y, angle: Math.atan2(y1 - y0, 560) + Math.cos(t * Math.PI) * bend / 300, team });
    }
  };
  lanePath(0, cy + 66, cy - 18, -34);
  lanePath(1, cy - 84, cy + 30, 40);
  const put = (team, x, y, ang = 0.6) => {
    const s = makeStone(team, x, y); s.thrown = true; s.angle = ang;
    G.stones.push(s); return s;
  };
  put(0, cx - 8, cy - 14, 0.9);            // counting, near button
  put(0, cx - 58, cy + 40, 2.1);
  put(1, cx + 30, cy + 34, -0.7);
  put(1, cx - 44, cy - 62, 1.4);
  put(0, cx - 168, cy + 38, 0.2);          // guard below the gold lane
  put(1, cx - 196, cy + 58, -1.2);         // guard
  put(1, cx + 74, cy - 52, 2.8);
  put(0, cx + 52, cy + 78, -2.4);
  if (name === 'cover' || name === 'sweep') {
    const s = put(0, 712, cy + 26, 1.1);
    s.moving = true; s.vx = 300; s.vy = -26; s.spin = 0.8; s.onLane = 0.9;
    G.activeStone = s; G.turnTeam = 0; G.phase = 'sliding';
    G.brush = { active: true, power: 0.9, steer: -0.4 };
    G.mouse = { x: 756, y: cy - 6, inside: false, down: true, speed: 20 };
    G.time = 3.2;
    say('Riding your own frost lane into the house',
        'Sweeping lays the road — but their skip can ride it too');
  } else if (name === 'aim') {
    const s = makeStone(0, SHEET.hackX, cy); G.stones.push(s);
    G.activeStone = s; G.turnTeam = 0; G.phase = 'aim';
    G.aim = { angle: -0.108, power: drawSpeed(G.match.ice, cx) * 1.03, spin: 0.8 };
    updatePreview();
    say('Your stone — hammer in hand', 'Drag back & release · A/D sets curl · dotted line is clean-ice weight');
  } else if (name === 'score') {
    G.phase = 'endScore';
    const sc = scoreEnd(G.stones);
    G.countingIds = new Set(sc.counting.map(s => s.id));
    G.endTitle = 'End 5: You score 2';
    G.endLines = [`Score — You 6 : 3 ${G.match.skip.name}`,
      '2 stones counting, closest to the button wins the end.',
      'Hammer next end: ' + G.match.skip.name, 'Click / ENTER for the next end'];
    G.score = [6, 3]; G.endScores[4] = [2, 0];
    say('', '');
  }
}
const shot = params.get('shot');
if (shot) stageShot(shot);
else say('', '');

function fit() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  cv.style.width = `${Math.floor(1280 * scale)}px`;
  cv.style.height = `${Math.floor(720 * scale)}px`;
}
addEventListener('resize', fit); fit();
requestAnimationFrame(frame);
