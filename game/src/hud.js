// hud.js — sewn-badge HUD: position, lap counter, item slot, minimap, speed,
// drift charge, countdown, title and results. Centre of the screen stays clear.
import { W, H, PALETTE, ITEMS, TOTAL_LAPS, KMH, clamp, fmtTime, ordinal } from './config.js';
import { standings, lapOf } from './state.js';
import { driftTier } from './physics.js';

export const START_BUTTON = { x: W / 2 - 170, y: 560, w: 340, h: 76 };
export const ITEM_SLOT = { x: 26, y: H - 140, w: 112, h: 112 };

function badge(ctx, x, y, w, h, r = 16) {
  ctx.fillStyle = 'rgba(42,30,46,0.82)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = PALETTE.zipper; ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 6]);
  ctx.beginPath(); ctx.roundRect(x + 4, y + 4, w - 8, h - 8, r - 4); ctx.stroke();
  ctx.setLineDash([]);
}
function text(ctx, str, x, y, size, colour = PALETTE.cream, align = 'center', weight = 900) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 9);
  ctx.strokeStyle = 'rgba(42,30,46,0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(str, x, y);
}

export function drawHUD(state, ctx) {
  const p = state.player;
  // Position badge, top-left.
  badge(ctx, 24, 22, 168, 92);
  text(ctx, ordinal(state.position), 80, 62, state.position >= 10 ? 48 : 58);
  text(ctx, '/ 12', 152, 74, 26, '#ffd9a0');
  drawStandingsTower(state, ctx);
  // Lap counter + race time, top-right.
  badge(ctx, W - 216, 22, 192, 92);
  text(ctx, `LAP ${lapOf(state, state.racers[0].progress)}/${TOTAL_LAPS}`, W - 120, 52, 38);
  text(ctx, fmtTime(state.raceTime), W - 120, 90, 25, '#ffd9a0', 'center', 700);

  drawMinimap(state, ctx);
  drawItemSlot(state, ctx);
  // Speedometer bottom-right.
  const kmh = Math.round(p.speed * KMH);
  badge(ctx, W - 196, H - 122, 170, 96);
  text(ctx, String(kmh), W - 128, H - 82, 54);
  text(ctx, 'km/h', W - 58, H - 62, 20, '#ffd9a0', 'left', 700);
  if (p.boostTime > 0) text(ctx, 'BOOST!', W - 111, H - 38, 19, PALETTE.pink);
  else if (p.onRivalSeam) text(ctx, 'SEAM RIDE +SPEED!', W - 111, H - 38, 17, '#55f6ff');

  // Drift charge bar bottom-centre.
  if (p.drifting || p.driftCharge > 0) {
    const tier = driftTier(p.driftCharge);
    const frac = clamp(p.driftCharge / 2.0, 0, 1);
    badge(ctx, W / 2 - 150, H - 64, 300, 42, 12);
    ctx.fillStyle = 'rgba(255,241,214,0.18)';
    ctx.beginPath(); ctx.roundRect(W / 2 - 138, H - 52, 276, 18, 9); ctx.fill();
    ctx.fillStyle = tier ? tier.colour : '#fff1d6';
    if (frac > 0) { ctx.beginPath(); ctx.roundRect(W / 2 - 138, H - 52, 276 * frac, 18, 9); ctx.fill(); }
    text(ctx, tier ? `${tier.name} STITCH — RELEASE SPACE!` : 'DRIFTING…', W / 2, H - 82, 20, tier ? tier.colour : PALETTE.cream);
  } else if (state.phase === 'race' && state.raceTime < 9) {
    text(ctx, 'W drive · A/D steer · SPACE drift-boost · E / Click item · Q mirror', W / 2, H - 26, 17, 'rgba(255,241,214,0.92)', 'center', 700);
  }

  // Banner (lap / boost / final lap).
  if (state.banner && state.time < state.banner.until && (state.phase === 'race' || state.phase === 'finished')) {
    const a = clamp((state.banner.until - state.time) / 0.4, 0, 1);
    ctx.globalAlpha = a;
    text(ctx, state.banner.text, W / 2, 150, 48, PALETTE.cream);
    if (state.banner.sub) text(ctx, state.banner.sub, W / 2, 190, 22, '#ffe3c2', 'center', 700);
    ctx.globalAlpha = 1;
  }
  // Countdown.
  if (state.phase === 'countdown') {
    const n = Math.ceil(state.countdown);
    const frac = state.countdown - Math.floor(state.countdown);
    const scale = 1 + (1 - frac) * 0.25;
    ctx.save();
    ctx.translate(W / 2, 312); ctx.scale(scale, scale);
    text(ctx, String(clamp(n, 1, 3)), 0, 0, 128, PALETTE.zipper);
    ctx.restore();
    text(ctx, 'Hold W to accelerate · A/D to steer', W / 2, 398, 23, PALETTE.cream, 'center', 700);
  }
  if (state.mirror) drawMirror(state, ctx);
}

// Live standings tower: all 12 racers, player row lit gold, gap to leader.
function drawStandingsTower(state, ctx) {
  const bx = 24, by = 126, bw = 168, rowH = 27, bh = 12 * rowH + 34;
  badge(ctx, bx, by, bw, bh, 14);
  text(ctx, 'STANDINGS', bx + bw / 2, by + 17, 15, '#ffd9a0');
  const board = standings(state);
  const leader = board[0].progress;
  board.forEach((r, i) => {
    const y = by + 34 + i * rowH + rowH / 2;
    if (r.isPlayer) {
      ctx.fillStyle = 'rgba(255,210,63,0.30)';
      ctx.beginPath(); ctx.roundRect(bx + 6, y - rowH / 2 + 1, bw - 12, rowH - 2, 7); ctx.fill();
    }
    text(ctx, String(i + 1), bx + 24, y, 16, PALETTE.zipper, 'right', 900);
    ctx.fillStyle = r.def.kart;
    ctx.beginPath(); ctx.arc(bx + 42, y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.cream; ctx.lineWidth = 1.5; ctx.stroke();
    const label = r.isPlayer ? 'YOU · Pip' : r.def.name;
    text(ctx, label, bx + 56, y, 15.5, PALETTE.cream, 'left', 800);
    if (i > 0 && r.finishedAt === null && state.phase !== 'countdown') {
      const gap = (leader - r.progress) / 12000;
      if (gap > 0.05 && gap < 99) text(ctx, `+${gap.toFixed(1)}`, bx + bw - 10, y, 13, '#ffd9a0', 'right', 700);
    }
  });
}

function drawMinimap(state, ctx) {
  const bx = W - 196, by = 132, bw = 170, bh = 138;
  badge(ctx, bx, by, bw, bh, 14);
  const pts = state.track.minimap;
  const px = (p) => bx + 16 + p.nx * (bw - 32);
  const py = (p) => by + 14 + p.ny * (bh - 28);
  ctx.strokeStyle = 'rgba(20,12,26,0.9)'; ctx.lineWidth = 11; ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(px(p), py(p)) : ctx.lineTo(px(p), py(p))));
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = PALETTE.cream; ctx.lineWidth = 5; ctx.lineJoin = 'round';
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo(px(p), py(p)) : ctx.lineTo(px(p), py(p))));
  ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
  // Checkered finish marker at the first point.
  const f = pts[0];
  for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
    ctx.fillStyle = (r + c) % 2 ? '#17101c' : '#fff';
    ctx.fillRect(px(f) - 7 + c * 7, py(f) - 7 + r * 7, 7, 7);
  }
  for (const r of state.racers) {
    const frac = ((r.progress % state.track.trackLength) + state.track.trackLength) % state.track.trackLength / state.track.trackLength;
    const p = pts[Math.floor(frac * pts.length) % pts.length];
    ctx.fillStyle = r.isPlayer ? '#ffd23f' : r.def.kart;
    ctx.strokeStyle = '#2a1e2e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px(p), py(p), r.isPlayer ? 7 : 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
}

function drawItemSlot(state, ctx) {
  const p = state.player;
  const { x, y, w, h } = ITEM_SLOT;
  badge(ctx, x, y, w, h, 18);
  text(ctx, 'ITEM', x + w / 2, y + 18, 16, '#ffd9a0');
  if (p.itemRoulette > 0) {
    const names = Object.values(ITEMS);
    const pick = names[Math.floor(state.time * 14) % names.length];
    text(ctx, pick.icon, x + w / 2, y + 58, 46);
    text(ctx, 'rolling…', x + w / 2, y + 94, 15, PALETTE.cream, 'center', 700);
  } else if (p.item) {
    const item = ITEMS[p.item];
    const pulse = 1 + Math.sin(state.time * 6) * 0.06;
    ctx.save(); ctx.translate(x + w / 2, y + 56); ctx.scale(pulse, pulse);
    text(ctx, item.icon, 0, 0, 48);
    ctx.restore();
    text(ctx, item.label, x + w / 2, y + 94, 14.5, item.colour, 'center', 800);
  } else {
    text(ctx, '🧵', x + w / 2, y + 56, 40, 'rgba(255,241,214,0.35)');
    text(ctx, 'grab a spool!', x + w / 2, y + 94, 14.5, 'rgba(255,241,214,0.75)', 'center', 700);
  }
  if (p.patchTime > 0) text(ctx, `⭐ PATCH STAR ${p.patchTime.toFixed(0)}s`, x + w / 2, y - 16, 19, '#ffe45e');
  else if (p.shield > 0) text(ctx, `🛡 ${p.shield.toFixed(0)}s`, x + w / 2, y - 16, 19, '#a0dcff');
}

function drawMirror(state, ctx) {
  const bx = W / 2 - 190, by = 92, bw = 380, bh = 86;
  badge(ctx, bx, by, bw, bh, 14);
  text(ctx, 'REAR VIEW', W / 2, by + 16, 15, '#ffd9a0');
  const me = state.racers[0].progress;
  for (const r of state.racers.slice(1)) {
    const gap = me - r.progress;
    if (gap < 0 || gap > 12000) continue;
    const fx = W / 2 - r.offset * 130;
    const size = clamp(46 - gap / 320, 12, 46);
    ctx.fillStyle = r.def.kart;
    ctx.beginPath(); ctx.roundRect(fx - size / 2, by + bh - 14 - size * 0.72, size, size * 0.72, 6); ctx.fill();
    ctx.fillStyle = r.def.fur;
    ctx.beginPath(); ctx.arc(fx, by + bh - 18 - size * 0.72, size * 0.3, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawTitle(state, ctx) {
  ctx.fillStyle = 'rgba(42,24,44,0.34)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'STITCHSHIFT', W / 2, 150, 104, PALETTE.cream);
  text(ctx, 'A high-speed grand prix across a world made of fabric', W / 2, 216, 27, '#ffe3c2', 'center', 700);
  badge(ctx, W / 2 - 430, 258, 860, 252, 22);
  const lines = [
    '12 hand-stitched racers · 3 laps of Buttonback Ridge · you start 12th',
    'Drift corners with SPACE to charge a Stitch Boost — GOLD, CYAN, then PINK.',
    'Your boost leaves a glowing seam: followers ride it, so boost wisely!',
    'Grab thread spools for 6 items: Bobbin, Button, Pin, Tangleball,',
    'leader-hunting Ripcord and the rainbow Patchwork Star.',
    '',
    'W/↑ drive   S/↓ brake   A/D or ←/→ steer   SPACE drift',
    'E / Click use item   Hold mouse to steer   Q rear view   R restart',
  ];
  lines.forEach((line, i) => text(ctx, line, W / 2, 296 + i * 27, 21, i >= 6 ? '#ffd9a0' : PALETTE.cream, 'center', i >= 6 ? 800 : 650));
  const b = START_BUTTON;
  ctx.fillStyle = PALETTE.coral;
  ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 20); ctx.fill();
  ctx.strokeStyle = PALETTE.cream; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
  ctx.beginPath(); ctx.roundRect(b.x + 6, b.y + 6, b.w - 12, b.h - 12, 15); ctx.stroke(); ctx.setLineDash([]);
  text(ctx, '▶  START RACE', W / 2, b.y + b.h / 2, 36, '#fff');
  text(ctx, 'or press Enter', W / 2, b.y + b.h + 30, 18, 'rgba(255,241,214,0.9)', 'center', 700);
}

export function drawResults(state, ctx) {
  const pos = state.position;
  ctx.fillStyle = 'rgba(42,24,44,0.42)';
  ctx.fillRect(0, 0, W, H);
  const medal = pos === 1 ? '🏆' : pos === 2 ? '🥈' : pos === 3 ? '🥉' : '🧵';
  text(ctx, `${medal} ${ordinal(pos)}!`, W / 2, 128, 92, pos === 1 ? PALETTE.zipper : PALETTE.cream);
  text(ctx, pos === 1 ? 'You crossed the quilt checkers first!' : 'The ridge keeps its secrets… race again?',
    W / 2, 192, 25, '#ffe3c2', 'center', 700);
  badge(ctx, W / 2 - 330, 218, 660, 412, 22);
  standings(state).forEach((r, i) => {
    const y = 246 + i * 32;
    if (r.isPlayer) {
      ctx.fillStyle = 'rgba(255,210,63,0.22)';
      ctx.beginPath(); ctx.roundRect(W / 2 - 310, y - 15, 620, 30, 9); ctx.fill();
    }
    text(ctx, ordinal(i + 1), W / 2 - 268, y, 21, PALETTE.zipper, 'left');
    ctx.fillStyle = r.def.kart;
    ctx.beginPath(); ctx.arc(W / 2 - 196, y, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.cream; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, r.def.name, W / 2 - 172, y, 21, PALETTE.cream, 'left', 800);
    const t = r.finishedAt !== null ? fmtTime(r.finishedAt) : `lap ${lapOf(state, r.progress)}…`;
    text(ctx, t, W / 2 + 292, y, 20, '#ffd9a0', 'right', 700);
  });
  const p = state.player;
  text(ctx, `Your time ${fmtTime(state.racers[0].finishedAt ?? state.raceTime)}   ·   Best lap ${p.bestLap ? fmtTime(p.bestLap) : '--'}`,
    W / 2, 652, 23, PALETTE.cream, 'center', 800);
  text(ctx, 'Press R or click to race again', W / 2, 696, 21, '#ffe3c2', 'center', 700);
}
