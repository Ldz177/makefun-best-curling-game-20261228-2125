// AI skip: reads the house, picks a shot type from its personality, then
// searches angle/power/spin by simulating candidates on the real physics —
// including riding (or avoiding) the frost lanes already on the ice.
import { SHEET, simulateShot, scoreEnd, distToButton, inHouse, drawSpeed } from './physics.js';

function evaluate(stones, team) {
  const sc = scoreEnd(stones);
  let v = 0;
  if (sc.team === team) v += sc.points * 100;
  else if (sc.team !== -1) v -= sc.points * 100;
  for (const s of stones) {
    if (s.removed) continue;
    const d = distToButton(s);
    if (inHouse(s)) v += (s.team === team ? 1 : -1) * (60 - d * 0.35);
    else if (s.x > SHEET.hogFarX && s.x < SHEET.houseX - 40 &&
             Math.abs(s.y - SHEET.centreY) < 90) {
      v += (s.team === team ? 1 : -1) * 14; // a guard is worth something
    }
  }
  return v;
}

// Choose a shot for `team`. ctx: {stones, lanes, ice, skip, stonesLeft,
// hammerTeam, end, endsTotal, score:[a,b], rng}
export function chooseShot(ctx) {
  const { stones, lanes, ice, skip, team, rng } = ctx;
  const mine = stones.filter(s => !s.removed && s.team === team);
  const theirs = stones.filter(s => !s.removed && s.team !== team);
  const theirBest = theirs.filter(inHouse)
    .sort((a, b) => distToButton(a) - distToButton(b))[0];
  const myBest = mine.filter(inHouse)
    .sort((a, b) => distToButton(a) - distToButton(b))[0];
  const lastStone = ctx.stonesLeft <= 1;
  const hasHammer = ctx.hammerTeam === team;

  // Shot menu with personality weights.
  const menu = [];
  menu.push({ type: 'draw', w: 1.0 });
  menu.push({ type: 'guard', w: myBest && (!theirBest || distToButton(myBest) < distToButton(theirBest)) ? 0.8 : 0.25 });
  if (theirBest) menu.push({ type: 'takeout', w: 0.35 + skip.aggression * 1.1 + (lastStone ? 0.5 : 0) });
  if (theirBest && distToButton(theirBest) < 70) menu.push({ type: 'freeze', w: 0.3 + skip.laneSense * 0.5 });
  if (theirBest && !hasHammer && lastStone) menu.push({ type: 'hitandroll', w: 0.7 });
  menu.sort((a, b) => b.w - a.w);
  const type = menu[0].type;

  // Candidate targets per shot type.
  const targets = [];
  const cx = SHEET.houseX, cy = SHEET.centreY;
  if (type === 'draw') {
    for (const [dx, dy] of [[0,0],[-26,18],[-26,-18],[20,26],[20,-26],[-52,0],[0,44],[0,-44]])
      targets.push({ x: cx + dx, y: cy + dy, weight: 1 });
  } else if (type === 'guard') {
    const gy = myBest ? myBest.y : cy;
    for (const dy of [0, -34, 34]) targets.push({ x: cx - 168, y: gy + dy, weight: 0.86 });
  } else if (type === 'freeze' && theirBest) {
    targets.push({ x: theirBest.x - 33, y: theirBest.y, weight: 1.0 });
    targets.push({ x: theirBest.x - 30, y: theirBest.y - 14, weight: 0.98 });
    targets.push({ x: theirBest.x - 30, y: theirBest.y + 14, weight: 0.98 });
  } else if ((type === 'takeout' || type === 'hitandroll') && theirBest) {
    targets.push({ x: theirBest.x, y: theirBest.y, weight: type === 'takeout' ? 1.55 : 1.32 });
    const second = theirs.filter(inHouse).sort((a,b)=>distToButton(a)-distToButton(b))[1];
    if (second) targets.push({ x: second.x, y: second.y, weight: 1.5 });
  }

  const base = evaluate(stones, team);
  let best = null;
  for (const tg of targets) {
    for (const spin of [-0.85, 0.85]) {
      for (const wMul of [0.96, 1.0, 1.05]) {
        // Aim wide of the target; curl brings it back. Lane-aware skips
        // deliberately start the stone on an existing frost lane.
        let aimY = tg.y - spin * 72 * ice.curl;
        if (skip.laneSense > 0.6 && lanes.length > 6) {
          const lanePts = lanes.filter(l => Math.abs(l.y - tg.y) < 60);
          if (lanePts.length) aimY = lanePts[0].y - spin * 26;
        }
        const angle = Math.atan2(aimY - SHEET.centreY, tg.x - SHEET.hackX);
        const power = drawSpeed(ice, tg.x) * tg.weight * wMul;
        const sweepPlan = aiSweepPlan(skip);
        const sim = simulateShot(stones, lanes, ice,
          { team, angle, power, spin }, sweepPlan);
        const gain = evaluate(sim.stones, team) - base;
        const jitter = rng() * 6 * skip.skill;
        if (!best || gain + jitter > best.gain) {
          best = { type, angle, power, spin, gain,
                   target: tg, sweep: skip.sweep };
        }
      }
    }
  }
  // Execution error: sharper skips miss by less.
  const err = skip.skill;
  best.angle += (rng() - 0.5) * 0.016 * err;
  best.power *= 1 + (rng() - 0.5) * 0.045 * err;
  best.spin = Math.max(-1, Math.min(1, best.spin + (rng() - 0.5) * 0.25 * err));
  return best;
}

// The sweep the AI actually performs — search and execution share this plan.
export function aiSweepPlan(skip) {
  return (t, s) => s.x > SHEET.hogNearX
    ? { power: skip.sweep * 0.72, steer: 0 } : { power: 0, steer: 0 };
}

export const SHOT_CALLS = {
  draw: ['Draw to the button.', 'Soft weight, right to the pin.', 'Draw it in, sweepers ready.'],
  guard: ['Guard up. Protect the count.', 'Long guard, centre line.', 'Put a wall in front of it.'],
  takeout: ['Peel it. Right out of the house.', 'Hit and stay — no, hit and gone.', 'Remove that stone.'],
  freeze: ['Freeze on it. Touching, not moving.', 'Freeze it dead.', 'Sit right on their nose.'],
  hitandroll: ['Hit and roll to the button.', 'Take it out and roll in.', 'Hit, roll, count.'],
};
