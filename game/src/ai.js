// ai.js — eleven rival stitchers: same road, same items, distinct habits.
// They follow the racing line, hunt spools, drift the sweepers (laying boost
// seams the player can ride), drop yarn, and rubber-band only a little.
import { MAX_SPEED, AI_TRAITS, clamp } from './config.js';
import { segmentAtProgress } from './track.js';

export function updateAI(state, dt, events) {
  const player = state.racers[0];
  for (const r of state.racers.slice(1)) {
    const trait = AI_TRAITS[r.id];
    if (r.immune > 0) r.immune -= dt;
    if (r.spin > 0) r.spin -= dt;

    const seg = segmentAtProgress(state.track, r.progress);
    const curve = Math.abs(seg.curve);

    // Target pace: personality, corner caution, gentle catch-up, seam bonus.
    let target = MAX_SPEED * trait.pace;
    target *= 1 - clamp(curve - 2, 0, 4) * 0.045;
    const gap = player.progress - r.progress;
    if (gap > 9000) target *= 1.085;       // far behind: small catch-up
    if (gap < -14000) target *= 0.99;     // far ahead: ease off a touch
    if (seg.seam && seg.seam.owner !== r.id && state.time < seg.seam.until
        && Math.abs(r.offset - seg.seam.offset) < 0.5) {
      target *= 1.11; r.seamBoost = 0.3;
    } else if (r.seamBoost > 0) { r.seamBoost -= dt; target *= 1.11; }
    if (r.spin > 0) target *= 0.35;
    if (Math.abs(r.offset) > 1) target = Math.min(target, MAX_SPEED / 3.4); // felt fields drag

    const accel = r.speed < target ? MAX_SPEED / 7.5 : -MAX_SPEED / 2.2;
    r.speed = clamp(r.speed + accel * dt, 0, MAX_SPEED * 1.18);
    r.progress += r.speed * dt;

    // Lane: wander by personality, lean to the apex, dodge the kart ahead,
    // and detour onto a spool row when one is close.
    let lane = Math.sin(state.time * 0.35 + r.lanePhase) * trait.wander * 0.62;
    lane += clamp(-seg.curve * 0.09, -0.55, 0.55);
    for (const other of state.racers) {
      if (other.id === r.id) continue;
      const ahead = other.progress - r.progress;
      const otherLane = other.isPlayer ? state.player.x : other.offset;
      if (ahead > 0 && ahead < 1500 && Math.abs(otherLane - r.offset) < 0.55) {
        lane = otherLane + (r.offset >= otherLane ? 0.75 : -0.75);
      }
    }
    for (let look = 0; look < 14; look++) {
      const ahead = segmentAtProgress(state.track, r.progress + look * 200);
      const spool = ahead.pickups.find(pk => state.time - pk.takenAt >= 4);
      if (spool && trait.wander > 0.55) { lane = spool.offset; break; }
    }
    const steerRate = 1.5 * dt * clamp(r.speed / MAX_SPEED, 0.25, 1);
    r.offset += clamp(clamp(lane, -1.25, 1.25) - r.offset, -steerRate, steerRate);
    r.steerVis = clamp((lane - r.offset) * 2, -1, 1);
    r.driftAngle = curve > 2.4 && r.speed > MAX_SPEED * 0.6 ? clamp(-seg.curve * 0.05, -0.4, 0.4) * trait.drift : 0;

    // Drifting rivals stitch a seam behind them too.
    if (Math.abs(r.driftAngle) > 0.14 && state.rng() < trait.drift * dt * 2.2) {
      seg.seam = { offset: r.offset, until: state.time + 3.5, owner: r.id };
    }

    // Item appetite: drop yarn when chased, roll a button when hunting.
    r.itemTimer -= dt;
    if (r.itemTimer <= 0 && r.finishedAt === null && state.phase === 'race') {
      const [lo, hi] = trait.itemEvery;
      r.itemTimer = lo + state.rng() * (hi - lo);
      const playerGap = r.progress - player.progress;
      if (playerGap > 600 && playerGap < 5200 && state.rng() < 0.75) {
        state.traps.push({ progress: r.progress - 600, offset: r.offset, until: state.time + 9, owner: r.id });
        events.push({ type: 'rivalDrop', id: r.id });
      } else if (playerGap < -600 && playerGap > -7000) {
        state.projectiles.push({ progress: r.progress + 500, offset: r.offset, speed: MAX_SPEED * 1.5, owner: r.id, age: 0 });
        events.push({ type: 'rivalThrow', id: r.id });
      }
    }
  }
}
