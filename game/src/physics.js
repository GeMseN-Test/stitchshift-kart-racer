// physics.js — the player's kart: throttle, steering, centrifugal pull,
// off-road felt drag, Stitch-Boost drifting, seams, bumps and lap timing.
import {
  MAX_SPEED, BOOST_MAX, ACCEL, BRAKE, DECEL, OFFROAD_LIMIT, OFFROAD_DECEL,
  CENTRIFUGAL, DRIFT_TIERS, TOTAL_LAPS, clamp, overlap,
} from './config.js';
import { segmentAtProgress } from './track.js';
import { lapOf, positionOf, burst } from './state.js';
import { checkPickups, updateItems } from './items.js';
import { updateAI } from './ai.js';

export function driftTier(charge) {
  for (const tier of DRIFT_TIERS) if (charge >= tier.at) return tier;
  return null;
}

export function updateRace(state, dt, input, events) {
  state.time += dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 1.6);
  if (state.phase === 'countdown') {
    const before = Math.ceil(state.countdown);
    state.countdown -= dt;
    const after = Math.ceil(state.countdown);
    if (after !== before && after >= 1) events.push({ type: 'count', n: after });
    if (state.countdown <= 0) {
      state.phase = 'race'; state.raceTime = 0;
      state.player.lapStart = 0;
      state.banner = { text: 'GO!', sub: 'Stitch your way to 1st', until: state.time + 1.4 };
      events.push({ type: 'go' });
    }
    return;
  }
  if (state.phase !== 'race' && state.phase !== 'finished') return;
  state.raceTime += dt;

  const p = state.player;
  const me = state.racers[0];
  const seg = segmentAtProgress(state.track, me.progress);
  const speedPct = p.speed / MAX_SPEED;
  const startProgress = me.progress;

  // --- steering & drift -------------------------------------------------
  const steer = input.steer; // -1..1 (keys or mouse)
  const wantDrift = input.drift && steer !== 0 && p.speed > MAX_SPEED * 0.52 && p.spin <= 0;
  if (wantDrift && !p.drifting) { p.drifting = true; p.driftDir = Math.sign(steer); p.driftCharge = 0; }
  if (p.drifting) {
    if (!input.drift || p.speed < MAX_SPEED * 0.3) {
      const tier = driftTier(p.driftCharge);
      if (tier) {
        p.boostTime = Math.max(p.boostTime, tier.time);
        p.boostAdd = Math.max(p.boostAdd, tier.add);
        p.seamUntil = state.time + tier.time + 0.4;
        state.banner = { text: `${tier.name} STITCH BOOST!`, sub: 'Your seam stays behind — followers can ride it', until: state.time + 1.1 };
        events.push({ type: 'driftBoost', tier: tier.name });
      }
      p.drifting = false; p.driftCharge = 0;
    } else {
      // Charge only while truly cornering against the curve.
      const cornering = Math.abs(seg.curve) > 0.6 || Math.abs(steer) > 0.7;
      if (cornering) p.driftCharge += dt * (0.8 + Math.abs(seg.curve) * 0.12);
      if (state.rng() < dt * 40) events.push({ type: 'spark', tier: driftTier(p.driftCharge)?.name || 'none' });
    }
  }
  const dx = dt * 2.35 * clamp(speedPct, 0, 1.25);
  const steerPower = p.drifting ? 1.45 : 1;
  if (p.spin > 0) { p.spin -= dt; }
  else p.x += dx * steer * steerPower;
  p.x -= dx * speedPct * seg.curve * CENTRIFUGAL * (p.drifting ? 0.55 : 1);
  p.x = clamp(p.x, -2.6, 2.6);
  me.offset = p.x;
  me.steerVis = steer;
  me.driftAngle = p.drifting ? p.driftDir * 0.42 : steer * 0.12;

  // --- throttle -----------------------------------------------------------
  let maxSpeed = MAX_SPEED;
  if (p.boostTime > 0) { p.boostTime -= dt; maxSpeed = MAX_SPEED * (1 + p.boostAdd); if (p.boostTime <= 0) p.boostAdd = 0; }
  // Riding a rival's glowing seam lends speed too, with visible feedback.
  p.onRivalSeam = !!(seg.seam && seg.seam.owner !== 0 && state.time < seg.seam.until && Math.abs(p.x - seg.seam.offset) < 0.5);
  if (p.onRivalSeam) {
    maxSpeed = Math.max(maxSpeed, MAX_SPEED * 1.11);
    if (state.rng() < dt * 8) events.push({ type: 'seamRide' });
  }
  maxSpeed = Math.min(maxSpeed, BOOST_MAX);
  if (input.up && p.spin <= 0) p.speed += ACCEL * dt * (p.boostTime > 0 ? 1.5 : 1);
  else if (input.down) p.speed += BRAKE * dt;
  else p.speed += DECEL * dt;
  if (Math.abs(p.x) > 1 && p.speed > OFFROAD_LIMIT) p.speed += OFFROAD_DECEL * dt;
  if (p.spin > 0) p.speed = Math.max(0, p.speed - MAX_SPEED * dt * 0.8);
  p.speed = clamp(p.speed, 0, maxSpeed);
  me.speed = p.speed;
  me.progress += p.speed * dt;

  // Stitch the seam behind a drift boost.
  if (p.seamUntil && state.time < p.seamUntil) {
    seg.seam = { offset: p.x, until: state.time + 3.5, owner: 0 };
  }

  // --- bumps with rivals --------------------------------------------------
  // Opening straight: beginners holding W keep the speed penalty, but a bump
  // must not shove them off the road. Lateral push is quartered and capped
  // inside the road edge until the field spreads out.
  const opening = state.raceTime < 10 || me.progress < state.track.trackLength * 0.07;
  for (const r of state.racers.slice(1)) {
    if (Math.abs(r.progress - me.progress) < 460 && overlap(p.x, 0.62, r.offset, 0.62, 0.85)) {
      if (p.patchTime > 0 && r.spin <= 0 && r.immune <= 0) {
        // Patchwork Star contact: the rival spins, you keep your speed.
        r.spin = 1.3; r.speed *= 0.35; r.immune = 1.6;
        burst(state, 640, 560, '#ffe45e', 16, 1.2);
        events.push({ type: 'patchHit', id: r.id });
      } else if (p.speed > r.speed) {
        p.speed = r.speed * 0.92;
        const push = dt * (opening ? 0.55 : 2.4);
        p.x += (p.x >= r.offset ? 1 : -1) * push;
        if (opening) p.x = clamp(p.x, -0.92, 0.92);
        me.offset = p.x;
        state.shake = Math.max(state.shake, opening ? 0.12 : 0.22);
        events.push({ type: 'bump', id: r.id });
      }
    }
  }

  checkPickups(state, events);
  updateAI(state, dt, events);
  updateItems(state, dt, events);

  // --- laps & finish --------------------------------------------------------
  const lapBefore = lapOf(state, startProgress);
  const lapAfter = lapOf(state, me.progress);
  if (lapAfter > lapBefore && me.finishedAt === null) {
    const lapTime = state.raceTime - p.lapStart;
    p.lastLap = lapTime;
    if (p.bestLap === null || lapTime < p.bestLap) p.bestLap = lapTime;
    p.lapStart = state.raceTime;
    state.banner = lapAfter >= TOTAL_LAPS
      ? { text: 'FINAL LAP!', sub: 'One more stitch around Buttonback Ridge', until: state.time + 1.8 }
      : { text: `LAP ${lapAfter} / ${TOTAL_LAPS}`, sub: `Last lap ${lapTime.toFixed(1)} s`, until: state.time + 1.6 };
    events.push({ type: 'lap', lap: lapAfter });
  }
  for (const r of state.racers) {
    r.lap = lapOf(state, r.progress);
    if (r.finishedAt === null && r.progress >= TOTAL_LAPS * state.track.trackLength) {
      r.finishedAt = state.raceTime;
      if (r.isPlayer) {
        state.phase = 'finished';
        state.banner = null;
        burst(state, 640, 300, '#ff58ad', 46, 1.6);
        burst(state, 420, 260, '#55f6ff', 34, 1.3);
        burst(state, 860, 260, '#f6b844', 34, 1.3);
        events.push({ type: 'finish', position: positionOf(state, 0) });
      } else events.push({ type: 'rivalFinish', id: r.id });
    }
  }
  state.position = positionOf(state, 0);
}
