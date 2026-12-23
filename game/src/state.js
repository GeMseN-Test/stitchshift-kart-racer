// state.js — one race object: grid slots, countdown, laps, standings, effects.
import { RACERS, AI_TRAITS, TOTAL_LAPS, SEG_LEN, mulberry, clamp } from './config.js';
import { buildTrack } from './track.js';

// Grid: four rows of three behind the quilt checkers, player last (12th).
// Three columns keep all 12 karts readable in the countdown frame and give
// the opening straight three clean lanes instead of a two-wide traffic jam.
const GRID = [
  { back: 7, offset: 0.66 },   // player, back row right: truly 12th
  { back: 1, offset: -0.66 }, { back: 1, offset: 0 }, { back: 1, offset: 0.66 },
  { back: 3, offset: -0.66 }, { back: 3, offset: 0 }, { back: 3, offset: 0.66 },
  { back: 5, offset: -0.66 }, { back: 5, offset: 0 }, { back: 5, offset: 0.66 },
  { back: 6.2, offset: -0.66 }, { back: 6.2, offset: 0 },
];

export function createRace(seed = 7) {
  const track = buildTrack(seed);
  const rng = mulberry(seed * 131 + 17);
  const racers = RACERS.map((def, i) => ({
    id: i, def, isPlayer: i === 0,
    progress: -GRID[i].back * SEG_LEN * 2.1, // negative = still behind the line
    offset: GRID[i].offset,
    speed: 0, steerVis: 0, driftAngle: 0,
    lap: 1, finishedAt: null, spin: 0, shield: 0, immune: 0,
    itemTimer: AI_TRAITS[i] ? AI_TRAITS[i].itemEvery[0] + rng() * 6 : 0,
    lanePhase: rng() * Math.PI * 2,
    seamBoost: 0,
  }));
  return {
    track, rng, racers,
    phase: 'title', // title -> countdown -> race -> finished
    countdown: 3.999, time: 0, raceTime: 0,
    player: {
      x: GRID[0].offset, speed: 0, item: null, itemRoulette: 0,
      drifting: false, driftCharge: 0, driftDir: 0,
      boostTime: 0, boostAdd: 0, shield: 0, immune: 0, spin: 0, patchTime: 0,
      ripcord: null, // { targetId, until }
      finishedAt: null, bestLap: null, lapStart: 0, lastLap: null,
    },
    projectiles: [], // rolling loose buttons { progress, offset, speed, owner }
    traps: [],       // yarn tangleballs { progress, offset, until, owner }
    particles: [],
    banner: null,    // { text, sub, until }
    position: 12,
    skyScroll: 0, hillScroll: 0,
    shake: 0,
    seed,
  };
}

export function playerProgress(state) { return state.racers[0].progress; }

export function lapOf(state, progress) {
  return clamp(Math.floor(progress / state.track.trackLength) + 1, 1, TOTAL_LAPS);
}

// Standings by continuous progress; finishers ranked by crossing time first.
export function standings(state) {
  return [...state.racers].sort((a, b) => {
    if (a.finishedAt !== null && b.finishedAt !== null) return a.finishedAt - b.finishedAt;
    if (a.finishedAt !== null) return -1;
    if (b.finishedAt !== null) return 1;
    return b.progress - a.progress;
  });
}
export function positionOf(state, id) {
  return standings(state).findIndex(r => r.id === id) + 1;
}

export function burst(state, x, y, colour, count = 14, power = 1) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      x, y,
      vx: (state.rng() - 0.5) * 260 * power,
      vy: -(40 + state.rng() * 220) * power,
      life: 0.7 + state.rng() * 0.8, age: 0,
      colour, size: 3 + state.rng() * 6, confetti: true,
      rot: state.rng() * Math.PI,
    });
  }
}
export function updateParticles(state, dt) {
  for (const p of state.particles) {
    p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt;
    p.vy += (p.confetti ? 320 : -60) * dt; p.rot += dt * 6;
  }
  state.particles = state.particles.filter(p => p.age < p.life);
}
