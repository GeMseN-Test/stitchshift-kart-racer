// sim.mjs — headless proof the race works: an autopilot drives the player
// kart (steer to the racing line, drift the hard corners, fire items) while
// the real physics/AI/items run. Asserts laps, items, drift boost and finish.
import { createRace, standings } from '../game/src/state.js';
import { updateRace, driftTier } from '../game/src/physics.js';
import { useItem } from '../game/src/items.js';
import { segmentAtProgress } from '../game/src/track.js';
import { TOTAL_LAPS, clamp, RACERS, itemOdds } from '../game/src/config.js';

// Roster + item-odds sanity for the 12-kart / 6-item field.
{
  const oddsOk = [1, 3, 4, 8, 9, 12].every(pos =>
    itemOdds(pos).reduce((sum, [, pct]) => sum + pct, 0) === 100);
  console.log(`roster=${RACERS.length} oddsSum100=${oddsOk}`);
  if (RACERS.length !== 12 || !oddsOk) { console.log('FAIL roster/odds'); process.exit(1); }
  console.log('PASS roster 12 + odds sum 100');
}

// Beginner opening: hold W, no steering, for 9 seconds. Bumps may slow the
// kart but must not push it off-road (|x| <= 1) on the opening straight.
{
  const s = createRace(7);
  s.phase = 'countdown'; s.countdown = 0.01;
  const ev = [];
  let maxAbsX = 0, bumps = 0;
  for (let tick = 0; tick < 60 * 9; tick++) {
    const before = ev.length;
    updateRace(s, 1 / 60, { steer: 0, up: true, down: false, drift: false }, ev);
    bumps += ev.slice(before).filter(e => e.type === 'bump').length;
    maxAbsX = Math.max(maxAbsX, Math.abs(s.player.x));
  }
  console.log(`opening hold-W: speed=${Math.round(s.player.speed)} maxAbsX=${maxAbsX.toFixed(2)} bumps=${bumps}`);
  if (maxAbsX > 1) { console.log('FAIL opening stays on road'); process.exit(1); }
  console.log('PASS opening stays on road');
}

const state = createRace(7);
state.phase = 'countdown';
state.countdown = 0.01;
const events = [];
let driftBoosts = 0, itemsUsed = 0, pickups = 0, lapsSeen = new Set();
const dt = 1 / 60;
let driftHold = 0;

for (let tick = 0; tick < 60 * 420 && state.phase !== 'finished'; tick++) {
  const me = state.racers[0];
  const seg = segmentAtProgress(state.track, me.progress + 1400);
  let targetLane = clamp(-seg.curve * 0.1, -0.6, 0.6);
  // Overtake like a human: swing around the kart directly ahead.
  for (const r of state.racers.slice(1)) {
    const ahead = r.progress - me.progress;
    if (ahead > 0 && ahead < 2200 && Math.abs(r.offset - state.player.x) < 0.6) {
      targetLane = clamp(r.offset + (state.player.x >= r.offset ? 0.85 : -0.85), -0.85, 0.85);
    }
  }
  let steer = clamp((targetLane - state.player.x) * 2.2, -1, 1);
  // Drift hard corners: hold space while steering into the curve.
  const hardCorner = Math.abs(seg.curve) >= 3.4 && state.player.speed > 7000;
  if (hardCorner && driftHold <= 0) driftHold = 1.5;
  if (driftHold > 0) {
    driftHold -= dt;
    // Drift like a human: lean into the curve but keep the kart on the denim.
    steer = clamp((targetLane - state.player.x) * 2.2, -1, 1);
    if (Math.abs(steer) < 0.35) steer = (seg.curve > 0 ? 1 : -1) * 0.35;
  }
  const input = { steer, up: true, down: false, drift: driftHold > 0 };
  const before = events.length;
  updateRace(state, dt, input, events);
  for (const e of events.slice(before)) {
    if (e.type === 'driftBoost') driftBoosts++;
    if (e.type === 'pickup') pickups++;
    if (e.type === 'lap') lapsSeen.add(e.lap);
  }
  if (state.player.item && state.phase === 'race') {
    const ev = [];
    useItem(state, ev);
    if (ev.length) itemsUsed++;
  }
  if (!isFinite(me.progress) || !isFinite(state.player.speed)) throw new Error('NaN in race state');
}

const me = state.racers[0];
const board = standings(state).map(r => `${r.def.name}:${Math.round(r.progress)}`).join(' ');
console.log(`phase=${state.phase} time=${state.raceTime.toFixed(1)}s position=${state.position}/12`);
console.log(`progress=${Math.round(me.progress)} need=${TOTAL_LAPS * state.track.trackLength} laps=${[...lapsSeen].join(',')}`);
console.log(`pickups=${pickups} itemsUsed=${itemsUsed} driftBoosts=${driftBoosts} bestLap=${me && state.player.bestLap?.toFixed(1)}`);
console.log(board);
// Patchwork Star: touching a rival while starred spins them, not you.
{
  const s = createRace(7);
  s.phase = 'race'; s.raceTime = 30;
  s.player.item = 'patch';
  const ev = [];
  useItem(s, ev);
  const rival = s.racers[1];
  rival.progress = s.racers[0].progress + 200;
  rival.offset = s.player.x; rival.speed = 5000; rival.spin = 0; rival.immune = 0;
  s.player.speed = 9000;
  updateRace(s, 1 / 60, { steer: 0, up: true, down: false, drift: false }, ev);
  const spun = rival.spin > 0 && ev.some(e => e.type === 'patchHit');
  console.log(`patchStar=${s.player.patchTime > 0} rivalSpun=${spun}`);
  if (!spun) { console.log('FAIL patchwork star contact'); process.exit(1); }
  console.log('PASS patchwork star spins rival on contact');
}

const checks = [
  ['race finished', state.phase === 'finished'],
  ['player crossed 3 laps', me.progress >= TOTAL_LAPS * state.track.trackLength],
  ['lap banners fired', lapsSeen.size >= 2],
  ['spools picked up', pickups >= 2],
  ['items used', itemsUsed >= 2],
  ['drift boost fired', driftBoosts >= 1],
  ['drift tiers ordered', driftTier(2.1).name === 'PINK' && driftTier(1.3).name === 'CYAN' && driftTier(0.6).name === 'GOLD' && driftTier(0.2) === null],
  ['all rivals moved', state.racers.slice(1).every(r => r.progress > state.track.trackLength)],
  ['race time sane (75-360s)', state.raceTime > 75 && state.raceTime < 360],
];
let failed = 0;
for (const [name, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); if (!ok) failed++; }
if (failed) process.exit(1);
console.log('ALL PASS');
