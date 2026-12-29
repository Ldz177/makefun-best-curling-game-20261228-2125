// FROSTLINE physics: sliding friction, late curl, elastic stone collisions,
// and the hook — brushed frost lanes persist for the whole end. A stone
// riding a lane loses far less speed, barely curls, and is gently railed
// along the lane's direction. Your road is also their road.
export const SHEET = {
  hackX: 352, houseX: 1012, centreY: 360,
  houseR: 112, buttonR: 16, stoneR: 15,
  hogNearX: 560, hogFarX: 828, teeX: 1012, backX: 1148,
  sideTop: 128, sideBot: 592, left: 306, right: 1186,
};

let nextId = 1;
export function makeStone(team, x, y) {
  return { id: nextId++, team, x, y, vx: 0, vy: 0, spin: 0, angle: 0,
           moving: false, removed: false, touched: false, onLane: 0 };
}
export function speed(s) { return Math.hypot(s.vx, s.vy); }

// Nearest frost-lane segment influence at a point, or null.
export function laneAt(lanes, x, y) {
  let best = null, bestD = 22;
  for (const L of lanes) {
    const dx = x - L.x, dy = y - L.y, d = dx * dx + dy * dy;
    if (d < bestD * bestD) { bestD = Math.sqrt(d); best = L; }
  }
  return best ? { lane: best, dist: bestD } : null;
}

// Spatial hash so lane lookup stays cheap with hundreds of segments.
// Cached per lanes-array identity (simulations reuse one snapshot array).
const gridCache = new WeakMap();
function laneGrid(lanes) {
  const hit = gridCache.get(lanes);
  if (hit && hit.len === lanes.length) return hit.fn;
  const grid = new Map(), cell = 46;
  for (const L of lanes) {
    const k = Math.floor(L.x / cell) + ',' + Math.floor(L.y / cell);
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push(L);
  }
  const fn = (x, y) => {
    let best = null, bestD = 22;
    const cx = Math.floor(x / cell), cy = Math.floor(y / cell);
    for (let i = cx - 1; i <= cx + 1; i++) for (let j = cy - 1; j <= cy + 1; j++) {
      const bucket = grid.get(i + ',' + j);
      if (!bucket) continue;
      for (const L of bucket) {
        const dx = x - L.x, dy = y - L.y, d = dx * dx + dy * dy;
        if (d < bestD * bestD) { bestD = Math.sqrt(d); best = L; }
      }
    }
    return best ? { lane: best, dist: bestD } : null;
  };
  gridCache.set(lanes, { len: lanes.length, fn });
  return fn;
}

// Advance every moving stone by dt. opts: {ice, lanes, sweep:{stone,power,steer}}
// Returns collision events [{a,b,impact}] for sound / FGZ bookkeeping.
export function stepPhysics(stones, dt, opts) {
  const { ice, lanes } = opts;
  const events = [];
  const laneLookup = laneGrid(lanes);
  const sub = 3, h = dt / sub;
  for (let k = 0; k < sub; k++) {
    for (const s of stones) {
      if (s.removed || !s.moving) continue;
      const v = speed(s);
      if (v < 2.2) { s.vx = 0; s.vy = 0; s.moving = false; continue; }
      const ux = s.vx / v, uy = s.vy / v;
      const hit = laneLookup(s.x, s.y);
      s.onLane = hit ? Math.max(0, 1 - hit.dist / 22) : 0;
      let friction = ice.friction;
      let curlMul = 1;
      if (hit) { // riding a frost lane: polished ice, railed straight
        const t = s.onLane * Math.min(1.5, ice.lane);
        friction *= 1 - 0.40 * t;
        curlMul *= 1 - 0.72 * t;
        const la = hit.lane.angle;
        const along = ux * Math.cos(la) + uy * Math.sin(la);
        if (along > 0.55) { // gentle rail toward lane direction
          const px = -Math.sin(la), py = Math.cos(la);
          const lat = (s.x - hit.lane.x) * px + (s.y - hit.lane.y) * py;
          s.vx += (-px * lat * 2.6 * t) * h;
          s.vy += (-py * lat * 2.6 * t) * h;
        }
      }
      const sweeping = opts.sweep && opts.sweep.stone === s && opts.sweep.power > 0;
      if (sweeping) {
        // Full-power sweeping all the way carries ~140px farther — clearly
        // worth doing, but it cannot rescue a badly over-weighted stone.
        friction *= 1 - 0.21 * opts.sweep.power;
        curlMul *= 1 - 0.58 * opts.sweep.power;
        // The brush is a steering wheel: brush left of the stone, it bends
        // left; brush right, it bends right. Perpendicular to travel.
        const steer = (opts.sweep.steer || 0) * 34 * opts.sweep.power;
        s.vx += -uy * steer * h;
        s.vy += ux * steer * h;
      }
      // Curl grows as the stone slows (real curling behaviour).
      const curlAccel = s.spin * 21 * ice.curl * curlMul *
                        Math.min(2.3, Math.max(0.35, 210 / (v + 70)));
      s.vx += -uy * curlAccel * h;
      s.vy += ux * curlAccel * h;
      const nv = Math.max(0, v - friction * h);
      const v2 = speed(s) || 1;
      s.vx *= nv / v2; s.vy *= nv / v2;
      s.x += s.vx * h; s.y += s.vy * h;
      s.angle += s.spin * h * 1.6;
    }
    // Stone-stone collisions: equal mass, near-elastic, slight energy loss.
    for (let i = 0; i < stones.length; i++) {
      const a = stones[i]; if (a.removed) continue;
      for (let j = i + 1; j < stones.length; j++) {
        const b = stones[j]; if (b.removed) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d2 = dx * dx + dy * dy, min = SHEET.stoneR * 2;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
        const overlap = (min - d) / 2;
        a.x -= nx * overlap; a.y -= ny * overlap;
        b.x += nx * overlap; b.y += ny * overlap;
        const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
        const vn = rvx * nx + rvy * ny;
        if (vn >= 0) continue;
        const rest = 0.92, imp = -(1 + rest) * vn / 2;
        a.vx -= imp * nx; a.vy -= imp * ny;
        b.vx += imp * nx; b.vy += imp * ny;
        a.moving = speed(a) > 2.2; b.moving = speed(b) > 2.2;
        a.touched = b.touched = true;
        // Spin transfer: a glancing hit spins the struck stone.
        const tang = rvx * -ny + rvy * nx;
        b.spin = Math.max(-1, Math.min(1, b.spin + tang * 0.004));
        a.spin = Math.max(-1, Math.min(1, a.spin - tang * 0.002));
        events.push({ a, b, impact: -vn });
      }
    }
  }
  return events;
}

export function anyMoving(stones) {
  return stones.some(s => !s.removed && s.moving);
}

// Out of play: past the back line, over a sideline, or short of the far hog
// line without having touched anything (hog-line violation).
export function settleRemovals(stones) {
  const removed = [];
  for (const s of stones) {
    if (s.removed || s.moving) continue;
    const out = s.x > SHEET.backX + SHEET.stoneR ||
                s.y < SHEET.sideTop - 4 || s.y > SHEET.sideBot + 4 ||
                s.x < SHEET.left - 30;
    const hogged = s.x + SHEET.stoneR < SHEET.hogFarX && !s.touched && s.thrown;
    if (out || hogged) { s.removed = true; removed.push(s); }
  }
  return removed;
}

export function distToButton(s) {
  return Math.hypot(s.x - SHEET.houseX, s.y - SHEET.centreY);
}
export function inHouse(s) {
  return distToButton(s) <= SHEET.houseR + SHEET.stoneR;
}

// Score an end: only the team closest to the button scores, one point per
// stone closer than the opponent's best. Returns {team, points, counting}.
export function scoreEnd(stones) {
  const live = stones.filter(s => !s.removed && inHouse(s))
                     .sort((a, b) => distToButton(a) - distToButton(b));
  if (!live.length) return { team: -1, points: 0, counting: [] };
  const team = live[0].team;
  const counting = [];
  for (const s of live) {
    if (s.team !== team) break;
    counting.push(s);
  }
  return { team, points: counting.length, counting };
}

// Headless shot simulation on clones (AI search, aim preview, validation).
// shot: {angle, power (initial speed), spin}; sweepPlan(simTime, stone)
// may return {power, steer} and lay lane points into simLanes.
export function simulateShot(stones, lanes, ice, shot, sweepPlan) {
  const sim = stones.map(s => ({ ...s }));
  const simLanes = lanes.slice();
  const thrown = makeStone(shot.team, SHEET.hackX, SHEET.centreY);
  thrown.thrown = true; thrown.moving = true; thrown.spin = shot.spin;
  thrown.vx = Math.cos(shot.angle) * shot.power;
  thrown.vy = Math.sin(shot.angle) * shot.power;
  sim.push(thrown);
  let t = 0, lastLane = 0;
  while (anyMoving(sim) && t < 30) {
    const dt = 1 / 60;
    let sweep = null;
    if (sweepPlan && thrown.moving) {
      const plan = sweepPlan(t, thrown);
      if (plan && plan.power > 0) {
        sweep = { stone: thrown, power: plan.power, steer: plan.steer || 0 };
        if (t - lastLane > 0.09) {
          lastLane = t;
          simLanes.push({ x: thrown.x + Math.cos(shot.angle) * 26,
                          y: thrown.y + Math.sin(shot.angle) * 26,
                          angle: Math.atan2(thrown.vy, thrown.vx),
                          team: shot.team });
        }
      }
    }
    // Physics rides the lanes that existed at release; the lane this shot
    // lays is recorded for later stones (its own effect is the sweep).
    stepPhysics(sim, dt, { ice, lanes, sweep });
    t += dt;
  }
  settleRemovals(sim);
  return { stones: sim, thrown, lanes: simLanes, time: t };
}

// Speed needed to stop near xTarget on clean ice (draw-weight estimate).
export function drawSpeed(ice, xTarget) {
  const d = Math.max(10, xTarget - SHEET.hackX);
  return Math.sqrt(2 * ice.friction * d);
}
