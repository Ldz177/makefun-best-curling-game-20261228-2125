// Rendering: top-down arena sheet, frost lanes, granite stones, scoreboard.
import { SHEET, distToButton, drawSpeed } from './physics.js';
import { mulberry32, MATCH_COUNT } from './data.js';

export const TEAM = [
  { name: 'YOU', colour: '#d7263d', dark: '#8f1424', lane: 'rgba(255,176,66,', label: 'Crimson' },
  { name: 'CPU', colour: '#2456c8', dark: '#15336e', lane: 'rgba(64,196,255,', label: 'Royal' },
];

let iceCanvas = null, iceKey = '';
function buildIce(ice) {
  const key = ice.name;
  if (iceCanvas && iceKey === key) return iceCanvas;
  iceKey = key;
  const c = document.createElement('canvas'); c.width = 1280; c.height = 720;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(SHEET.left, 0, SHEET.right, 0);
  grad.addColorStop(0, ice.tint); grad.addColorStop(0.55, '#eef7fd');
  grad.addColorStop(1, ice.tint);
  g.fillStyle = grad;
  g.fillRect(SHEET.left, SHEET.sideTop, SHEET.right - SHEET.left, SHEET.sideBot - SHEET.sideTop);
  const rng = mulberry32(12345);
  // Pebble grain
  const n = Math.floor(2600 * ice.pebble);
  for (let i = 0; i < n; i++) {
    const x = SHEET.left + rng() * (SHEET.right - SHEET.left);
    const y = SHEET.sideTop + rng() * (SHEET.sideBot - SHEET.sideTop);
    g.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(120,165,200,0.28)';
    g.beginPath(); g.arc(x, y, 0.8 + rng() * 1.5, 0, 7); g.fill();
  }
  // Skate scuffs and skate arcs
  g.strokeStyle = 'rgba(140,180,215,0.20)'; g.lineWidth = 1.4;
  for (let i = 0; i < 46; i++) {
    const x = SHEET.left + rng() * (SHEET.right - SHEET.left);
    const y = SHEET.sideTop + rng() * (SHEET.sideBot - SHEET.sideTop);
    g.beginPath(); g.arc(x, y, 18 + rng() * 70, rng() * 6.3, rng() * 6.3 + 0.7); g.stroke();
  }
  // Sheen bands
  for (const [x, w, a] of [[430, 130, 0.10], [720, 190, 0.08], [1010, 240, 0.12]]) {
    const sg = g.createLinearGradient(x - w, 0, x + w, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)');
    sg.addColorStop(0.5, `rgba(255,255,255,${a})`);
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sg; g.fillRect(x - w, SHEET.sideTop, w * 2, SHEET.sideBot - SHEET.sideTop);
  }
  iceCanvas = c;
  return c;
}

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r); g.closePath();
}
function text(g, s, x, y, size, colour, align = 'left', weight = 700) {
  g.fillStyle = colour; g.font = `${weight} ${size}px "Segoe UI",system-ui,sans-serif`;
  g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y);
}

function drawSheet(g, G) {
  // Boards / advertising hoardings
  g.fillStyle = '#0d2138'; g.fillRect(SHEET.left - 6, 84, SHEET.right - SHEET.left + 12, 40);
  g.fillRect(SHEET.left - 6, 596, SHEET.right - SHEET.left + 12, 40);
  const ads = ['FROSTLINE', 'GRANITE & CO', 'SWEEP HARD', 'HOUSE OF STONE', 'PEBBLE ICE', 'BUTTON CLUB'];
  ads.forEach((a, i) => {
    const x = SHEET.left + 78 + i * 148;
    text(g, a, x, 104, 17, i % 2 ? '#7fc4ee' : '#e8f4fc', 'center', 800);
    text(g, ads[(i + 3) % ads.length], x, 616, 17, i % 2 ? '#e8f4fc' : '#7fc4ee', 'center', 800);
  });
  g.drawImage(buildIce(G.match.ice), 0, 0);
  // Free guard zone tint
  g.fillStyle = 'rgba(255,205,80,0.13)';
  g.fillRect(SHEET.hogFarX, SHEET.sideTop, SHEET.teeX - SHEET.hogFarX, SHEET.sideBot - SHEET.sideTop);
  text(g, 'FREE GUARD ZONE', (SHEET.hogFarX + SHEET.teeX) / 2, SHEET.sideTop + 16, 12, 'rgba(140,100,20,0.75)', 'center', 800);
  // House rings
  const rings = [[SHEET.houseR, '#2b6cb8'], [84, '#f4f9fd'], [56, '#d7263d'], [30, '#f4f9fd']];
  for (const [r, col] of rings) {
    g.fillStyle = col; g.beginPath(); g.arc(SHEET.houseX, SHEET.centreY, r, 0, 7); g.fill();
    g.strokeStyle = 'rgba(20,50,80,0.25)'; g.lineWidth = 1.5; g.stroke();
  }
  g.fillStyle = '#173a5e'; g.beginPath(); g.arc(SHEET.houseX, SHEET.centreY, SHEET.buttonR, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(SHEET.houseX, SHEET.centreY, 4, 0, 7); g.fill();
  // Lines
  g.strokeStyle = 'rgba(215,38,61,0.85)'; g.lineWidth = 5;
  for (const x of [SHEET.hogNearX, SHEET.hogFarX]) {
    g.beginPath(); g.moveTo(x, SHEET.sideTop); g.lineTo(x, SHEET.sideBot); g.stroke();
  }
  g.strokeStyle = 'rgba(30,70,110,0.5)'; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(SHEET.teeX, SHEET.sideTop); g.lineTo(SHEET.teeX, SHEET.sideBot); g.stroke();
  g.beginPath(); g.moveTo(SHEET.backX, SHEET.sideTop); g.lineTo(SHEET.backX, SHEET.sideBot); g.stroke();
  g.setLineDash([10, 8]); g.strokeStyle = 'rgba(30,70,110,0.35)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(SHEET.left, SHEET.centreY); g.lineTo(SHEET.right, SHEET.centreY); g.stroke();
  g.setLineDash([]);
  text(g, 'HOG', SHEET.hogFarX, SHEET.sideBot - 14, 11, 'rgba(160,30,50,0.8)', 'center', 800);
  text(g, 'TEE', SHEET.teeX, SHEET.sideTop + 34, 11, 'rgba(30,70,110,0.65)', 'center', 800);
  text(g, 'BACK', SHEET.backX, SHEET.sideBot - 14, 11, 'rgba(30,70,110,0.65)', 'center', 800);
  // Hack
  g.fillStyle = '#22303f'; rr(g, SHEET.hackX - 26, SHEET.centreY - 17, 34, 34, 5); g.fill();
  g.fillStyle = '#3d556e'; rr(g, SHEET.hackX - 21, SHEET.centreY - 12, 24, 24, 4); g.fill();
  // Sheet border
  g.strokeStyle = 'rgba(90,140,185,0.8)'; g.lineWidth = 3;
  g.strokeRect(SHEET.left, SHEET.sideTop, SHEET.right - SHEET.left, SHEET.sideBot - SHEET.sideTop);
}

function drawLanes(g, G) {
  // Frost lanes: the hook, painted on the ice for the whole end.
  for (const pass of [0, 1]) {
    for (const L of G.lanes) {
      const base = TEAM[L.team].lane;
      g.strokeStyle = base + (pass === 0 ? '0.20)' : '0.38)');
      g.lineWidth = pass === 0 ? 34 : 15;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(L.x - Math.cos(L.angle) * 15, L.y - Math.sin(L.angle) * 15);
      g.lineTo(L.x + Math.cos(L.angle) * 15, L.y + Math.sin(L.angle) * 15);
      g.stroke();
    }
  }
  // Sparkle on polished lane centres
  g.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < G.lanes.length; i += 3) {
    const L = G.lanes[i];
    g.beginPath(); g.arc(L.x, L.y, 1.8, 0, 7); g.fill();
  }
}

function drawStone(g, s, highlight) {
  const r = SHEET.stoneR, T = TEAM[s.team];
  g.fillStyle = 'rgba(15,40,65,0.35)';
  g.beginPath(); g.ellipse(s.x + 4, s.y + 6, r * 1.02, r * 0.9, 0, 0, 7); g.fill();
  const grad = g.createRadialGradient(s.x - 5, s.y - 6, 3, s.x, s.y, r);
  grad.addColorStop(0, '#f2f5f7'); grad.addColorStop(0.55, '#c3ccd4');
  grad.addColorStop(0.85, '#8d99a5'); grad.addColorStop(1, '#6d7985');
  g.fillStyle = grad; g.beginPath(); g.arc(s.x, s.y, r, 0, 7); g.fill();
  // Granite speckle (deterministic per stone)
  const rng = mulberry32(s.id * 7919);
  g.fillStyle = 'rgba(70,85,100,0.5)';
  for (let i = 0; i < 14; i++) {
    const a = rng() * 6.28, d = rng() * (r - 3);
    g.beginPath(); g.arc(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d, 0.9, 0, 7); g.fill();
  }
  g.strokeStyle = 'rgba(40,55,70,0.55)'; g.lineWidth = 1.6;
  g.beginPath(); g.arc(s.x, s.y, r - 0.8, 0, 7); g.stroke();
  // Striking band + handle, rotating with spin so curl reads on screen
  g.strokeStyle = T.colour; g.lineWidth = 3.4;
  g.beginPath(); g.arc(s.x, s.y, r - 4.6, 0, 7); g.stroke();
  g.save(); g.translate(s.x, s.y); g.rotate(s.angle);
  g.fillStyle = T.dark; rr(g, -9.5, -3.4, 19, 6.8, 3.4); g.fill();
  g.fillStyle = T.colour; rr(g, -9.5, -3.4, 19, 4.2, 2.4); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.arc(0, 0, 2.6, 0, 7); g.fill();
  g.restore();
  if (highlight) {
    g.strokeStyle = '#ffcf3f'; g.lineWidth = 3.4;
    g.setLineDash([7, 5]); g.lineDashOffset = -performance.now() / 60;
    g.beginPath(); g.arc(s.x, s.y, r + 6, 0, 7); g.stroke(); g.setLineDash([]);
  }
}

function drawSweepers(g, G) {
  const s = G.activeStone;
  if (!s || !s.moving || !G.brush.active) return;
  const v = Math.hypot(s.vx, s.vy) || 1, ux = s.vx / v, uy = s.vy / v;
  const ang = Math.atan2(uy, ux), T = TEAM[s.team];
  for (const side of [-1, 1]) {
    // Stride cycle: legs scissor, broom head scrubs side to side.
    const stride = Math.sin(G.time * 17 + side * 2.4);
    const px = s.x + ux * 36 - uy * side * 50;
    const py = s.y + uy * 36 + ux * side * 50;
    const wig = Math.sin(G.time * 26 + side * 2) * 9;
    // Broom first (under the body): long handle, wide head, bristle ticks.
    const bx = s.x + ux * 36 - uy * wig, by = s.y + uy * 36 + ux * wig;
    g.strokeStyle = '#6e4f28'; g.lineWidth = 4.2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(px - ux * 6, py - uy * 6); g.lineTo(bx, by); g.stroke();
    g.strokeStyle = '#f2c14e'; g.lineWidth = 8;
    g.beginPath();
    g.moveTo(bx + uy * 18, by - ux * 18); g.lineTo(bx - uy * 18, by + ux * 18); g.stroke();
    g.strokeStyle = 'rgba(122,84,20,0.85)'; g.lineWidth = 1.6;
    for (let i = -3; i <= 3; i++) {
      const hx = bx - uy * i * 5, hy = by + ux * i * 5;
      g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + ux * 6, hy + uy * 6); g.stroke();
    }
    // Legs trailing behind, dark trousers + white-soled shoes.
    for (const leg of [-1, 1]) {
      const swing = stride * leg * 11;
      const fx = px - ux * (20 + swing) - uy * leg * 8;
      const fy = py - uy * (20 + swing) + ux * leg * 8;
      g.strokeStyle = '#1c2733'; g.lineWidth = 7;
      g.beginPath(); g.moveTo(px - ux * 8, py - uy * 8); g.lineTo(fx, fy); g.stroke();
      g.fillStyle = '#f4f9fd';
      g.beginPath(); g.ellipse(fx, fy, 6.5, 4, ang, 0, 7); g.fill();
      g.strokeStyle = 'rgba(20,50,80,0.5)'; g.lineWidth = 1.2; g.stroke();
    }
    // Shadow, then torso: team jacket with a white chest stripe.
    g.fillStyle = 'rgba(15,40,65,0.30)';
    g.beginPath(); g.ellipse(px + 4, py + 7, 15, 19, ang, 0, 7); g.fill();
    g.fillStyle = T.colour;
    g.beginPath(); g.ellipse(px, py, 13.5, 18, ang, 0, 7); g.fill();
    g.strokeStyle = T.dark; g.lineWidth = 2.2; g.stroke();
    g.save(); g.translate(px, py); g.rotate(ang);
    g.fillStyle = 'rgba(255,255,255,0.92)'; g.fillRect(-3.4, -15, 6.8, 30);
    g.restore();
    // Arms reaching down the handle.
    g.strokeStyle = T.dark; g.lineWidth = 6;
    for (const t of [0.32, 0.58]) {
      const hx = px + (bx - px) * t, hy = py + (by - py) * t;
      g.beginPath(); g.moveTo(px + ux * 8, py + uy * 8); g.lineTo(hx, hy); g.stroke();
      g.fillStyle = '#e8c39a'; g.beginPath(); g.arc(hx, hy, 3.6, 0, 7); g.fill();
    }
    // Head with a team cap, offset toward the stone.
    const hx2 = px + ux * 13, hy2 = py + uy * 13;
    g.fillStyle = '#e8c39a'; g.beginPath(); g.arc(hx2, hy2, 7, 0, 7); g.fill();
    g.strokeStyle = 'rgba(90,60,30,0.55)'; g.lineWidth = 1.4; g.stroke();
    g.fillStyle = T.dark;
    g.beginPath(); g.arc(hx2, hy2, 7, ang + 1.15, ang + 5.13); g.closePath(); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(hx2, hy2, 2.2, 0, 7); g.fill();
  }
}

function drawPanel(g, G) {
  g.fillStyle = 'rgba(9,24,42,0.94)'; rr(g, 14, 14, 272, 692, 14); g.fill();
  g.strokeStyle = 'rgba(127,196,238,0.4)'; g.lineWidth = 1.6; rr(g, 14, 14, 272, 692, 14); g.stroke();
  text(g, 'FROSTLINE', 150, 46, 31, '#ffffff', 'center', 900);
  text(g, 'Your brush trail is your road —', 150, 74, 13.5, '#9fd0f2', 'center', 600);
  text(g, 'and theirs. Ride it or lose it.', 150, 92, 13.5, '#9fd0f2', 'center', 600);
  // Match card
  const m = G.match;
  g.fillStyle = 'rgba(255,255,255,0.07)'; rr(g, 28, 108, 244, 74, 10); g.fill();
  text(g, m.format.name.toUpperCase(), 42, 128, 15, '#ffcf3f');
  text(g, m.ice.name, 42, 149, 14, '#e8f4fc', 'left', 600);
  text(g, `vs ${m.skip.name} · ${m.skip.tag}`, 42, 168, 13, '#9fd0f2', 'left', 600);
  // Scoreboard
  const ends = m.format.ends, x0 = 44, cw = Math.min(21, 196 / ends);
  text(g, 'END', x0, 206, 11, '#7fa8c8');
  for (let e = 0; e < ends; e++) text(g, String(e + 1), x0 + 44 + e * cw + cw / 2, 206, 12, e + 1 === G.end ? '#ffcf3f' : '#7fa8c8', 'center');
  text(g, 'TOT', 262, 206, 11, '#7fa8c8', 'center');
  [0, 1].forEach(t => {
    const y = 232 + t * 30;
    g.fillStyle = TEAM[t].colour; g.beginPath(); g.arc(x0 + 6, y, 7, 0, 7); g.fill();
    text(g, t === 0 ? 'YOU' : 'CPU', x0 + 18, y, 13, '#e8f4fc');
    for (let e = 0; e < ends; e++) {
      const v = G.endScores[e] ? G.endScores[e][t] : null;
      text(g, v === null ? '·' : String(v), x0 + 44 + e * cw + cw / 2, y, 14,
           v > 0 ? '#ffffff' : '#5f83a3', 'center');
    }
    text(g, String(G.score[t]), 262, y, 19, '#ffffff', 'center', 900);
    if (G.hammer === t) text(g, 'HAMMER', x0 + 18, y + 15, 8.5, '#ffcf3f', 'left', 800);
  });
  text(g, `End ${Math.min(G.end, ends)} of ${ends} · hammer: ${G.hammer === 0 ? 'YOU' : 'CPU'}`,
       150, 300, 13.5, '#9fd0f2', 'center', 600);
  // Stones remaining
  [0, 1].forEach(t => {
    const y = 330 + t * 26;
    text(g, t === 0 ? 'Your stones' : 'CPU stones', 42, y, 12.5, '#7fa8c8', 'left', 600);
    for (let i = 0; i < m.format.stones; i++) {
      const thrown = i < G.stonesThrown[t];
      g.fillStyle = thrown ? 'rgba(255,255,255,0.14)' : TEAM[t].colour;
      g.beginPath(); g.arc(150 + i * 16, y, 6, 0, 7); g.fill();
      if (!thrown) { g.fillStyle = 'rgba(255,255,255,0.8)';
        g.beginPath(); g.arc(150 + i * 16, y, 2, 0, 7); g.fill(); }
    }
  });
  // Lane legend — the hook, always on screen
  g.fillStyle = 'rgba(255,255,255,0.07)'; rr(g, 28, 392, 244, 92, 10); g.fill();
  text(g, 'FROST LANES', 42, 412, 13, '#ffcf3f', 'left', 800);
  g.strokeStyle = 'rgba(255,176,66,0.75)'; g.lineWidth = 9; g.lineCap = 'round';
  g.beginPath(); g.moveTo(44, 436); g.lineTo(104, 436); g.stroke();
  text(g, 'your brushed road', 114, 436, 12.5, '#e8f4fc', 'left', 600);
  g.strokeStyle = 'rgba(64,196,255,0.75)';
  g.beginPath(); g.moveTo(44, 460); g.lineTo(104, 460); g.stroke();
  text(g, 'their brushed road', 114, 460, 12.5, '#e8f4fc', 'left', 600);
  text(g, 'Stones on a lane: faster, straighter.', 150, 480, 11.5, '#9fd0f2', 'center', 600);
  // Controls
  const lines = [
    'DRAG back from the stone, release to throw',
    'A / D  set curl (spin)',
    'HOLD mouse + wiggle: sweep & steer',
    'Brush left/right of stone to bend it',
    'SPACE throw at shown power · R restart',
  ];
  lines.forEach((l, i) => text(g, l, 150, 522 + i * 21, 12, '#7fa8c8', 'center', 600));
  text(g, `12 ices × 8 skips × 6 formats = ${MATCH_COUNT} matches`, 150, 648, 12.5, '#ffcf3f', 'center', 800);
  text(g, 'M menu · N next match', 150, 672, 12, '#5f83a3', 'center', 600);
}

function drawAim(g, G) {
  if (G.phase !== 'aim') return;
  const s = G.activeStone;
  if (G.preview && G.preview.length > 1) {
    for (let i = 0; i < G.preview.length; i += 2) {
      const p = G.preview[i], t = i / G.preview.length;
      g.fillStyle = `rgba(255,176,0,${0.98 - t * 0.4})`;
      g.strokeStyle = 'rgba(90,60,0,0.65)'; g.lineWidth = 1.2;
      g.beginPath(); g.arc(p.x, p.y, 5.6 - t * 2.4, 0, 7); g.fill(); g.stroke();
    }
    const last = G.preview[G.preview.length - 1];
    g.strokeStyle = '#ffcf3f'; g.lineWidth = 2.6;
    g.beginPath(); g.arc(last.x, last.y, SHEET.stoneR + 3, 0, 7); g.stroke();
    g.fillStyle = 'rgba(9,24,42,0.88)'; rr(g, last.x - 76, last.y - 46, 152, 23, 8); g.fill();
    text(g, 'stops here (clean ice)', last.x, last.y - 34, 12, '#ffcf3f', 'center', 800);
  }
  // Weight bar along the bottom boards
  const bx = 470, bw = 430, by = 670;
  g.fillStyle = 'rgba(10,30,52,0.88)'; rr(g, bx - 86, by - 17, bw + 252, 38, 10); g.fill();
  text(g, 'WEIGHT', bx - 44, by + 2, 12, '#9fd0f2', 'center', 800);
  const frac = Math.max(0.02, Math.min(1, (G.aim.power - 200) / 420));
  const grad = g.createLinearGradient(bx, 0, bx + bw, 0);
  grad.addColorStop(0, '#3fae5a'); grad.addColorStop(0.62, '#ffcf3f'); grad.addColorStop(1, '#d7263d');
  g.fillStyle = 'rgba(255,255,255,0.16)'; rr(g, bx, by - 7, bw, 15, 7); g.fill();
  g.fillStyle = grad; rr(g, bx, by - 7, bw * frac, 15, 7); g.fill();
  const drawF = (drawSpeed(G.match.ice, SHEET.houseX) - 200) / 420;
  for (const [f, lab] of [[drawF, 'draw'], [drawF + 0.37, 'hit']]) {
    g.strokeStyle = '#fff'; g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(bx + bw * f, by - 11); g.lineTo(bx + bw * f, by + 12); g.stroke();
    text(g, lab, bx + bw * f, by - 24, 11, '#e8f4fc', 'center', 700);
  }
  text(g, G.aim.spin < -0.1 ? 'curl: LEFT' : G.aim.spin > 0.1 ? 'curl: RIGHT' : 'curl: none',
       bx + bw + 82, by + 2, 13, '#ffcf3f', 'center', 800);
  if (s) drawStone(g, s, true);
}

function banner(g, G) {
  if (!G.message) return;
  g.font = '800 25px "Segoe UI",system-ui,sans-serif';
  const w = Math.max(g.measureText(G.message).width,
                     G.subMessage ? g.measureText(G.subMessage).width * 0.62 : 0) + 56;
  const x = 746 - w / 2, y = 30;
  g.fillStyle = 'rgba(9,24,42,0.88)'; rr(g, x, y, w, G.subMessage ? 66 : 46, 12); g.fill();
  g.strokeStyle = 'rgba(255,207,63,0.65)'; g.lineWidth = 1.6;
  rr(g, x, y, w, G.subMessage ? 66 : 46, 12); g.stroke();
  text(g, G.message, 746, y + 24, 25, '#ffffff', 'center', 800);
  if (G.subMessage) text(g, G.subMessage, 746, y + 50, 14.5, '#9fd0f2', 'center', 600);
}

function overlayCard(g, title, lines, accent = '#ffcf3f') {
  // Card sits over the empty left ice so the house, counting stones and
  // their measure lines stay fully visible beside it.
  g.fillStyle = 'rgba(6,16,30,0.42)'; g.fillRect(0, 0, 1280, 720);
  const w = 512, h = 142 + lines.length * 33, cx = 598;
  const x = cx - w / 2, y = 360 - h / 2;
  g.fillStyle = 'rgba(10,28,48,0.97)'; rr(g, x, y, w, h, 18); g.fill();
  g.strokeStyle = accent; g.lineWidth = 2.4; rr(g, x, y, w, h, 18); g.stroke();
  text(g, title, cx, y + 50, 34, '#ffffff', 'center', 900);
  lines.forEach((l, i) => text(g, l, cx, y + 98 + i * 33, 16.5, '#cfe8fa', 'center', 600));
}

function drawMenu(g, G) {
  g.fillStyle = 'rgba(6,16,30,0.78)'; g.fillRect(0, 0, 1280, 720);
  text(g, 'FROSTLINE', 640, 108, 76, '#ffffff', 'center', 900);
  text(g, 'Every brush trail is both your road and theirs.', 640, 158, 24, '#ffcf3f', 'center', 800);
  text(g, 'Sweep a lane into the house — then defend it, because the other skip can ride it too.',
       640, 190, 16.5, '#cfe8fa', 'center', 600);
  G.menuOptions.forEach((m, i) => {
    const x = 190 + i * 310, y = 238, w = 286, h = 252;
    const sel = i === G.menuIndex;
    g.fillStyle = sel ? 'rgba(20,54,88,0.98)' : 'rgba(10,28,48,0.94)';
    rr(g, x, y, w, h, 16); g.fill();
    g.strokeStyle = sel ? '#ffcf3f' : 'rgba(127,196,238,0.45)';
    g.lineWidth = sel ? 3.4 : 1.8; rr(g, x, y, w, h, 16); g.stroke();
    text(g, `MATCH ${m.index + 1} / ${MATCH_COUNT}`, x + w / 2, y + 30, 12.5, '#7fa8c8', 'center', 800);
    text(g, m.format.name, x + w / 2, y + 62, 24, '#ffffff', 'center', 900);
    text(g, `${m.format.ends} ends · ${m.format.stones} stones`, x + w / 2, y + 90, 14, '#9fd0f2', 'center', 600);
    text(g, m.ice.name, x + w / 2, y + 126, 17, '#ffcf3f', 'center', 800);
    wrapText(g, m.ice.note, x + w / 2, y + 150, w - 36, 13.5, '#cfe8fa');
    text(g, `vs ${m.skip.name}`, x + w / 2, y + 196, 17, '#ffffff', 'center', 800);
    text(g, m.skip.tag, x + w / 2, y + 218, 13.5, '#9fd0f2', 'center', 600);
    if (sel) text(g, '▶ CLICK / ENTER', x + w / 2, y + h - 16, 13, '#ffcf3f', 'center', 900);
  });
  text(g, 'Left / Right choose match · ENTER play · drag to throw · hold mouse & wiggle to sweep and steer',
       640, 526, 16, '#e8f4fc', 'center', 700);
  text(g, `12 ice conditions × 8 AI skips × 6 formats = ${MATCH_COUNT} generated matches, every one auto-validated`,
       640, 554, 15, '#ffcf3f', 'center', 800);
  text(g, 'Real curling bones: 8 stones, hammer, free guard zone, takeouts, freezes, blank ends.',
       640, 582, 14, '#9fd0f2', 'center', 600);
}
function wrapText(g, s, x, y, maxW, size, colour) {
  g.font = `600 ${size}px "Segoe UI",system-ui,sans-serif`;
  const words = s.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (g.measureText(line + w).width > maxW) {
      text(g, line.trim(), x, yy, size, colour, 'center', 600); yy += size + 5; line = '';
    }
    line += w + ' ';
  }
  if (line.trim()) text(g, line.trim(), x, yy, size, colour, 'center', 600);
}

export function draw(g, G) {
  g.fillStyle = '#0a1626'; g.fillRect(0, 0, 1280, 720);
  drawSheet(g, G);
  drawLanes(g, G);
  // Counting-stone measure lines during scoring
  if (G.phase === 'endScore' || G.phase === 'matchOver') {
    for (const s of G.stones) {
      if (s.removed || !G.countingIds.has(s.id)) continue;
      g.strokeStyle = 'rgba(255,207,63,0.85)'; g.lineWidth = 2.4; g.setLineDash([6, 5]);
      g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(SHEET.houseX, SHEET.centreY); g.stroke();
      g.setLineDash([]);
      text(g, `${(distToButton(s) / 28).toFixed(1)} ft`,
           (s.x + SHEET.houseX) / 2, (s.y + SHEET.centreY) / 2 - 12, 12, '#7a5a10', 'center', 800);
    }
  }
  const sorted = G.stones.filter(s => !s.removed).sort((a, b) => a.y - b.y);
  for (const s of sorted) {
    if (G.phase === 'aim' && s === G.activeStone) continue;
    drawStone(g, s, G.countingIds.has(s.id));
  }
  drawSweepers(g, G);
  // Brush cursor while the player's stone slides
  if (G.phase === 'sliding' && G.turnTeam === 0 && G.mouse.inside) {
    const { x, y } = G.mouse;
    // A readable broom: diagonal handle, wide golden head, bristles.
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(15,40,65,0.35)'; g.lineWidth = 6.5;
    g.beginPath(); g.moveTo(x + 22, y - 38); g.lineTo(x + 3, y + 3); g.stroke();
    g.strokeStyle = G.brush.active ? '#8a5a1e' : '#6e4f28'; g.lineWidth = 4.6;
    g.beginPath(); g.moveTo(x + 20, y - 40); g.lineTo(x + 1, y + 1); g.stroke();
    g.strokeStyle = '#f2c14e'; g.lineWidth = 9;
    g.beginPath(); g.moveTo(x - 21, y + 4); g.lineTo(x + 21, y + 4); g.stroke();
    g.strokeStyle = 'rgba(122,84,20,0.9)'; g.lineWidth = 1.7;
    for (let i = -4; i <= 4; i++) {
      g.beginPath(); g.moveTo(x + i * 5, y + 7); g.lineTo(x + i * 5, y + 13); g.stroke();
    }
    if (!G.brush.active) {
      g.fillStyle = 'rgba(9,24,42,0.85)'; rr(g, x - 86, y + 18, 172, 24, 8); g.fill();
      text(g, 'hold + wiggle to sweep', x, y + 31, 12.5, '#ffcf3f', 'center', 800);
    }
  }
  if (G.activeStone && G.activeStone.moving && G.activeStone.onLane > 0.45) {
    text(g, 'ON THE FROST LANE — riding the road!', 746, 668, 19, '#ffcf3f', 'center', 900);
  }
  drawPanel(g, G);
  drawAim(g, G);
  banner(g, G);
  if (G.phase === 'menu') drawMenu(g, G);
  if (G.phase === 'endScore') {
    overlayCard(g, G.endTitle, G.endLines);
  }
  if (G.phase === 'matchOver') {
    overlayCard(g, G.endTitle, [...G.endLines, '', 'ENTER / click: back to match menu · N: next match']);
  }
}
