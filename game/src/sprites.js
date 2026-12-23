// sprites.js — every kart and roadside prop is drawn with canvas shapes:
// hand-stitched animals in fabric karts, spools, buttons, needles, scissors.
import { PALETTE } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function ellipse(ctx, x, y, rx, ry, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}
function stitchLine(ctx, x1, y1, x2, y2, colour, width) {
  ctx.strokeStyle = colour; ctx.lineWidth = width;
  ctx.setLineDash([width * 2.4, width * 1.8]);
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.setLineDash([]);
}

// Rear view of one racer. (x, y) is the ground contact point, w the kart width.
export function drawKart(ctx, x, y, w, def, opts = {}) {
  const { steer = 0, drift = 0, spin = 0, time = 0, shield = false, player = false } = opts;
  const u = w / 100; // unit
  ctx.save();
  ctx.translate(x, y);
  // Grounding: soft chassis shadow + tight wheel contact shadows.
  ellipse(ctx, 0, 2 * u, 52 * u, 9 * u, 'rgba(30,16,24,0.38)');
  ellipse(ctx, -38 * u, 1 * u, 13 * u, 4.5 * u, 'rgba(20,10,18,0.5)');
  ellipse(ctx, 38 * u, 1 * u, 13 * u, 4.5 * u, 'rgba(20,10,18,0.5)');
  const spinAngle = spin > 0 ? Math.sin(time * 22) * 0.9 : 0;
  ctx.rotate(drift + spinAngle + steer * 0.04);
  const bounce = Math.sin(time * 18 + x * 0.01) * 0.9 * u;
  ctx.translate(0, bounce);

  // Wheels with stitched tyres and brass hubs.
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#241a26';
    rr(ctx, side * 44 * u - 11 * u, -30 * u, 22 * u, 30 * u, 7 * u); ctx.fill();
    ctx.strokeStyle = PALETTE.cream; ctx.lineWidth = 1.6 * u; ctx.setLineDash([4 * u, 3 * u]);
    rr(ctx, side * 44 * u - 8 * u, -27 * u, 16 * u, 24 * u, 6 * u); ctx.stroke(); ctx.setLineDash([]);
    ellipse(ctx, side * 44 * u, -13 * u, 5.5 * u, 5.5 * u, PALETTE.zipper);
  }
  // Kart body: rounded fabric shell, darker skirt, cream stitch seam.
  const bodyGrad = ctx.createLinearGradient(0, -52 * u, 0, -8 * u);
  bodyGrad.addColorStop(0, def.kart); bodyGrad.addColorStop(1, shade(def.kart, -38));
  ctx.fillStyle = bodyGrad;
  rr(ctx, -46 * u, -50 * u, 92 * u, 42 * u, 16 * u); ctx.fill();
  ctx.fillStyle = shade(def.kart, -55);
  rr(ctx, -46 * u, -22 * u, 92 * u, 14 * u, 7 * u); ctx.fill();
  stitchLine(ctx, -40 * u, -44 * u, 40 * u, -44 * u, PALETTE.cream, 2 * u);
  // Rear wing on brass struts + number roundel.
  ctx.fillStyle = '#8a5a1d';
  ctx.fillRect(-34 * u, -74 * u, 6 * u, 26 * u); ctx.fillRect(28 * u, -74 * u, 6 * u, 26 * u);
  ctx.fillStyle = def.accent;
  rr(ctx, -48 * u, -86 * u, 96 * u, 15 * u, 6 * u); ctx.fill();
  stitchLine(ctx, -44 * u, -78.5 * u, 44 * u, -78.5 * u, 'rgba(42,30,46,0.55)', 1.8 * u);
  ellipse(ctx, 0, -31 * u, 13 * u, 13 * u, PALETTE.cream);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `900 ${17 * u}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(opts.number ?? ''), 0, -30 * u);
  // Exhausts.
  for (const side of [-1, 1]) {
    ellipse(ctx, side * 24 * u, -10 * u, 6 * u, 5 * u, '#5b4a3a');
    ellipse(ctx, side * 24 * u, -10 * u, 3.4 * u, 2.8 * u, '#241a26');
  }

  // Seat back + side pods so the kart reads as a vehicle, not a box.
  ctx.fillStyle = shade(def.kart, -62);
  rr(ctx, -27 * u, -84 * u, 54 * u, 40 * u, 15 * u); ctx.fill();
  stitchLine(ctx, -22 * u, -78 * u, 22 * u, -78 * u, 'rgba(255,241,214,0.65)', 1.8 * u);
  for (const side of [-1, 1]) {
    ctx.fillStyle = shade(def.kart, -18);
    rr(ctx, side * 46 * u - (side > 0 ? 0 : 14 * u), -46 * u, 14 * u, 24 * u, 6 * u); ctx.fill();
  }
  // Driver torso + arms on the wheel.
  ctx.fillStyle = def.fur;
  rr(ctx, -20 * u, -78 * u, 40 * u, 34 * u, 14 * u); ctx.fill();
  ctx.strokeStyle = def.fur; ctx.lineWidth = 11 * u; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-17 * u, -68 * u); ctx.lineTo(-30 * u, -52 * u); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(17 * u, -68 * u); ctx.lineTo(30 * u, -52 * u); ctx.stroke();
  ctx.strokeStyle = '#3a2a33'; ctx.lineWidth = 5 * u;
  ctx.beginPath(); ctx.ellipse(0, -54 * u, 17 * u, 8 * u, 0, 0, Math.PI * 2); ctx.stroke();

  drawHead(ctx, def, u, time, steer);

  // Flowing scarf (player gold, rivals accent) — speed you can see in a still.
  const wave = Math.sin(time * 9 + x * 0.02) * 5 * u;
  ctx.fillStyle = player ? '#ffd23f' : def.accent;
  ctx.beginPath();
  ctx.moveTo(-6 * u, -82 * u);
  ctx.quadraticCurveTo(-26 * u, -72 * u + wave, -44 * u, -52 * u + wave * 1.7);
  ctx.quadraticCurveTo(-28 * u, -58 * u + wave, -8 * u, -70 * u);
  ctx.closePath(); ctx.fill();
  stitchLine(ctx, -10 * u, -76 * u, -40 * u, -55 * u + wave * 1.5, 'rgba(42,30,46,0.45)', 1.6 * u);

  if (shield) {
    ctx.strokeStyle = 'rgba(160,220,255,0.9)'; ctx.lineWidth = 3.5 * u;
    ctx.beginPath(); ctx.ellipse(0, -52 * u, 58 * u, 56 * u, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2 * u;
    ctx.beginPath(); ctx.ellipse(0, -52 * u, 50 * u, 48 * u, 0, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();
  }
  ctx.restore();
}

function drawHead(ctx, def, u, time, steer) {
  const hx = steer * 5 * u, hy = -96 * u;
  const ear = def.fur, inner = def.accent;
  ctx.save(); ctx.translate(hx, hy);
  switch (def.species) {
    case 'rabbit': // long ears, pink inners
      for (const s of [-1, 1]) {
        ctx.save(); ctx.rotate(s * 0.16 + Math.sin(time * 7 + s) * 0.05);
        ellipse(ctx, s * 11 * u, -34 * u, 8 * u, 30 * u, ear);
        ellipse(ctx, s * 11 * u, -32 * u, 4 * u, 21 * u, '#ffb6c9');
        ctx.restore();
      } break;
    case 'frog': // stalk eyes
      for (const s of [-1, 1]) {
        ellipse(ctx, s * 14 * u, -22 * u, 9 * u, 9 * u, ear);
        ellipse(ctx, s * 14 * u, -23 * u, 5 * u, 5 * u, '#fff');
        ellipse(ctx, s * 14 * u, -23 * u, 2.6 * u, 2.6 * u, PALETTE.ink);
      } break;
    case 'bear': // round ears + helmet stripe
      for (const s of [-1, 1]) { ellipse(ctx, s * 19 * u, -18 * u, 10 * u, 10 * u, ear); ellipse(ctx, s * 19 * u, -18 * u, 5 * u, 5 * u, def.belly); }
      break;
    case 'cat': // pointed ears + bow
      for (const s of [-1, 1]) {
        ctx.fillStyle = ear; ctx.beginPath();
        ctx.moveTo(s * 8 * u, -16 * u); ctx.lineTo(s * 22 * u, -34 * u); ctx.lineTo(s * 26 * u, -10 * u);
        ctx.closePath(); ctx.fill();
      }
      ellipse(ctx, 16 * u, -24 * u, 8 * u, 5 * u, '#ff8fab'); ellipse(ctx, 26 * u, -24 * u, 8 * u, 5 * u, '#ff8fab');
      break;
    case 'penguin': // earmuffs
      for (const s of [-1, 1]) ellipse(ctx, s * 23 * u, -6 * u, 9 * u, 12 * u, '#ffb703');
      ctx.strokeStyle = '#ffb703'; ctx.lineWidth = 4 * u;
      ctx.beginPath(); ctx.ellipse(0, -8 * u, 24 * u, 20 * u, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
      break;
    case 'sheep': // wool cloud + red horns
      for (const s of [-1, 1]) {
        ctx.strokeStyle = '#c1272d'; ctx.lineWidth = 6 * u; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(s * 24 * u, -12 * u, 9 * u, s > 0 ? -0.4 : Math.PI - 2.2, s > 0 ? 2.4 : Math.PI + 0.4); ctx.stroke();
      }
      for (let i = 0; i < 7; i++) ellipse(ctx, (-18 + i * 6) * u, (-22 + (i % 2) * 6) * u, 9 * u, 9 * u, '#fffaf0');
      break;
    case 'fox': // pointed ears, white tips; tail drawn by caller side
      for (const s of [-1, 1]) {
        ctx.fillStyle = ear; ctx.beginPath();
        ctx.moveTo(s * 7 * u, -15 * u); ctx.lineTo(s * 20 * u, -36 * u); ctx.lineTo(s * 25 * u, -9 * u);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath();
        ctx.moveTo(s * 16 * u, -27 * u); ctx.lineTo(s * 20 * u, -36 * u); ctx.lineTo(s * 22 * u, -24 * u);
        ctx.closePath(); ctx.fill();
      } break;
    case 'owl': // tall ear tufts + stitched brow band
      for (const s of [-1, 1]) {
        ctx.fillStyle = ear; ctx.beginPath();
        ctx.moveTo(s * 6 * u, -14 * u); ctx.lineTo(s * 18 * u, -40 * u); ctx.lineTo(s * 24 * u, -10 * u);
        ctx.closePath(); ctx.fill();
        ellipse(ctx, s * 17 * u, -30 * u, 3.5 * u, 7 * u, def.accent);
      }
      ctx.fillStyle = def.accent; rr(ctx, -23 * u, -18 * u, 46 * u, 7 * u, 3.5 * u); ctx.fill();
      break;
    case 'hedgehog': // a crown of fabric spikes, no mistaking the silhouette
      ctx.fillStyle = '#4a3421';
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (0.08 + i * 0.105);
        const bx = Math.cos(a) * 22 * u, by = -Math.sin(a) * 20 * u;
        ctx.beginPath();
        ctx.moveTo(bx - 5 * u, by + 6 * u);
        ctx.lineTo(bx + Math.cos(a) * 15 * u, by - Math.sin(a) * 15 * u - 4 * u);
        ctx.lineTo(bx + 5 * u, by + 6 * u);
        ctx.closePath(); ctx.fill();
      }
      break;
    case 'duck': // crest tuft + orange bill peeking past the cheek
      ctx.strokeStyle = ear; ctx.lineWidth = 5 * u; ctx.lineCap = 'round';
      for (const dx of [-7, 0, 7]) {
        ctx.beginPath(); ctx.moveTo(dx * u, -20 * u);
        ctx.quadraticCurveTo(dx * 1.6 * u, -36 * u, (dx * 2.2 + 4) * u, -40 * u); ctx.stroke();
      }
      ellipse(ctx, 25 * u, 2 * u, 9 * u, 5.5 * u, '#ff8500');
      break;
    case 'mouse': // huge round ears, pink inners, long tail
      for (const s of [-1, 1]) {
        ellipse(ctx, s * 21 * u, -20 * u, 13 * u, 13 * u, ear);
        ellipse(ctx, s * 21 * u, -20 * u, 7.5 * u, 7.5 * u, '#ffb6c9');
      }
      ctx.strokeStyle = '#e8a2b8'; ctx.lineWidth = 4.5 * u; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-16 * u, 34 * u);
      ctx.quadraticCurveTo(-44 * u, 38 * u, -52 * u, 16 * u); ctx.stroke();
      break;
    default: // red panda: round ears, cream face mask, goggle strap
      for (const s of [-1, 1]) { ellipse(ctx, s * 20 * u, -17 * u, 10 * u, 10 * u, ear); ellipse(ctx, s * 20 * u, -17 * u, 5.5 * u, 5.5 * u, def.belly); }
  }
  // Head ball + muzzle patch (back of head, so mostly fur + strap).
  ellipse(ctx, 0, 0, 24 * u, 22 * u, def.fur);
  if (def.species === 'panda') {
    // Back of the head: fur + goggle strap only (no face looking at camera).
    ctx.fillStyle = '#5b3a29'; rr(ctx, -24 * u, -13 * u, 48 * u, 8 * u, 4 * u); ctx.fill();
    ctx.fillStyle = PALETTE.zipper; rr(ctx, -5 * u, -14 * u, 10 * u, 10 * u, 3 * u); ctx.fill();
    stitchLine(ctx, -16 * u, 6 * u, 16 * u, 6 * u, 'rgba(255,241,214,0.55)', 1.8 * u);
    // Striped tail curling beside the seat.
    ctx.strokeStyle = def.fur; ctx.lineWidth = 7 * u; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(18 * u, 32 * u); ctx.quadraticCurveTo(38 * u, 30 * u, 42 * u, 14 * u); ctx.stroke();
    ctx.strokeStyle = def.belly; ctx.lineWidth = 7 * u; ctx.setLineDash([3.5 * u, 6 * u]);
    ctx.beginPath(); ctx.moveTo(18 * u, 32 * u); ctx.quadraticCurveTo(38 * u, 30 * u, 42 * u, 14 * u); ctx.stroke();
    ctx.setLineDash([]);
  }
  if (def.species === 'fox') {
    ctx.strokeStyle = def.fur; ctx.lineWidth = 15 * u; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-18 * u, 36 * u); ctx.quadraticCurveTo(-48 * u, 34 * u, -54 * u, 8 * u); ctx.stroke();
    ellipse(ctx, -54 * u, 6 * u, 9 * u, 11 * u, '#fff');
  }
  if (def.species === 'penguin') stitchLine(ctx, -13 * u, 8 * u, 13 * u, 8 * u, 'rgba(255,241,214,0.6)', 2 * u);
  if (def.species === 'bear') { ctx.fillStyle = '#e0a100'; rr(ctx, -24 * u, -20 * u, 48 * u, 10 * u, 5 * u); ctx.fill(); }
  void inner;
  ctx.restore();
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amt));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amt));
  return `rgb(${r},${g},${b})`;
}

// Roadside props. (x, y) ground point, s = pixel height scale.
export function drawProp(ctx, kind, x, y, s, time = 0) {
  ctx.save(); ctx.translate(x, y);
  ellipse(ctx, 0, 0, s * 0.34, s * 0.07, 'rgba(30,16,24,0.30)');
  if (kind === 'pine') { // folded-fabric pine
    ctx.fillStyle = '#6b4226'; ctx.fillRect(-s * 0.045, -s * 0.22, s * 0.09, s * 0.22);
    const greens = ['#2e7d5b', '#35936a', '#3fae7c'];
    for (let i = 0; i < 3; i++) {
      const wdt = s * (0.62 - i * 0.15), top = -s * (0.34 + i * 0.3);
      ctx.fillStyle = greens[i];
      ctx.beginPath(); ctx.moveTo(-wdt / 2, top + s * 0.42); ctx.lineTo(0, top); ctx.lineTo(wdt / 2, top + s * 0.42); ctx.closePath(); ctx.fill();
      stitchLine(ctx, -wdt / 2 + 4, top + s * 0.4, wdt / 2 - 4, top + s * 0.4, 'rgba(255,241,214,0.7)', Math.max(1.5, s * 0.016));
    }
  } else if (kind === 'spool') { // giant thread spool
    ctx.fillStyle = '#c98d4b';
    rr(ctx, -s * 0.3, -s * 1.02, s * 0.6, s * 0.14, s * 0.05); ctx.fill();
    rr(ctx, -s * 0.3, -s * 0.14, s * 0.6, s * 0.14, s * 0.05); ctx.fill();
    const cols = ['#ef625b', '#55b6e8', '#ffd23f', '#b388eb'];
    ctx.fillStyle = cols[Math.abs(Math.round(x)) % cols.length];
    rr(ctx, -s * 0.24, -s * 0.9, s * 0.48, s * 0.78, s * 0.06); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = Math.max(1.5, s * 0.02);
    for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-s * 0.24, -s * (0.9 - i * 0.13)); ctx.lineTo(s * 0.24, -s * (0.86 - i * 0.13)); ctx.stroke(); }
  } else if (kind === 'button') { // brass button half-buried in felt
    ellipse(ctx, 0, -s * 0.34, s * 0.42, s * 0.4, '#c1272d');
    ellipse(ctx, 0, -s * 0.37, s * 0.36, s * 0.34, '#e63946');
    for (const [dx, dy] of [[-0.13, -0.47], [0.13, -0.47], [-0.13, -0.24], [0.13, -0.24]])
      ellipse(ctx, dx * s, dy * s, s * 0.045, s * 0.045, '#7a1620');
    stitchLine(ctx, -s * 0.13, -s * 0.47, s * 0.13, -s * 0.24, PALETTE.cream, Math.max(2, s * 0.03));
    stitchLine(ctx, s * 0.13, -s * 0.47, -s * 0.13, -s * 0.24, PALETTE.cream, Math.max(2, s * 0.03));
  } else if (kind === 'needle') { // needle stuck in the ground, thread through eye
    ctx.save(); ctx.rotate(0.24);
    const grad = ctx.createLinearGradient(-s * 0.05, 0, s * 0.05, 0);
    grad.addColorStop(0, '#8d99ae'); grad.addColorStop(0.5, '#edf2f4'); grad.addColorStop(1, '#8d99ae');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-s * 0.05, 0); ctx.lineTo(-s * 0.035, -s * 1.5); ctx.quadraticCurveTo(0, -s * 1.72, s * 0.035, -s * 1.5);
    ctx.lineTo(s * 0.05, 0); ctx.closePath(); ctx.fill();
    ellipse(ctx, 0, -s * 1.42, s * 0.02, s * 0.09, '#5a6a7a');
    ctx.restore();
    ctx.strokeStyle = '#ef625b'; ctx.lineWidth = Math.max(2, s * 0.025);
    ctx.beginPath(); ctx.moveTo(s * 0.3, -s * 1.62);
    ctx.quadraticCurveTo(s * 0.75, -s * (1.2 + Math.sin(time * 2) * 0.05), s * 0.55, -s * 0.4); ctx.stroke();
  } else if (kind === 'pincushion') {
    ellipse(ctx, 0, -s * 0.2, s * 0.46, s * 0.34, '#d6336c');
    ellipse(ctx, 0, -s * 0.3, s * 0.38, s * 0.26, '#e75480');
    const heads = ['#ffd23f', '#55f6ff', '#ff58ad', '#8ac926'];
    heads.forEach((c, i) => {
      const px = (-0.24 + i * 0.16) * s, py = -s * (0.62 + (i % 2) * 0.14);
      ctx.strokeStyle = '#dfe6ee'; ctx.lineWidth = Math.max(2, s * 0.022);
      ctx.beginPath(); ctx.moveTo(px * 0.6, -s * 0.34); ctx.lineTo(px, py); ctx.stroke();
      ellipse(ctx, px, py, s * 0.06, s * 0.06, c);
    });
  } else if (kind === 'grandstand') { // quilted grandstand, crowd of button heads
    const rows = 4, cols = 9;
    ctx.fillStyle = '#5b3a5e';
    ctx.beginPath();
    ctx.moveTo(-s * 0.95, 0); ctx.lineTo(-s * 0.78, -s * 0.92);
    ctx.lineTo(s * 0.78, -s * 0.92); ctx.lineTo(s * 0.95, 0);
    ctx.closePath(); ctx.fill();
    const crowd = ['#ffd23f', '#55f6ff', '#ff58ad', '#8ac926', '#fff1d6', '#ff8500', '#b388eb'];
    for (let r = 0; r < rows; r++) {
      const y = -s * (0.18 + r * 0.19), half = s * (0.86 - r * 0.045);
      ctx.fillStyle = r % 2 ? '#6d4460' : '#7a4a6e';
      ctx.fillRect(-half, y - s * 0.07, half * 2, s * 0.15);
      for (let c = 0; c < cols; c++) {
        const cx = -half + (c + 0.5) * (half * 2 / cols);
        const bounce = Math.sin(time * 5 + r * 1.7 + c * 0.9) * s * 0.018;
        ellipse(ctx, cx, y - s * 0.045 + bounce, s * 0.052, s * 0.058, crowd[(r * cols + c) % crowd.length]);
      }
    }
    // Striped awning + bunting across the top.
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 ? '#fff1d6' : '#d6336c';
      ctx.beginPath();
      ctx.moveTo(-s * 0.84 + i * s * 0.21, -s * 0.92);
      ctx.lineTo(-s * 0.84 + (i + 1) * s * 0.21, -s * 0.92);
      ctx.lineTo(-s * 0.8 + (i + 1) * s * 0.2, -s * 1.12);
      ctx.lineTo(-s * 0.8 + i * s * 0.2, -s * 1.12);
      ctx.closePath(); ctx.fill();
    }
    stitchLine(ctx, -s * 0.84, -s * 0.92, s * 0.84, -s * 0.92, PALETTE.cream, Math.max(2, s * 0.02));
  } else if (kind === 'bunting') { // festival flag pole, triangle pennants
    ctx.fillStyle = '#8a5a1d'; ctx.fillRect(-s * 0.03, -s * 1.5, s * 0.06, s * 1.5);
    ellipse(ctx, 0, -s * 1.54, s * 0.07, s * 0.07, PALETTE.zipper);
    const flags = ['#ff58ad', '#55f6ff', '#ffd23f', '#8ac926', '#ff8500'];
    for (let i = 0; i < 5; i++) {
      const fy = -s * (1.44 - i * 0.2), sway = Math.sin(time * 3.2 + i) * s * 0.03;
      ctx.fillStyle = flags[i];
      ctx.beginPath();
      ctx.moveTo(0, fy); ctx.lineTo(s * 0.42 + sway, fy + s * 0.09); ctx.lineTo(0, fy + s * 0.18);
      ctx.closePath(); ctx.fill();
    }
  } else if (kind === 'scissors') { // monumental dressmaker scissors
    ctx.save(); ctx.rotate(-0.1);
    for (const dir of [-1, 1]) {
      ctx.save(); ctx.rotate(dir * 0.34);
      const grad = ctx.createLinearGradient(0, -s * 1.9, 0, 0);
      grad.addColorStop(0, '#f1fa8c'); grad.addColorStop(0.25, '#dfe6ee'); grad.addColorStop(1, '#93a5bb');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-s * 0.07, -s * 0.55); ctx.lineTo(0, -s * 1.95); ctx.lineTo(s * 0.1, -s * 0.55);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e63946'; ctx.lineWidth = s * 0.09;
      ctx.beginPath(); ctx.ellipse(dir * s * 0.12, -s * 0.22, s * 0.17, s * 0.26, dir * 0.3, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    ellipse(ctx, 0, -s * 0.58, s * 0.07, s * 0.07, PALETTE.zipper);
    ctx.restore();
  }
  ctx.restore();
}

// Floating item spool pickup: glowing, bobbing, impossible to miss.
export function drawPickup(ctx, x, y, s, time) {
  const bob = Math.sin(time * 3.4 + x * 0.05) * s * 0.12;
  ctx.save(); ctx.translate(x, y + bob);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, s * 1.15);
  glow.addColorStop(0, 'rgba(85,246,255,0.55)'); glow.addColorStop(1, 'rgba(85,246,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, s * 1.15, 0, Math.PI * 2); ctx.fill();
  ctx.rotate(Math.sin(time * 2.2 + x) * 0.14);
  ctx.fillStyle = '#c98d4b';
  rr(ctx, -s * 0.42, -s * 0.62, s * 0.84, s * 0.2, s * 0.07); ctx.fill();
  rr(ctx, -s * 0.42, s * 0.42, s * 0.84, s * 0.2, s * 0.07); ctx.fill();
  ctx.fillStyle = '#55b6e8';
  rr(ctx, -s * 0.34, -s * 0.44, s * 0.68, s * 0.88, s * 0.08); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = Math.max(1.5, s * 0.05);
  for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(-s * 0.34, i * s * 0.18); ctx.lineTo(s * 0.34, i * s * 0.18 + s * 0.07); ctx.stroke(); }
  // Brass star badge instead of a placeholder '?': a real spool pickup.
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? s * 0.16 : s * 0.34;
    const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(122,84,20,0.8)'; ctx.lineWidth = Math.max(1.5, s * 0.04); ctx.stroke();
  ctx.restore();
}
