// shots.js — the four dossier scenes (?shot=grid|drift|needle|finish).
// Each stages a real race state (grid slots, drift charge, items, laps) and
// lets the normal renderer paint it, so screenshots are the game itself.
import { MAX_SPEED, SEG_LEN } from './config.js';
import { LANDMARKS } from './track.js';
import { burst } from './state.js';

function place(state, id, progress, offset, speedFrac = 0.9) {
  const r = state.racers[id];
  r.progress = progress; r.offset = offset; r.speed = MAX_SPEED * speedFrac;
}
function seamTrail(state, fromProgress, offset, colourOwner = 0) {
  for (let d = 0; d < 26; d++) {
    const seg = state.track.segments[
      ((Math.floor((fromProgress - d * SEG_LEN) / SEG_LEN) % state.track.segments.length)
        + state.track.segments.length) % state.track.segments.length];
    seg.seam = { offset: offset + Math.sin(d * 0.5) * 0.12, until: state.time + 3.4, owner: colourOwner };
  }
}

export function stageShot(state, name) {
  const L = state.track.trackLength;
  const p = state.player;
  state.time = 12.4;
  if (name === 'grid') {
    // The Golden Grid: countdown 3, all 12 karts, grandstands + gantry ahead.
    state.phase = 'countdown';
    state.countdown = 2.72;
    state.position = 12;
    p.x = 0.1; // near-centred camera so all three grid columns fit the frame
    burst(state, 300, 210, '#f6b844', 16, 0.9);
    burst(state, 980, 200, '#ff58ad', 16, 0.9);
  } else if (name === 'drift') {
    // Neon Switchback: lap 2, pink drift charge, seam glowing behind.
    state.phase = 'race';
    state.raceTime = 74.6;
    const at = L + (LANDMARKS.scissors - 40) * SEG_LEN;
    place(state, 0, at, 0.18, 0.95);
    p.x = 0.18; p.speed = MAX_SPEED * 0.95;
    p.drifting = true; p.driftDir = -1; p.driftCharge = 2.25; p.item = 'bobbin';
    state.racers[0].driftAngle = -0.42;
    place(state, 6, at + 2100, 0.18, 0.97);
    state.racers[6].driftAngle = -0.35;
    place(state, 1, at + 3600, -0.5, 0.98);
    place(state, 4, at + 5400, 0.42, 0.96);
    p.onRivalSeam = true;
    place(state, 8, at + 7600, -0.35, 0.97);
    place(state, 10, at + 9800, 0.3, 0.98);
    place(state, 2, at - 2400, 0.55, 0.92);
    place(state, 3, at - 4200, -0.5, 0.9);
    place(state, 5, at - 6800, 0.1, 0.88);
    place(state, 7, at - 9500, -0.3, 0.85);
    place(state, 9, at - 12300, 0.45, 0.84);
    place(state, 11, at - 15200, -0.15, 0.82);
    seamTrail(state, at + 2100, 0.18, 6);
    state.position = 6;
    state.banner = { text: 'SEAM RIDE + PINK DRIFT!', sub: 'Riding Reno\'s seam for speed while charging your own boost', until: state.time + 2 };
  } else if (name === 'needle') {
    // Threading the Needle: lap 3, ripcord filament to the leader, button flying.
    state.phase = 'race';
    state.raceTime = 132.8;
    const at = L * 2 + (LANDMARKS.needle - 30) * SEG_LEN;
    place(state, 0, at, -0.22, 1.3);
    p.x = -0.22; p.speed = MAX_SPEED * 1.31;
    p.boostTime = 0.9; p.boostAdd = 0.34; p.item = 'patch'; p.patchTime = 4.2;
    p.ripcord = { targetId: 6, until: state.time + 1.1 };
    place(state, 6, at + 2300, 0.25, 0.99);
    place(state, 8, at + 5200, -0.45, 0.98);
    place(state, 1, at - 3100, 0.45, 0.96);
    place(state, 4, at - 5600, -0.4, 0.94);
    place(state, 10, at - 7900, 0.5, 0.93);
    place(state, 2, at - 10400, 0.15, 0.92);
    place(state, 3, at - 13300, -0.55, 0.9);
    place(state, 5, at - 16500, 0.35, 0.88);
    place(state, 7, at - 19800, -0.15, 0.85);
    place(state, 9, at - 23200, 0.4, 0.83);
    place(state, 11, at - 26700, -0.35, 0.81);
    state.projectiles.push({ progress: at + 1250, offset: 0.5, speed: MAX_SPEED * 1.5, owner: 0, age: 0.4 });
    state.traps.push({ progress: at + 5200, offset: -0.5, until: state.time + 8, owner: 6 });
    seamTrail(state, at + 3000, -0.22);
    state.position = 3;
    state.banner = { text: 'FINAL LAP — PATCH STAR!', sub: 'Ripcord stitched to Reno — reel him in!', until: state.time + 2 };
  } else if (name === 'finish') {
    // Photo Finish: crossing the quilt checkers first, rival half a kart back.
    state.phase = 'finished';
    state.raceTime = 158.4;
    const at = L * 3 + 260;
    place(state, 0, at, 0.05, 1.05);
    p.x = 0.05; p.speed = MAX_SPEED * 1.05; p.item = 'tangle';
    p.bestLap = 51.2;
    state.racers[0].finishedAt = 158.4;
    place(state, 6, at + 240, 0.52, 1.0);
    place(state, 8, at - 1500, -0.55, 0.98);
    place(state, 1, at - 3200, -0.42, 0.97);
    place(state, 10, at - 5600, 0.48, 0.96);
    place(state, 4, at - 8200, 0.2, 0.95);
    place(state, 2, at - 11200, -0.55, 0.93);
    place(state, 3, at - 14500, 0.45, 0.91);
    place(state, 5, at - 18100, -0.2, 0.89);
    place(state, 7, at - 21900, 0.1, 0.86);
    place(state, 9, at - 25800, -0.4, 0.84);
    place(state, 11, at - 29800, 0.3, 0.82);
    seamTrail(state, at + 2400, 0.05);
    state.position = 1;
    burst(state, 640, 300, '#ff58ad', 60, 1.7);
    burst(state, 380, 220, '#55f6ff', 30, 1.25);
    burst(state, 900, 220, '#f6b844', 30, 1.25);
    state.particles.forEach((particle, i) => { particle.age = 0.12; particle.size *= 2.1; particle.x += ((i * 173) % 760) - 380; particle.y += ((i * 97) % 260) - 60; });
    state.banner = { text: '🏆 1st — PHOTO FINISH!', sub: 'Beat Reno by half a kart at the quilt checkers', until: state.time + 3 };
  }
  return state;
}
