// render.js — pseudo-3D road projection and the sunset sewing-table world.
// Segments project far-to-near with crest clipping; karts, pickups, props and
// seams share the same projection so everything sits on the road honestly.
import {
  W, H, SEG_LEN, ROAD_W, CAM_H, CAM_DEPTH, PLAYER_Z, DRAW_SEGMENTS,
  PALETTE, clamp, lerp,
} from './config.js';
import { findSegment, increase, percentRemaining, LANDMARKS } from './track.js';
import { drawKart, drawProp, drawPickup } from './sprites.js';
import { driftTier } from './physics.js';

const KART_WORLD = 560; // world width of a kart sprite

function project(p, cameraX, cameraY, cameraZ) {
  p.camera.x = (p.world.x || 0) - cameraX;
  p.camera.y = (p.world.y || 0) - cameraY;
  p.camera.z = (p.world.z || 0) - cameraZ;
  p.screen.scale = CAM_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(W / 2 + (p.screen.scale * p.camera.x * W) / 2);
  p.screen.y = Math.round(H / 2 - (p.screen.scale * p.camera.y * H) / 2);
  p.screen.w = Math.round((p.screen.scale * ROAD_W * W) / 2);
}
function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}
const expFog = (d) => 1 - Math.exp(-(d * d) * 2.6);

export function render(state, ctx) {
  const { track, player } = state;
  const segments = track.segments;
  const N = segments.length;
  const progress = state.racers[0].progress;
  const position = increase(progress - PLAYER_Z, 0, track.trackLength);
  const playerSegment = findSegment(track, increase(progress, 0, track.trackLength));
  const playerPercent = percentRemaining(progress, SEG_LEN);
  const playerY = lerp(playerSegment.p1.world.y, playerSegment.p2.world.y, playerPercent);
  const baseSegment = findSegment(track, position);
  const basePercent = percentRemaining(position, SEG_LEN);

  drawSky(state, ctx);

  let maxy = H;
  let x = 0;
  let dx = -(baseSegment.curve * basePercent);
  const shakeX = state.shake > 0 ? (state.rng() - 0.5) * state.shake * 26 : 0;
  const shakeY = state.shake > 0 ? (state.rng() - 0.5) * state.shake * 18 : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);

  for (let n = 0; n < DRAW_SEGMENTS; n++) {
    const seg = segments[(baseSegment.index + n) % N];
    seg.looped = seg.index < baseSegment.index;
    seg.fog = expFog(n / DRAW_SEGMENTS);
    seg.clip = maxy;
    seg.visible = false;
    const camZ = position - (seg.looped ? track.trackLength : 0);
    project(seg.p1, player.x * ROAD_W - x, CAM_H + playerY, camZ);
    project(seg.p2, player.x * ROAD_W - x - dx, CAM_H + playerY, camZ);
    x += dx;
    dx += seg.curve;
    if (seg.p1.camera.z <= CAM_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxy) continue;
    seg.visible = true;
    renderSegment(state, ctx, seg);
    maxy = seg.p1.screen.y;
  }

  // Sprites far-to-near so nearer karts paint over farther ones.
  for (let n = DRAW_SEGMENTS - 1; n > 0; n--) {
    const seg = segments[(baseSegment.index + n) % N];
    if (!seg.visible && n > 3) continue;
    drawSegmentSprites(state, ctx, seg);
    drawSegmentActors(state, ctx, seg);
  }
  ctx.restore();

  drawPlayerKart(state, ctx);
  drawParticles(state, ctx);
  if (player.boostTime > 0 || player.speed > 11000) drawSpeedLines(state, ctx);
}

function renderSegment(state, ctx, seg) {
  const { p1, p2 } = seg;
  const band = seg.colour;
  // Patchwork quilt fields either side of the zipper: big fabric patches
  // change colour every dozen segments, offset left vs right.
  const PATCH = ['#c96f4a', '#b85c68', '#d98a4b', '#a85d7a', '#c46a3f', '#b45a4a'];
  const patchL = PATCH[Math.floor(seg.index / 12) % PATCH.length];
  const patchR = PATCH[(Math.floor(seg.index / 12) + 3) % PATCH.length];
  ctx.fillStyle = patchL;
  polygon(ctx, 0, p1.screen.y, p1.screen.x - p1.screen.w * 1.14, p1.screen.y,
    p2.screen.x - p2.screen.w * 1.14, p2.screen.y, 0, p2.screen.y, patchL);
  polygon(ctx, W, p1.screen.y, p1.screen.x + p1.screen.w * 1.14, p1.screen.y,
    p2.screen.x + p2.screen.w * 1.14, p2.screen.y, W, p2.screen.y, patchR);
  ctx.fillStyle = band ? PALETTE.grassA : PALETTE.grassB;
  ctx.fillRect(0, p2.screen.y, W, 0);
  if (band === 0 && p1.screen.y - p2.screen.y > 3) {
    ctx.strokeStyle = 'rgba(255,241,214,0.20)';
    ctx.lineWidth = Math.max(1, p1.screen.w * 0.006);
    ctx.setLineDash([14, 10]);
    ctx.beginPath(); ctx.moveTo(0, p1.screen.y); ctx.lineTo(W, p1.screen.y); ctx.stroke();
    ctx.setLineDash([]);
  }
  const r1 = p1.screen.w * 1.14, r2 = p2.screen.w * 1.14;
  // Brass zipper teeth edges, alternating light/dark like real teeth.
  polygon(ctx, p1.screen.x - r1, p1.screen.y, p1.screen.x - p1.screen.w, p1.screen.y,
    p2.screen.x - p2.screen.w, p2.screen.y, p2.screen.x - r2, p2.screen.y,
    band ? PALETTE.zipper : PALETTE.zipperDark);
  polygon(ctx, p1.screen.x + r1, p1.screen.y, p1.screen.x + p1.screen.w, p1.screen.y,
    p2.screen.x + p2.screen.w, p2.screen.y, p2.screen.x + r2, p2.screen.y,
    band ? PALETTE.zipperDark : PALETTE.zipper);
  // Denim road.
  polygon(ctx, p1.screen.x - p1.screen.w, p1.screen.y, p1.screen.x + p1.screen.w, p1.screen.y,
    p2.screen.x + p2.screen.w, p2.screen.y, p2.screen.x - p2.screen.w, p2.screen.y,
    band ? PALETTE.denimA : PALETTE.denimB);
  // Cream stitch lines down both denim seams.
  for (const side of [-1, 1]) {
    const w1 = p1.screen.w * 0.035, w2 = p2.screen.w * 0.035;
    polygon(ctx,
      p1.screen.x + side * p1.screen.w * 0.93 - w1, p1.screen.y,
      p1.screen.x + side * p1.screen.w * 0.93 + w1, p1.screen.y,
      p2.screen.x + side * p2.screen.w * 0.93 + w2, p2.screen.y,
      p2.screen.x + side * p2.screen.w * 0.93 - w2, p2.screen.y,
      'rgba(255,241,214,0.75)');
  }
  // Lane stitch dashes: two cream seams give speed + racing-line read.
  if (band) {
    for (const side of [-0.36, 0.36]) {
      const w1 = Math.max(1, p1.screen.w * 0.016), w2 = Math.max(1, p2.screen.w * 0.016);
      polygon(ctx, p1.screen.x + side * p1.screen.w - w1, p1.screen.y,
        p1.screen.x + side * p1.screen.w + w1, p1.screen.y,
        p2.screen.x + side * p2.screen.w + w2, p2.screen.y,
        p2.screen.x + side * p2.screen.w - w2, p2.screen.y, 'rgba(255,241,214,0.5)');
    }
  }
  // Centre stitch dashes.
  if (band) {
    const w1 = Math.max(1, p1.screen.w * 0.022), w2 = Math.max(1, p2.screen.w * 0.022);
    polygon(ctx, p1.screen.x - w1, p1.screen.y, p1.screen.x + w1, p1.screen.y,
      p2.screen.x + w2, p2.screen.y, p2.screen.x - w2, p2.screen.y, PALETTE.cream);
  }
  // Glowing boost seam left by a drift.
  if (seg.seam && state.time < seg.seam.until) {
    const fade = clamp((seg.seam.until - state.time) / 3.5, 0.25, 1);
    const o = seg.seam.offset;
    const c1 = p1.screen.x + o * p1.screen.w, c2 = p2.screen.x + o * p2.screen.w;
    const w1 = p1.screen.w * 0.22, w2 = p2.screen.w * 0.22;
    polygon(ctx, c1 - w1, p1.screen.y, c1 + w1, p1.screen.y, c2 + w2, p2.screen.y, c2 - w2, p2.screen.y,
      `rgba(85,246,255,${0.5 * fade})`);
    polygon(ctx, c1 - w1 * 0.4, p1.screen.y, c1 + w1 * 0.4, p1.screen.y, c2 + w2 * 0.4, p2.screen.y, c2 - w2 * 0.4, p2.screen.y,
      `rgba(255,88,173,${0.55 * fade})`);
    // Two bright stitched edges + cross-stitches: reads as a sewn seam,
    // not drift fireworks, even in a still frame.
    for (const e of [-0.2, 0.2]) {
      const ew1 = Math.max(1, p1.screen.w * 0.02), ew2 = Math.max(1, p2.screen.w * 0.02);
      polygon(ctx, c1 + e * p1.screen.w - ew1, p1.screen.y, c1 + e * p1.screen.w + ew1, p1.screen.y,
        c2 + e * p2.screen.w + ew2, p2.screen.y, c2 + e * p2.screen.w - ew2, p2.screen.y,
        `rgba(255,241,214,${0.95 * fade})`);
    }
    if (seg.index % 3 === 0 && p1.screen.y - p2.screen.y > 2) {
      ctx.strokeStyle = `rgba(255,255,255,${0.45 * fade})`;
      ctx.lineWidth = Math.max(1, p1.screen.w * 0.008);
      ctx.beginPath();
      ctx.moveTo(c1 - p1.screen.w * 0.2, p1.screen.y);
      ctx.lineTo(c2 + p2.screen.w * 0.2, p2.screen.y);
      ctx.stroke();
    }
  }
  // Quilt-checker finish line.
  if (seg.index < 2) {
    const cols = 8;
    for (let c = 0; c < cols; c++) {
      if ((c + seg.index) % 2) continue;
      const f1a = -1 + (2 * c) / cols, f1b = -1 + (2 * (c + 1)) / cols;
      polygon(ctx,
        p1.screen.x + f1a * p1.screen.w, p1.screen.y, p1.screen.x + f1b * p1.screen.w, p1.screen.y,
        p2.screen.x + f1b * p2.screen.w, p2.screen.y, p2.screen.x + f1a * p2.screen.w, p2.screen.y,
        '#17101c');
      polygon(ctx,
        p1.screen.x + (-1 + (2 * ((c + 1) % cols)) / cols) * p1.screen.w, p1.screen.y,
        p1.screen.x + (-1 + (2 * ((c + 1) % cols + 1)) / cols) * p1.screen.w, p1.screen.y,
        p2.screen.x + (-1 + (2 * ((c + 1) % cols + 1)) / cols) * p2.screen.w, p2.screen.y,
        p2.screen.x + (-1 + (2 * ((c + 1) % cols)) / cols) * p2.screen.w, p2.screen.y,
        'rgba(255,241,214,0.92)');
    }
  }
  // Painted grid boxes behind the line (four rows of three = 12 karts).
  const N = state.track.segments.length;
  if (seg.index >= N - 10 && seg.index % 2 === 0) {
    for (const o of [-0.66, 0, 0.66]) {
      const c1 = p1.screen.x + o * p1.screen.w, c2 = p2.screen.x + o * p2.screen.w;
      const w1 = p1.screen.w * 0.27, w2 = p2.screen.w * 0.27;
      ctx.strokeStyle = 'rgba(255,241,214,0.85)';
      ctx.lineWidth = Math.max(1.5, p1.screen.w * 0.012);
      ctx.beginPath();
      ctx.moveTo(c1 - w1, p1.screen.y); ctx.lineTo(c1 + w1, p1.screen.y);
      ctx.lineTo(c2 + w2, p2.screen.y); ctx.lineTo(c2 - w2, p2.screen.y);
      ctx.closePath(); ctx.stroke();
    }
  }
  // Warm haze with distance.
  if (seg.fog > 0.02) {
    ctx.fillStyle = `${PALETTE.haze}${(seg.fog * 0.72).toFixed(3)})`;
    ctx.fillRect(0, p2.screen.y, W, p1.screen.y - p2.screen.y);
  }
}

// Screen position of anything at (progress, offset), or null if out of view.
function screenAt(state, progress, offset) {
  const track = state.track;
  const rel = ((progress - state.racers[0].progress) % track.trackLength + track.trackLength) % track.trackLength;
  if (rel > DRAW_SEGMENTS * SEG_LEN || rel < 60) return null;
  const seg = findSegment(track, increase(progress, 0, track.trackLength));
  if (!seg.visible) return null;
  const pct = percentRemaining(progress, SEG_LEN);
  const scale = lerp(seg.p1.screen.scale, seg.p2.screen.scale, pct);
  const x = lerp(seg.p1.screen.x, seg.p2.screen.x, pct) + (scale * offset * ROAD_W * W) / 2;
  const y = lerp(seg.p1.screen.y, seg.p2.screen.y, pct);
  if (y > seg.clip + 30) return null;
  return { x, y, scale, seg };
}

function drawSegmentSprites(state, ctx, seg) {
  for (const sprite of seg.sprites) {
    const scale = seg.p1.screen.scale;
    const x = seg.p1.screen.x + (scale * sprite.offset * ROAD_W * W) / 2;
    const y = seg.p1.screen.y;
    if (y > seg.clip + 40) continue;
    if (sprite.kind === 'needleArch') { drawNeedleArch(ctx, seg); continue; }
    const s = (scale * 1850 * sprite.scale * W) / 2;
    if (s < 4) continue;
    drawProp(ctx, sprite.kind, x, y, s, state.time);
  }
  if (seg.index === LANDMARKS.gantry && state.phase !== 'finished') drawGantry(ctx, seg, state.time);
  for (const pickup of state.phase === 'finished' ? [] : seg.pickups) {
    if (state.time - pickup.takenAt < 4) continue;
    const scale = seg.p1.screen.scale;
    const x = seg.p1.screen.x + (scale * pickup.offset * ROAD_W * W) / 2;
    const s = (scale * 620 * W) / 2;
    if (s < 5 || seg.p1.screen.y > seg.clip + 30) continue;
    drawPickup(ctx, x, seg.p1.screen.y - s * 1.15, s, state.time);
  }
}

function drawSegmentActors(state, ctx, seg) {
  for (const trap of state.traps) {
    if (findSegment(state.track, increase(trap.progress, 0, state.track.trackLength)) !== seg) continue;
    const pos = screenAt(state, trap.progress, trap.offset);
    if (!pos) continue;
    const s = (pos.scale * 700 * W) / 2;
    ctx.fillStyle = '#ff58ad';
    ctx.beginPath(); ctx.ellipse(pos.x, pos.y - s * 0.3, s * 0.5, s * 0.42, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,241,214,0.8)'; ctx.lineWidth = Math.max(1.5, s * 0.05);
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.ellipse(pos.x, pos.y - s * 0.3, s * 0.5, s * 0.2, i * 0.7, 0, Math.PI * 2); ctx.stroke();
    }
  }
  for (const proj of state.projectiles) {
    if (findSegment(state.track, increase(proj.progress, 0, state.track.trackLength)) !== seg) continue;
    const pos = screenAt(state, proj.progress, proj.offset);
    if (!pos) continue;
    const s = (pos.scale * 400 * W) / 2;
    ctx.save(); ctx.translate(pos.x, pos.y - s * 0.5); ctx.rotate(state.time * 14);
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.cream;
    for (const [dx, dy] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) {
      ctx.beginPath(); ctx.arc(dx * s, dy * s, s * 0.07, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  for (const r of state.racers.slice(1)) {
    if (findSegment(state.track, increase(r.progress, 0, state.track.trackLength)) !== seg) continue;
    const pos = screenAt(state, r.progress, r.offset);
    if (!pos) continue;
    const w = (pos.scale * KART_WORLD * W) / 2;
    if (w < 6) continue;
    drawKart(ctx, pos.x, pos.y, w, r.def, {
      steer: r.steerVis, drift: r.driftAngle, spin: r.spin, time: state.time, number: r.id + 1,
    });
    if (r.seamBoost > 0 && w > 40) { // visibly exploiting someone's seam
      ctx.font = `900 ${Math.max(11, w * 0.14)}px system-ui, sans-serif`;
      const label = 'SEAM RIDE +SPEED';
      const tw = ctx.measureText(label).width + 16;
      ctx.fillStyle = 'rgba(10,90,110,0.88)';
      ctx.beginPath(); ctx.roundRect(pos.x - tw / 2, pos.y - w * 1.98, tw, w * 0.24, 8); ctx.fill();
      ctx.fillStyle = '#aef7ff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, pos.x, pos.y - w * 1.98 + w * 0.12);
      ctx.fillStyle = '#55f6ff';
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(pos.x + s * w * 0.44 + (i - 2) * w * 0.05, pos.y - i * w * 0.03, Math.max(1.5, w * 0.025), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (w > 64 && state.phase !== 'countdown') { // name badge: rivals read as characters
      ctx.font = `800 ${Math.max(11, w * 0.13)}px system-ui, sans-serif`;
      const tw = ctx.measureText(r.def.name).width + 14;
      ctx.fillStyle = 'rgba(42,30,46,0.78)';
      ctx.beginPath(); ctx.roundRect(pos.x - tw / 2, pos.y - w * 1.62, tw, w * 0.2, 7); ctx.fill();
      ctx.fillStyle = PALETTE.cream; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(r.def.name, pos.x, pos.y - w * 1.62 + w * 0.1);
    }
  }
}

function drawGantry(ctx, seg, time) {
  const { x, y, w } = seg.p1.screen;
  if (w < 30) return;
  const postH = w * 1.5;
  for (const side of [-1, 1]) {
    const px = x + side * w * 1.28;
    const grad = ctx.createLinearGradient(px - w * 0.06, 0, px + w * 0.06, 0);
    grad.addColorStop(0, '#8a5a1d'); grad.addColorStop(0.5, '#f6b844'); grad.addColorStop(1, '#8a5a1d');
    ctx.fillStyle = grad;
    ctx.fillRect(px - w * 0.055, y - postH, w * 0.11, postH);
    ctx.beginPath(); ctx.arc(px, y - postH, w * 0.1, 0, Math.PI * 2); ctx.fill();
  }
  const bw = w * 2.7, bh = w * 0.42, by = y - postH - bh * 0.4;
  ctx.fillStyle = '#2a1e2e';
  ctx.beginPath(); ctx.roundRect(x - bw / 2, by, bw, bh, bh * 0.3); ctx.fill();
  ctx.strokeStyle = PALETTE.zipper; ctx.lineWidth = Math.max(2, w * 0.02);
  ctx.setLineDash([w * 0.05, w * 0.035]);
  ctx.beginPath(); ctx.roundRect(x - bw / 2 + 5, by + 5, bw - 10, bh - 10, bh * 0.24); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = `900 ${bh * 0.62}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('STITCHSHIFT', x, by + bh / 2);
  // The monumental zipper pull hanging from the arch.
  const sway = Math.sin(time * 1.6) * w * 0.03;
  ctx.strokeStyle = '#c0c8d8'; ctx.lineWidth = Math.max(2, w * 0.025);
  ctx.beginPath(); ctx.moveTo(x + sway, by + bh); ctx.lineTo(x + sway, by + bh + w * 0.34); ctx.stroke();
  ctx.fillStyle = PALETTE.zipper;
  ctx.beginPath(); ctx.roundRect(x + sway - w * 0.09, by + bh + w * 0.3, w * 0.18, w * 0.3, w * 0.06); ctx.fill();
  ctx.fillStyle = '#2a1e2e';
  ctx.beginPath(); ctx.roundRect(x + sway - w * 0.04, by + bh + w * 0.42, w * 0.08, w * 0.13, w * 0.03); ctx.fill();
}

function drawNeedleArch(ctx, seg) {
  const { x, y, w } = seg.p1.screen;
  if (w < 26) return;
  const rx = w * 1.45, ry = w * 1.9;
  const grad = ctx.createLinearGradient(x - rx, 0, x + rx, 0);
  grad.addColorStop(0, '#5a6a7a'); grad.addColorStop(0.5, '#ffffff'); grad.addColorStop(1, '#5a6a7a');
  ctx.strokeStyle = 'rgba(42,30,46,0.55)'; ctx.lineWidth = Math.max(6, w * 0.19);
  ctx.beginPath(); ctx.ellipse(x, y - ry * 0.52, rx, ry * 0.58, 0, Math.PI, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = grad; ctx.lineWidth = Math.max(4, w * 0.13);
  ctx.beginPath(); ctx.ellipse(x, y - ry * 0.52, rx, ry * 0.58, 0, Math.PI, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - rx, y - ry * 0.52); ctx.lineTo(x - rx * 1.04, y);
  ctx.moveTo(x + rx, y - ry * 0.52); ctx.lineTo(x + rx * 1.04, y);
  ctx.stroke();
  // The needle eye itself, punched at the crown of the arch.
  ctx.fillStyle = '#2a1e2e';
  ctx.beginPath(); ctx.ellipse(x, y - ry * 1.1, w * 0.09, w * 0.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f4f7fa'; ctx.lineWidth = Math.max(2, w * 0.03);
  ctx.beginPath(); ctx.ellipse(x, y - ry * 1.1, w * 0.09, w * 0.2, 0, 0, Math.PI * 2); ctx.stroke();
  // Thick crimson yarn threaded through the eye, curling across the sky.
  ctx.strokeStyle = '#d90429'; ctx.lineWidth = Math.max(3, w * 0.07); ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - rx * 1.25, y - ry * 0.92);
  ctx.quadraticCurveTo(x - rx * 0.5, y - ry * 1.3, x, y - ry * 1.1);
  ctx.quadraticCurveTo(x + rx * 0.6, y - ry * 0.86, x + rx * 1.25, y - ry * 1.05);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,180,190,0.8)'; ctx.lineWidth = Math.max(1.5, w * 0.025);
  ctx.beginPath();
  ctx.moveTo(x - rx * 1.25, y - ry * 0.95);
  ctx.quadraticCurveTo(x - rx * 0.5, y - ry * 1.33, x, y - ry * 1.13);
  ctx.stroke();
}

function drawSky(state, ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(0.45, PALETTE.skyMid);
  grad.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // Sun with a stitched ring.
  const sunX = W * 0.72 - (state.skyScroll % 40), sunY = H * 0.3;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 240);
  glow.addColorStop(0, 'rgba(255,243,196,0.95)'); glow.addColorStop(0.35, 'rgba(255,214,150,0.55)'); glow.addColorStop(1, 'rgba(255,214,150,0)');
  ctx.fillStyle = glow; ctx.fillRect(sunX - 260, sunY - 260, 520, 520);
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 58, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,241,214,0.85)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
  ctx.beginPath(); ctx.arc(sunX, sunY, 74, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  // Cotton clouds.
  ctx.fillStyle = 'rgba(255,244,230,0.92)';
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 263 - state.skyScroll * 14) % (W + 360) + W + 360) % (W + 360) - 180;
    const cy = 52 + (i % 3) * 56 + Math.sin(state.time * 0.4 + i) * 4;
    for (const [dx, dy, r] of [[0, 0, 42], [38, 8, 32], [-40, 10, 30], [8, -16, 30]]) {
      ctx.beginPath(); ctx.ellipse(cx + dx, cy + dy, r * 1.5, r * 0.62, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Pincushion balloons.
  for (let i = 0; i < 3; i++) {
    const bx = ((i * 471 + 160 - state.skyScroll * 22) % (W + 300) + W + 300) % (W + 300) - 150;
    const by = 118 + i * 44 + Math.sin(state.time * 0.7 + i * 2) * 9;
    const cols = ['#d6336c', '#2f6fd0', '#e0a100'];
    ctx.fillStyle = cols[i];
    ctx.beginPath(); ctx.ellipse(bx, by, 34, 42, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,241,214,0.8)'; ctx.lineWidth = 2.5; ctx.setLineDash([7, 6]);
    ctx.beginPath(); ctx.ellipse(bx, by, 20, 42, 0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(42,30,46,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(bx - 14, by + 38); ctx.lineTo(bx - 8, by + 66);
    ctx.moveTo(bx + 14, by + 38); ctx.lineTo(bx + 8, by + 66); ctx.stroke();
    ctx.fillStyle = '#8a5a1d'; ctx.fillRect(bx - 11, by + 64, 22, 15);
  }
  // Folded-fabric mountain layers with stitch seams.
  mountainLayer(ctx, state.hillScroll * 30, H * 0.52, 150, '#8e5570', 0.9);
  mountainLayer(ctx, state.hillScroll * 62 + 400, H * 0.58, 110, '#6d4460', 1.3);
}
function mountainLayer(ctx, scroll, baseY, amp, colour, seedMul) {
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.moveTo(0, baseY + 90);
  const peaks = [];
  for (let x = -80; x <= W + 80; x += 80) {
    const wx = x + scroll;
    const y = baseY - Math.abs(Math.sin(wx * 0.004 * seedMul) * amp) - Math.sin(wx * 0.011 * seedMul) * amp * 0.25;
    peaks.push([x, y]);
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, baseY + 90); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,241,214,0.5)'; ctx.lineWidth = 2.5; ctx.setLineDash([9, 7]);
  ctx.beginPath();
  peaks.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y + 14) : ctx.lineTo(x, y + 14)));
  ctx.stroke(); ctx.setLineDash([]);
  // Snow-cotton caps.
  ctx.fillStyle = 'rgba(255,248,238,0.9)';
  for (const [x, y] of peaks) {
    if (y < baseY - amp * 0.92) {
      ctx.beginPath();
      ctx.moveTo(x - 18, y + 20); ctx.lineTo(x, y); ctx.lineTo(x + 18, y + 20);
      ctx.quadraticCurveTo(x, y + 12, x - 18, y + 20); ctx.fill();
    }
  }
}

function drawPlayerKart(state, ctx) {
  const p = state.player;
  const lean = (p.drifting ? p.driftDir * 26 : state.racers[0].steerVis * 14);
  const x = W / 2 + lean;
  const y = H * 0.93;
  const w = 196;
  // Ripcord filament to the rival being stitched toward.
  if (p.ripcord) {
    const target = state.racers[p.ripcord.targetId];
    const pos = screenAt(state, target.progress, target.offset);
    if (pos) {
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 4; ctx.setLineDash([12, 8]);
      ctx.beginPath(); ctx.moveTo(x, y - 150);
      ctx.quadraticCurveTo((x + pos.x) / 2, Math.min(y - 220, pos.y - 60), pos.x, pos.y - 60);
      ctx.stroke(); ctx.setLineDash([]);
    }
  }
  // Boost flames from the exhausts.
  if (p.boostTime > 0 && state.phase === 'race') {
    const tier = p.boostAdd >= 0.3 ? PALETTE.pink : p.boostAdd >= 0.2 ? PALETTE.cyan : PALETTE.zipper;
    for (const side of [-1, 1]) {
      const fx = x + side * w * 0.24, fy = y - w * 0.1;
      const len = 70 + Math.sin(state.time * 40 + side) * 22;
      const grad = ctx.createLinearGradient(fx, fy, fx, fy + len);
      grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.35, tier); grad.addColorStop(1, 'rgba(255,88,173,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(fx - 13, fy); ctx.lineTo(fx + 13, fy); ctx.lineTo(fx, fy + len);
      ctx.closePath(); ctx.fill();
    }
  }
  // Drift sparks at the rear wheels, colour = charge tier.
  if (p.drifting) {
    const tier = driftTier(p.driftCharge);
    const colour = tier ? tier.colour : '#fff1d6';
    for (let i = 0; i < 16; i++) {
      const side = i % 2 ? -1 : 1;
      const sx = x + side * w * 0.44 + (state.rng() - 0.5) * 30;
      const sy = y - 6 - state.rng() * 26;
      ctx.fillStyle = colour;
      ctx.beginPath(); ctx.arc(sx, sy, 2 + state.rng() * 4.5, 0, Math.PI * 2); ctx.fill();
    }
    // Stitched arc showing the charge building.
    ctx.strokeStyle = colour; ctx.lineWidth = 5; ctx.setLineDash([10, 7]);
    ctx.beginPath(); ctx.ellipse(x, y - 60, w * 0.62, w * 0.42, 0, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    ctx.setLineDash([]);
  }
  if (p.onRivalSeam) { // cyan sparks: you are stealing speed off a rival seam
    ctx.fillStyle = '#55f6ff';
    for (let i = 0; i < 14; i++) {
      const side = i % 2 ? -1 : 1;
      ctx.beginPath();
      ctx.arc(x + side * w * 0.46 + (state.rng() - 0.5) * 26, y - 4 - state.rng() * 30, 2 + state.rng() * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Patchwork Star: rainbow ribbon trail + orbiting star sparkles, so the
  // invincibility reads instantly even in a still frame.
  if (p.patchTime > 0 && state.phase === 'race') {
    const rainbow = ['#ff58ad', '#ff8500', '#ffd23f', '#8ac926', '#55f6ff', '#b388eb'];
    rainbow.forEach((colour, i) => {
      ctx.strokeStyle = colour; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.moveTo(x - 66 + i * 26, y - 14);
      ctx.quadraticCurveTo(x - 90 + i * 34, y + 34, x - 130 + i * 46, y + 62);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
    for (let i = 0; i < 8; i++) {
      const a = state.time * 5 + i * Math.PI / 4;
      const sx = x + Math.cos(a) * w * 0.58, sy = y - 74 + Math.sin(a) * 52;
      ctx.fillStyle = '#ffe45e';
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(a);
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const ang = -Math.PI / 2 + k * Math.PI / 5, rad = k % 2 ? 6 : 15;
        k === 0 ? ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad)
          : ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      ctx.closePath(); ctx.fill(); ctx.restore();
    }
  }
  drawKart(ctx, x, y, w, state.racers[0].def, {
    steer: state.racers[0].steerVis,
    drift: state.racers[0].driftAngle,
    spin: p.spin, time: state.time, shield: p.shield > 0, player: true, number: 1,
  });
}

function drawParticles(state, ctx) {
  for (const p of state.particles) {
    ctx.save();
    ctx.translate(p.x, p.y); ctx.rotate(p.rot);
    ctx.globalAlpha = clamp(1 - p.age / p.life, 0, 1);
    ctx.fillStyle = p.colour;
    ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
function drawSpeedLines(state, ctx) {
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const side = i % 2 ? -1 : 1;
    const y = (i * 173 + state.time * 900) % H;
    const x = side < 0 ? 30 + (i * 37) % 130 : W - 30 - (i * 41) % 130;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - side * 46, y + 66); ctx.stroke();
  }
}
export { screenAt };
