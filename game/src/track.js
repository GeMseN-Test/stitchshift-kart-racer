// track.js — Buttonback Ridge: a brass-zipper circuit stitched over felt hills.
// Builds the segment list (curve + elevation per segment), scenery, item rows,
// the minimap outline, and the named landmarks the screenshots lean on.
import { SEG_LEN, RUMBLE, mulberry } from './config.js';

const LENGTH = { none: 0, short: 12, medium: 25, long: 45 };
const CURVE = { none: 0, easy: 2, medium: 4, hard: 6 };
const HILL = { none: 0, low: 6, medium: 12, high: 20 };

function lastY(segments) { return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y; }

function addSegment(segments, curve, y) {
  const n = segments.length;
  segments.push({
    index: n,
    curve,
    p1: { world: { y: lastY(segments), z: n * SEG_LEN }, camera: {}, screen: {} },
    p2: { world: { y, z: (n + 1) * SEG_LEN }, camera: {}, screen: {} },
    sprites: [],
    pickups: [],
    seam: null, // { offset, until, owner } — a glowing stitched boost trail
    colour: Math.floor(n / RUMBLE) % 2,
    fog: 0,
    clip: 0,
    looped: false,
  });
}

function addRoad(segments, enter, hold, leave, curve, y) {
  const startY = lastY(segments);
  const endY = startY + y * SEG_LEN;
  const total = enter + hold + leave;
  for (let n = 0; n < enter; n++) addSegment(segments, curve * (n / enter), startY + (endY - startY) * (n / total));
  for (let n = 0; n < hold; n++) addSegment(segments, curve, startY + (endY - startY) * ((enter + n) / total));
  for (let n = 0; n < leave; n++) addSegment(segments, curve * (1 - n / leave), startY + (endY - startY) * ((enter + hold + n) / total));
}
const straight = (s, n) => addRoad(s, n, n, n, CURVE.none, HILL.none);
const hill = (s, n, h) => addRoad(s, n, n, n, CURVE.none, h);
const curve = (s, n, c, h) => addRoad(s, n, n, n, c, h);
const sCurves = (s) => {
  addRoad(s, LENGTH.medium, LENGTH.medium, LENGTH.medium, -CURVE.easy, HILL.none);
  addRoad(s, LENGTH.medium, LENGTH.medium, LENGTH.medium, CURVE.medium, HILL.medium);
  addRoad(s, LENGTH.medium, LENGTH.medium, LENGTH.medium, CURVE.easy, -HILL.low);
  addRoad(s, LENGTH.medium, LENGTH.medium, LENGTH.medium, -CURVE.easy, HILL.medium);
  addRoad(s, LENGTH.medium, LENGTH.medium, LENGTH.medium, -CURVE.medium, -HILL.medium);
};

export const LANDMARKS = {}; // filled by buildTrack: gantry, scissors, needle, drop

export function buildTrack(seed = 7) {
  const rng = mulberry(seed);
  const segments = [];
  // Golden Zip — long start straight under the zipper-pull gantry.
  straight(segments, LENGTH.long);
  LANDMARKS.gantry = 9;
  curve(segments, LENGTH.medium, CURVE.easy, HILL.low);
  // Scissor Switchbacks.
  sCurves(segments);
  LANDMARKS.scissors = Math.floor(segments.length * 0.62);
  curve(segments, LENGTH.long, CURVE.medium, HILL.high);
  straight(segments, LENGTH.medium);
  // Needle's Eye bridge, then the Cotton Drop downhill.
  LANDMARKS.needle = segments.length + LENGTH.short;
  hill(segments, LENGTH.medium, HILL.high);
  curve(segments, LENGTH.long, -CURVE.medium, -HILL.high);
  LANDMARKS.drop = segments.length;
  sCurves(segments);
  curve(segments, LENGTH.long, CURVE.hard, HILL.none);
  LANDMARKS.scissors = segments.length - 62; // flat hairpin, scissors watch the drift
  straight(segments, LENGTH.short);
  curve(segments, LENGTH.medium, -CURVE.easy, -HILL.low);
  // Final Hem back to the quilt checkers.
  const startY = lastY(segments);
  addRoad(segments, LENGTH.medium, LENGTH.medium, LENGTH.medium, -CURVE.easy, -startY / SEG_LEN);
  straight(segments, LENGTH.short);

  const trackLength = segments.length * SEG_LEN;

  // Scenery: fabric pines, thread spools, buttons, needles, pincushions,
  // bunting poles — denser than before so every frame reads as a festival.
  const kinds = ['pine', 'pine', 'spool', 'button', 'bunting', 'pincushion', 'needle', 'spool', 'bunting'];
  for (let n = 18; n < segments.length; n += 2 + Math.floor(rng() * 3)) {
    const side = rng() < 0.5 ? -1 : 1;
    segments[n].sprites.push({ kind: kinds[Math.floor(rng() * kinds.length)], offset: side * (2.0 + rng() * 2.6), scale: 0.65 + rng() * 0.6 });
    if (rng() < 0.6) segments[n].sprites.push({ kind: kinds[Math.floor(rng() * kinds.length)], offset: -side * (2.1 + rng() * 2.4), scale: 0.65 + rng() * 0.55 });
  }
  // Landmark sprites sit proud of the road so screenshots can find them.
  const put = (seg, kind, offset, scale) => { if (segments[seg]) segments[seg].sprites.push({ kind, offset, scale, landmark: true }); };
  put(LANDMARKS.scissors, 'scissors', -3.7, 1.7);
  put(LANDMARKS.scissors + 10, 'scissors', 3.9, 1.4);
  put(LANDMARKS.needle - 2, 'needleArch', 0, 3.2);
  put(LANDMARKS.drop, 'button', 2.4, 2.2);
  put(16, 'spool', -2.7, 1.15); put(16, 'spool', 2.7, 1.15);
  // Quilted grandstands flank the start/finish straight and the hairpin:
  // a crowd of button heads cheering every lap past the checkers.
  put(6, 'grandstand', -3.6, 1.9); put(6, 'grandstand', 3.6, 1.9);
  put(22, 'grandstand', -3.9, 1.6); put(22, 'grandstand', 3.9, 1.6);
  put(LANDMARKS.scissors + 4, 'grandstand', 4.1, 1.5);
  put(LANDMARKS.needle + 14, 'grandstand', -4.0, 1.5);
  put(3, 'bunting', -2.2, 1.1); put(3, 'bunting', 2.2, 1.1);
  put(12, 'bunting', -2.3, 1.05); put(12, 'bunting', 2.3, 1.05);

  // Six item rows of five glowing spools (Codex layout), respawning in play.
  const rows = [0.013, 0.14, 0.3, 0.46, 0.62, 0.78, 0.92];
  for (const f of rows) {
    const seg = segments[Math.floor(segments.length * f)];
    for (const offset of [-0.8, -0.4, 0, 0.4, 0.8]) seg.pickups.push({ offset, takenAt: -99 });
  }

  // Minimap outline: integrate heading from curvature, then normalise to a box.
  const pts = [];
  let x = 0, y = 0, heading = 0;
  for (const seg of segments) {
    heading += seg.curve * 0.0028;
    x += Math.sin(heading); y -= Math.cos(heading);
    if (seg.index % 4 === 0) pts.push({ x, y, index: seg.index });
  }
  // Close the loop: distribute the integration drift back to the start point.
  const driftX = pts[pts.length - 1].x - pts[0].x, driftY = pts[pts.length - 1].y - pts[0].y;
  pts.forEach((p, i) => { const f = i / (pts.length - 1); p.x -= driftX * f; p.y -= driftY * f; });
  const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  for (const p of pts) { p.nx = (p.x - minX) / Math.max(1, maxX - minX); p.ny = (p.y - minY) / Math.max(1, maxY - minY); }

  return { segments, trackLength, minimap: pts };
}

export function findSegment(track, z) {
  const n = track.segments.length;
  const idx = Math.floor(z / SEG_LEN) % n;
  return track.segments[(idx + n) % n];
}
export function segmentAtProgress(track, progress) {
  const z = ((progress % track.trackLength) + track.trackLength) % track.trackLength;
  return findSegment(track, z);
}
export function increase(start, inc, max) {
  let r = start + inc;
  while (r >= max) r -= max;
  while (r < 0) r += max;
  return r;
}
export function percentRemaining(n, total) { return (n % total) / total; }
