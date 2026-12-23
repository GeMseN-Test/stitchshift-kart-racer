// items.js — spool pickups, the six sewing-box items, projectiles and traps.
import { MAX_SPEED, itemOdds, clamp } from './config.js';
import { segmentAtProgress } from './track.js';
import { positionOf, burst, lapOf } from './state.js';

export function rollItem(state) {
  const odds = itemOdds(positionOf(state, 0));
  let roll = state.rng() * 100;
  for (const [name, pct] of odds) { roll -= pct; if (roll <= 0) return name; }
  return 'bobbin';
}

// Player crosses a spool row: take the spool under the kart, spin the roulette.
export function checkPickups(state, events) {
  const p = state.player;
  if (p.item || p.itemRoulette > 0) return;
  const seg = segmentAtProgress(state.track, state.racers[0].progress);
  for (const pickup of seg.pickups) {
    if (state.time - pickup.takenAt < 4) continue;
    if (Math.abs(p.x - pickup.offset) < 0.34) {
      pickup.takenAt = state.time;
      p.itemRoulette = 0.85;
      events.push({ type: 'pickup' });
      return;
    }
  }
}

export function useItem(state, events) {
  const p = state.player;
  if (!p.item || state.phase !== 'race') return;
  const item = p.item; p.item = null;
  const me = state.racers[0];
  if (item === 'bobbin') {
    p.boostTime = Math.max(p.boostTime, 1.5); p.boostAdd = Math.max(p.boostAdd, 0.32);
    events.push({ type: 'boost' });
  } else if (item === 'button') {
    state.projectiles.push({ progress: me.progress + 500, offset: p.x, speed: MAX_SPEED * 1.55, owner: 0, age: 0 });
    events.push({ type: 'throw' });
  } else if (item === 'pin') {
    p.shield = 6; events.push({ type: 'shield' });
  } else if (item === 'tangle') {
    state.traps.push({ progress: me.progress - 600, offset: p.x, until: state.time + 9, owner: 0 });
    events.push({ type: 'drop' });
  } else if (item === 'ripcord') {
    // Stitch-pull toward the nearest rival ahead; fallback is a plain boost.
    let target = null, best = Infinity;
    for (const r of state.racers.slice(1)) {
      const gap = r.progress - me.progress;
      if (gap > 800 && gap < 9000 && gap < best) { best = gap; target = r; }
    }
    p.boostTime = Math.max(p.boostTime, 1.25);
    p.boostAdd = Math.max(p.boostAdd, target ? 0.34 : 0.22);
    if (target) p.ripcord = { targetId: target.id, until: state.time + 1.25 };
    events.push({ type: 'ripcord' });
  } else if (item === 'patch') {
    // Patchwork Star: six seconds of rainbow invincibility. Rivals you touch
    // spin out (handled in physics bumps); traps and buttons bounce off.
    p.patchTime = 6; p.immune = Math.max(p.immune, 6);
    p.boostTime = Math.max(p.boostTime, 2.2); p.boostAdd = Math.max(p.boostAdd, 0.2);
    events.push({ type: 'patch' });
  }
}

function hitRacer(state, racer, events, kind) {
  if (racer.immune > 0 || racer.finishedAt !== null) return false;
  if (racer.isPlayer) {
    const p = state.player;
    if (p.shield > 0) { p.shield = 0; p.immune = 1.5; events.push({ type: 'blocked' }); return true; }
    p.spin = 1.1; p.speed *= 0.45; p.immune = 1.5; p.drifting = false; p.driftCharge = 0;
    state.shake = Math.max(state.shake, 0.5);
    events.push({ type: 'hitPlayer', kind });
    return true;
  }
  racer.spin = 1.2; racer.speed *= 0.4; racer.immune = 1.5;
  events.push({ type: 'hitRival', id: racer.id, kind });
  return true;
}

export function updateItems(state, dt, events) {
  const p = state.player;
  if (p.itemRoulette > 0) {
    p.itemRoulette -= dt;
    if (p.itemRoulette <= 0) { p.item = rollItem(state); events.push({ type: 'itemReady', item: p.item }); }
  }
  if (p.shield > 0) p.shield -= dt;
  if (p.patchTime > 0) p.patchTime -= dt;
  if (p.immune > 0) p.immune -= dt;
  if (p.ripcord && state.time > p.ripcord.until) p.ripcord = null;

  // Rolling buttons hunt the lane they were thrown in, bouncing off the edges.
  for (const proj of state.projectiles) {
    proj.age += dt;
    proj.progress += proj.speed * dt;
    if (proj.offset > 0.95 || proj.offset < -0.95) proj.offset = clamp(proj.offset, -0.95, 0.95);
    for (const r of state.racers) {
      if (r.id === proj.owner) continue;
      const lane = r.isPlayer ? p.x : r.offset;
      if (Math.abs(r.progress - proj.progress) < 420 && Math.abs(lane - proj.offset) < 0.42) {
        if (hitRacer(state, r, events, 'button')) proj.age = 99;
      }
    }
  }
  state.projectiles = state.projectiles.filter(pr => pr.age < 3.2);

  // Yarn traps wait on the road for the next kart through.
  for (const trap of state.traps) {
    for (const r of state.racers) {
      if (r.id === trap.owner) continue;
      const lane = r.isPlayer ? p.x : r.offset;
      if (Math.abs(r.progress - trap.progress) < 380 && Math.abs(lane - trap.offset) < 0.45) {
        if (hitRacer(state, r, events, 'tangle')) trap.until = 0;
      }
    }
  }
  state.traps = state.traps.filter(t => t.until > state.time);
}

export { lapOf, burst };
